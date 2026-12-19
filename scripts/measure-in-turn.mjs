// scripts/measure-in-turn.mjs — frames drawn by two variants of the site,
// measured in turn.
//
// Global context: measure-slow-devices.mjs gives absolute frame times, and
// those move with whatever else the machine is doing: software rendering runs
// on the processor, so another program that keeps a few cores busy lowers
// those rows. To tell whether a change made the site slower, this script
// measures the two variants alternately, so that such a load falls on both
// alike.
//
// Local explanation: two modes.
//   layer   The site as it is on the dev server, with and without the layer
//           that src/styles/motion.css gives each platform near the viewport
//           (`will-change: transform`). The layer is taken away at run time
//           with a style tag. Is the layer worth the memory it costs?
//           Source: https://developer.mozilla.org/en-US/docs/Web/CSS/will-change
//   builds  Two built copies of the site (two `dist` folders), e.g. before and
//           after a change. No server: every request of the page is answered
//           from the folder.
//           Source: https://playwright.dev/docs/api/class-route#route-fulfill
// A round measures both variants, and each round swaps which goes first. The
// situations are the slow ones of measure-slow-devices.mjs: a phone-sized page
// with the processor slowed down, and software rendering. Those are Chromium.
// Two more are Firefox and WebKit without a window: there a change to the
// page's styles can cost frames that Chromium does not show (the dark rim
// around the hero's text did, see reports/reviews/2026-12-19-hero-legibility.md).
// Source for the three engines: https://playwright.dev/docs/api/class-browsertype
//
// What it does not measure: a real phone, Safari on Apple hardware, and memory.
//
// Usage:
//   npm run measure:platform-layer            (needs `npm run dev` in another terminal)
//   npm run measure:builds -- <label>=<folder> <label>=<folder>
//     e.g. the build of an older commit against the current one:
//       git worktree add ../before <commit> && (cd ../before && npm ci && npm run build)
//       npm run build
//       npm run measure:builds -- before=../before/dist after=dist
//   A number as a further argument sets the rounds (default 3).
//   `as=<name>` keeps a comparison of builds under a name of its own
//   (results/build-comparison-<name>.json), so the last one stays.
//   `only=<text>` measures only the situations whose name contains the text.
// Takes about a quarter of an hour, the first ten minutes with visible browser
// windows. Writes
// results/platform-layer.json or results/build-comparison.json.
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices, firefox, webkit } from 'playwright';
import { BASE } from '../vite.config.js';
import { DEV_SITE, openSite, standardFrameTimes } from './browser-helpers.mjs';

const [mode, ...rest] = process.argv.slice(2);
const ROUNDS = Number(rest.find((arg) => /^\d+$/.test(arg)) ?? 3);
const RESULTS = fileURLToPath(new URL('../results/', import.meta.url));
/** Address the built copies are opened at. Nothing listens there: the requests are answered from disk. */
const BUILD_SITE = `http://build.localhost${BASE}`;
const desktop = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

/** The two variants. `css`: a style added after loading; `folder`: a built copy to serve instead of the dev server. */
const VARIANTS =
  mode === 'builds'
    ? rest.filter((arg) => arg.includes('=') && !/^(as|only)=/.test(arg)).map((arg) => ({ label: arg.slice(0, arg.indexOf('=')), folder: resolve(arg.slice(arg.indexOf('=') + 1)) }))
    : // `auto` is the initial value of will-change, so this takes the layer away again.
      [{ label: 'no layer', css: '.js .platform.is-near { will-change: auto; }' }, { label: 'layer' }];

const ENGINES = { chromium, firefox, webkit };
/** Only the situations whose name contains this text (`only=<text>`); all of them without it. */
const ONLY = rest.find((arg) => arg.startsWith('only='))?.slice(5).toLowerCase() ?? '';
/**
 * The situations measured. `window`: a visible window on integrated graphics; otherwise headless.
 * Headless Chromium draws the 3D scene in software. The quality tier is pinned
 * in the headless situations, so both variants draw the same scene.
 */
