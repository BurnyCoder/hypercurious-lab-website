// scripts/capture-screenshots.mjs — screenshots for the README, the link-preview
// card, and a frame-time reading, taken from a running copy of the site.
//
// Global context: the README shows what the site looks like, and index.html
// points link previews at public/og.jpg. Both are pictures of the real page,
// so they are made by this script instead of by hand. It also prints how long
// frames take and any console errors, which the review in reports/reviews/
// quotes.
//
// Local explanation: an installed Chrome is started headless and driven
// through the Chrome DevTools Protocol over a WebSocket (Node has a global
// WebSocket, so no extra package is needed).
// Source: https://chromedevtools.github.io/devtools-protocol/
//
// Usage:
//   npm run dev                      (in another terminal; serves the site)
//   npm run capture:screenshots      (optionally: -- <site url>)
// Chrome is looked for in the usual places; set CHROME_PATH to use another.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { BASE } from '../vite.config.js';

/** Address of the running site (the Vite dev server by default). */
const SITE = process.argv[2] ?? `http://localhost:5173${BASE}`;
/** Port for Chrome's debugging endpoint (any free local port). */
const PORT = 9333;
/** Where the README pictures go. */
const IMAGE_DIR = fileURLToPath(new URL('../docs/images/', import.meta.url));
/** The link-preview card (see the og:image tag in index.html). */
const CARD_FILE = fileURLToPath(new URL('../public/og.jpg', import.meta.url));
/**
 * The picture of the construction site: the animation time it shows, in
 * seconds, and how many seconds before it the robots are flown through first.
 * At 250 s four of the six magnets are in and the fourth is being welded
 * (the timetable is siteState() in src/scene/sitePlan.js).
 */
const SITE_SHOT = { time: 250, lead: 7 };

/** The first Chrome found: CHROME_PATH, then the usual install locations. */
function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) throw new Error('Chrome not found: set CHROME_PATH to its executable');
  return found;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Start headless Chrome with a throwaway profile; returns the process and the profile folder. */
function startChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'lab-shots-'));
  const child = spawn(
    findChrome(),
    [
      '--headless=new', // the current headless mode: the same browser, without a window
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profile}`, // never the user's own profile
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--enable-gpu', // use the real graphics card when there is one, so the timings mean something
      '--ignore-gpu-blocklist',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  return { child, profile };
}

/** Wait for the debugging endpoint and return the WebSocket URL of the page. */
async function pageSocketUrl() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(250);
  }
  throw new Error('Chrome did not open its debugging endpoint');
}

/**
 * Connect to the page and return small helpers around the protocol.
 * @param {string} url - WebSocket URL of the page target
 */
async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve);
    socket.addEventListener('error', reject);
  });
  let nextId = 1;
  /** Commands waiting for their answer, by id. */
  const waiting = new Map();
  /** Console errors, warnings and uncaught exceptions of the page. */
  const problems = [];
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (waiting.has(message.id)) {
      const { resolve, reject } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    } else if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
      problems.push(`${message.params.type}: ${message.params.args.map((arg) => arg.value ?? arg.description).join(' ')}`);
    } else if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      problems.push(`exception: ${details.exception?.description ?? details.text}`);
    }
  });

  /** Send one protocol command and wait for its result. */
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });

  return {
    send,
    problems,
    /** Run the body of an async function in the page and return its JSON value. */
    async evaluate(body) {
      const result = await send('Runtime.evaluate', {
        expression: `(async () => { ${body} })()`,
        awaitPromise: true,
        returnByValue: true,
      });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      return result.result.value;
    },
    /** Set the viewport: CSS size, pixel ratio, and whether to behave like a phone. */
    viewport: (width, height, scale = 1, mobile = false) =>
      send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }),
    /** A PNG of the viewport, as a Buffer. */
    async screenshot() {
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      return Buffer.from(data, 'base64');
    },
  };
}

/** Page-side helper: collect requestAnimationFrame intervals for `ms` milliseconds and summarise them. */
const FRAME_SAMPLER = `
  const sample = (ms) => new Promise((resolve) => {
    const times = []; let last = performance.now(); const end = last + ms;
    const frame = (now) => { times.push(now - last); last = now; if (now < end) requestAnimationFrame(frame); else resolve(times); };
    requestAnimationFrame(frame);
  });
  const summary = (times) => {
    times.shift(); // the first interval includes the wait for the first frame
    times.sort((a, b) => a - b);
    const at = (q) => +times[Math.min(times.length - 1, Math.floor(times.length * q))].toFixed(1);
    return { frames: times.length, medianMs: at(0.5), p95Ms: at(0.95), maxMs: at(1) };
  };`;

/** Page-side snippet: bring platform number `n` (1-based) to the middle of the screen and let it settle. */
const visit = (n, block = 'center') =>
  `document.querySelectorAll('.platform')[${n - 1}].scrollIntoView({ block: '${block}' }); await new Promise((r) => setTimeout(r, 4500));`;

/** Save a screenshot as WebP in docs/images/. */
async function saveImage(page, name) {
  const info = await sharp(await page.screenshot()).webp({ quality: 82 }).toFile(join(IMAGE_DIR, `${name}.webp`));
  console.log(`docs/images/${name}.webp  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} kB`);
}

async function main() {
  mkdirSync(IMAGE_DIR, { recursive: true });
  const { child, profile } = startChrome();
  let page;
  try {
    page = await connect(await pageSocketUrl());
    await page.send('Page.enable');
    await page.send('Runtime.enable');

    // --- Desktop, highest quality tier -------------------------------------------------
    await page.viewport(1440, 900);
    await page.send('Page.navigate', { url: `${SITE}?quality=high` });
    await sleep(7000); // fonts, the 3D code and the first frames

    console.log('page', JSON.stringify(await page.evaluate(`
      const gl = window.__lab.scene?.renderer.getContext();
      const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      return { tier: window.__lab.tier, webgl: !!gl, renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null, viewport: [innerWidth, innerHeight], pixelRatio: devicePixelRatio };`)));

    // Frame times: at rest on the hero, at rest on a platform, and while scrolling.
    console.log('frame times', JSON.stringify(await page.evaluate(`${FRAME_SAMPLER}
      const out = {};
      out.hero = summary(await sample(4000));
      ${visit(10)}
      out.platform = summary(await sample(4000));
      const start = scrollY, t0 = performance.now();
      const running = sample(4000);
      const timer = setInterval(() => window.scrollTo(0, start + (performance.now() - t0) * 1.5), 8);
      out.scrolling = summary(await running);
      clearInterval(timer);
      out.tierAfterwards = window.__lab.tier; // "high" unless the frame monitor stepped down
      return out;`)));

    await page.evaluate(`window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 5000));`);
    await saveImage(page, 'hero');
    // The note about the artwork, opened with the method its buttons call.
    // Source: https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/showPopover
    await page.evaluate(`document.getElementById('about-the-art').showPopover(); await new Promise((r) => setTimeout(r, 800));`);
    await saveImage(page, 'art-note');
    await page.evaluate(`document.getElementById('about-the-art').hidePopover();`);
    for (const [n, name] of [[3, 'platform-topology'], [12, 'platform-verifier'], [17, 'platform-disagreement']]) {
      await page.evaluate(visit(n));
      await saveImage(page, name);
    }
    await page.evaluate(`${visit(12)} window.__lab.lightbox.open(12); await new Promise((r) => setTimeout(r, 2500));`);
    await saveImage(page, 'hologram');
    await page.evaluate(`window.__lab.lightbox.close();`);

    // The construction site, as the scene shows it from the last platform. For this one
    // picture the page's text is hidden, because the platform covers most of the scene
    // there, and the scene is brought to a chosen moment of the site's timetable
    // (src/scene/sitePlan.js), so the picture does not depend on how long this script has
    // been running: the robots are flown through the seconds before that moment, then
    // the scene is held there. Holding it means standing in for the scene's update: the
    // page's loop keeps its own clock, and any frame it drew (after a pointer move, say)
    // would show the site at the loop's time again.
    await page.evaluate(`${visit(20)}
      const lab = window.__lab;
      for (const layer of document.querySelectorAll('main, .footer')) layer.style.visibility = 'hidden';
      const update = lab.scene.update;
      const frames = ${SITE_SHOT.lead} * 60;
      for (let i = 0; i < frames; i += 1) update.call(lab.scene, 1 / 60, ${SITE_SHOT.time} - (frames - i) / 60, lab.scroll.progress);
      window.__sceneUpdate = update;
      lab.scene.update = (dt, time, progress) => update.call(lab.scene, 0, ${SITE_SHOT.time}, progress);
      lab.scene.invalidate();
      await new Promise((r) => setTimeout(r, 500));`);
    await saveImage(page, 'construction-site');
    await page.evaluate(`
      for (const layer of document.querySelectorAll('main, .footer')) layer.style.visibility = '';
      window.__lab.scene.update = window.__sceneUpdate;`);

    // --- Link-preview card: 1200 x 630, the size Open Graph consumers expect ---------------
    await page.viewport(1200, 630);
    await page.evaluate(`window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 5000));`);
    const card = await sharp(await page.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(CARD_FILE);
    console.log(`public/og.jpg  ${card.width}x${card.height}  ${Math.round(card.size / 1024)} kB`);

    // --- Phone, lowest quality tier ---------------------------------------------------------
    await page.viewport(390, 844, 2, true);
    await page.send('Page.navigate', { url: `${SITE}?quality=low` });
    await sleep(6000);
    await saveImage(page, 'phone-hero');
    await page.evaluate(visit(3, 'start'));
    await saveImage(page, 'phone-platform');
    // The page must not be wider than the screen (no sideways scrolling).
    console.log('phone', JSON.stringify(await page.evaluate(
      `return { screenWidth: document.documentElement.clientWidth, pageWidth: document.documentElement.scrollWidth, tier: window.__lab.tier };`)));

    console.log('console problems', JSON.stringify(page.problems));
  } finally {
    await page?.send('Browser.close').catch(() => {});
    child.kill();
    await sleep(500); // let Chrome release its profile files
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

await main();