const SITUATIONS = [
  { name: 'Phone-sized page, processor 4× slower', engine: 'chromium', window: true, context: { ...devices['Pixel 7'] }, quality: null, cpuSlowdown: 4 },
  { name: 'Phone-sized page, processor 6× slower', engine: 'chromium', window: true, context: { ...devices['Pixel 7'] }, quality: null, cpuSlowdown: 6 },
  { name: 'Software rendering, quality medium', engine: 'chromium', window: false, context: desktop, quality: 'medium', cpuSlowdown: 1 },
  { name: 'Software rendering, quality low', engine: 'chromium', window: false, context: desktop, quality: 'low', cpuSlowdown: 1 },
  { name: 'Firefox, headless, quality low', engine: 'firefox', window: false, context: desktop, quality: 'low', cpuSlowdown: 1 },
  { name: 'WebKit, headless, quality low', engine: 'webkit', window: false, context: desktop, quality: 'low', cpuSlowdown: 1 },
].filter((situation) => situation.name.toLowerCase().includes(ONLY));

/** Answer every request for the site from a folder holding a built copy of it. */
function serveFolder(context, folder) {
  return context.route(`${new URL(BUILD_SITE).origin}/**`, (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname).slice(BASE.length);
    const file = join(folder, path || 'index.html');
    // The content type follows from the file's extension.
    return existsSync(file) && statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
  });
}

/** One measurement of one variant: the three standard readings. */
async function measure(browser, situation, variant) {
  const context = await browser.newContext(situation.context);
  if (variant.folder) await serveFolder(context, variant.folder);
  const page = await context.newPage();
  if (situation.cpuSlowdown > 1) {
    // Source: https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setCPUThrottlingRate
    const devtools = await context.newCDPSession(page);
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: situation.cpuSlowdown });
  }
  await openSite(page, `${variant.folder ? BUILD_SITE : DEV_SITE}${situation.quality ? `?quality=${situation.quality}` : ''}`);
  if (variant.css) await page.addStyleTag({ content: variant.css });
  const readings = await standardFrameTimes(page);
  // Read back whether a platform near the viewport has the layer, so the result shows what was really measured.
  const willChange = await page.evaluate(() => {
    const near = document.querySelector('.platform.is-near');
    return near ? getComputedStyle(near).willChange : null;
  });
  await context.close();
  return { variant: variant.label, willChange, ...readings };
}

async function main() {
  if (!['layer', 'builds'].includes(mode) || VARIANTS.length !== 2 || !SITUATIONS.length || VARIANTS.some((v) => v.folder && !existsSync(join(v.folder, 'index.html')))) {
    console.error('Usage: measure-in-turn.mjs layer [rounds] [only=<part of a situation\'s name>]\n       measure-in-turn.mjs builds <label>=<folder with index.html> <label>=<folder with index.html> [rounds] [as=<name>] [only=<part of a situation\'s name>]');
    process.exit(1);
  }
  mkdirSync(RESULTS, { recursive: true });
  const report = { date: new Date().toISOString().slice(0, 10), mode, rounds: ROUNDS, variants: VARIANTS.map((v) => v.label), situations: [] };
  // One browser per engine and kind of window, in the order of the situations.
  const launches = [...new Set(SITUATIONS.map((s) => JSON.stringify([s.engine, s.window])))].map((pair) => JSON.parse(pair));
  for (const [engine, window] of launches) {
    // --force_low_power_gpu: the integrated graphics, as in measure-slow-devices.mjs (the windows are Chromium's).
    const browser = await ENGINES[engine].launch(window ? { headless: false, args: ['--force_low_power_gpu'] } : {});
    for (const situation of SITUATIONS.filter((s) => s.engine === engine && s.window === window)) {
      const runs = [];
      for (let round = 0; round < ROUNDS; round += 1) {
        for (const variant of round % 2 ? [...VARIANTS].reverse() : VARIANTS) runs.push({ round, ...(await measure(browser, situation, variant)) });
      }
      report.situations.push({ name: situation.name, runs });
      console.log(situation.name, 'done');
    }
    await browser.close();
  }
  const name = rest.find((arg) => arg.startsWith('as='))?.slice(3);
  const file = mode === 'builds' ? `build-comparison${name ? `-${name}` : ''}.json` : 'platform-layer.json';
  writeFileSync(`${RESULTS}${file}`, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`wrote results/${file}`);
}

await main();
