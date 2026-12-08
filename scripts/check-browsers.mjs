// scripts/check-browsers.mjs — the same checks in three browser engines, plus
// an accessibility audit.
//
// Global context: the site is developed in Chromium. This script loads it in
// Chromium, Firefox and WebKit (the engine of Safari) with Playwright and
// checks, in each: no console errors, WebGL running, every platform arriving
// with its backdrop drawn, each platform flying as one piece (its thrusters
// staying under its deck), the hologram viewer working from the keyboard, no
// sideways scrolling on a phone-sized screen, and how long frames take.
// In Chromium it also runs the axe-core accessibility rules and saves the
// accessibility tree (what a screen reader is given) for reading.
// Sources: https://playwright.dev/docs/api/class-playwright
//          https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright
//
// Limits, so nobody reads more into the result than is there: Playwright's
// WebKit is the engine of Safari, not Safari itself; headless browsers may
// render with different graphics hardware than a visitor's browser (the
// report records which); axe finds only the problems a rule can detect.
//
// Usage:
//   npx playwright install chromium firefox webkit     (once)
//   npm run dev                                        (in another terminal)
//   npm run check:browsers                             (optionally: -- <site url> --headed | --accessibility-only)
// Writes results/browser-check.json (browser-check-headed.json with --headed),
// results/aria-snapshot.yml and results/screenshots/.
// With a site url (the published site, say) it writes
// results/browser-check-deployed.json (-deployed-headed.json with --headed)
// instead and leaves the screenshots, the accessibility results and the
// reading order alone: those describe the code in this folder.
// --headed opens visible browser windows for about two minutes; they use the
// machine's real graphics hardware, so their frame times are the meaningful ones.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit, devices } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';
import { DEV_SITE, flyPlatforms, frameTimes, graphicsHardware, openSite } from './browser-helpers.mjs';

const args = process.argv.slice(2);
/** --headed opens real browser windows, which use the machine's graphics hardware. */
const HEADED = args.includes('--headed');
/** --accessibility-only repeats just the accessibility part and keeps the rest of the last report. */
const ACCESSIBILITY_ONLY = args.includes('--accessibility-only');
/** Address of the running site (the Vite dev server by default). */
const SITE = args.find((arg) => !arg.startsWith('--')) ?? DEV_SITE;
/** True when another address than the dev server's was given: the run checks a deployed copy of the site. */
const DEPLOYED = SITE !== DEV_SITE;
const RESULTS = fileURLToPath(new URL('../results/', import.meta.url));
const SHOTS = fileURLToPath(new URL('../results/screenshots/', import.meta.url));

const ENGINES = { chromium, firefox, webkit };

/** Collect everything the page complains about. */
function watchProblems(page) {
  const problems = Object.assign([], { driverNotes: 0, cancelledRequests: 0 });
  page.on('console', (message) => {
    if (!['error', 'warning'].includes(message.type())) return;
    // "GL Driver Message" lines come from the browser's own graphics driver in
    // headless mode (for example a slow read-back), not from the site; they
    // are kept apart so real problems stand out.
    const text = `${message.type()}: ${message.text()}`;
    if (text.includes('GL Driver Message')) problems.driverNotes += 1;
    // The browser's own line about a failed download names no address; the
    // response listener below reports the same failure with its address.
    else if (!text.includes('Failed to load resource')) problems.push(text);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`HTTP ${response.status()}: ${response.url()}`);
  });
  page.on('pageerror', (error) => problems.push(`exception: ${error.message}`));
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText ?? '';
    // A cancelled download is the viewer dropping a figure nobody is looking at any more.
    if (/abort|cancel/i.test(reason)) problems.cancelledRequests += 1;
    else problems.push(`request failed: ${request.url()} (${reason})`);
  });
  return problems;
}

/** Save a screenshot, scaled down, as WebP. */
async function saveShot(page, name) {
  if (HEADED || DEPLOYED) return; // the headless run against the dev server owns the screenshots
  await sharp(await page.screenshot()).resize({ width: 960, withoutEnlargement: true }).webp({ quality: 72 }).toFile(`${SHOTS}${name}.webp`);
}

/** What the browser supports of the newer features the site relies on, and what the site started. */
function describePage(page) {
  return page.evaluate(() => {
    const lab = window.__lab;
    const supports = (property, value) => CSS.supports(property, value);
    return {
      userAgent: navigator.userAgent,
      tier: lab.tier,
      webgl: !!lab.scene,
      robots: !!lab.fleet,
      backdrops: !!lab.sketches,
      viewer: !!lab.lightbox,
      // Every newer CSS and DOM feature the styles and scripts use.
      features: {
        oklch: supports('color', 'oklch(0.8 0.1 200)'),
        colorMix: supports('color', 'color-mix(in oklch, red 50%, blue)'),
        has: CSS.supports('selector(html:has(dialog[open]))'),
        overflowClip: supports('overflow-x', 'clip'),
        translateProperty: supports('translate', '10px 10px'),
        scaleProperty: supports('scale', '1 0.5'),
        viewportUnits: supports('height', '100lvh') && supports('height', '100dvh') && supports('height', '100svh'),
        maskImage: supports('mask-image', 'linear-gradient(#000, transparent)') || supports('-webkit-mask-image', 'linear-gradient(#000, transparent)'),
        backgroundClipText: supports('background-clip', 'text') || supports('-webkit-background-clip', 'text'),
        clipPath: supports('clip-path', 'polygon(0 0, 100% 0, 50% 100%)'),
        textWrapBalance: supports('text-wrap', 'balance'),
        dialog: typeof HTMLDialogElement !== 'undefined' && 'showModal' in HTMLDialogElement.prototype,
        canvasRoundRect: 'roundRect' in CanvasRenderingContext2D.prototype,
        intersectionObserver: 'IntersectionObserver' in window,
      },
    };
  });
}

/** Visit every platform: it must arrive (.is-docked) and its backdrop must have painted something. */
async function visitPlatforms(page) {
  const failures = [];
  const count = await page.locator('.platform').count();
  for (let index = 0; index < count; index++) {
    await page.evaluate((i) => document.querySelectorAll('.platform')[i].scrollIntoView({ block: 'center' }), index);
    await page.waitForTimeout(600);
    // On a phone the backdrop is a banner above a long text, so bring it on screen too.
    await page.evaluate((i) => document.querySelectorAll('.platform')[i].querySelector('.platform__sketch').scrollIntoView({ block: 'center' }), index);
    // Give it up to five seconds: a busy machine or a slow engine delays the
    // browser's "now on screen" notifications, and a fixed pause gave false alarms.
    const deadline = Date.now() + 5000;
    let state;
    do {
      await page.waitForTimeout(150);
      state = await page.evaluate((i) => {
        const platform = document.querySelectorAll('.platform')[i];
        const canvas = platform.querySelector('.platform__sketch');
        let painted = 0;
        if (canvas.width && canvas.height) {
          const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          for (let p = 3; p < pixels.length; p += 4) if (pixels[p]) painted++;
        }
        return { docked: platform.classList.contains('is-docked'), painted };
      }, index);
    } while (!(state.docked && state.painted) && Date.now() < deadline);
    if (!state.docked) failures.push(`platform ${index + 1} did not arrive`);
    if (!state.painted) failures.push(`platform ${index + 1} has an empty backdrop`);
  }
  return { platforms: count, failures };
}

/** Open the hologram viewer of platform 1 with the keyboard, step, and close it. */
async function useViewerByKeyboard(page) {
  await page.evaluate(() => document.querySelectorAll('.platform')[0].scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(900);
  await page.locator('[data-hologram="1"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  const inside = () =>
    page.evaluate(() => {
      const dialog = document.querySelector('dialog.holo');
      return { open: dialog.open, focusInside: dialog.contains(document.activeElement), count: dialog.querySelector('.holo__count').textContent };
    });
  const opened = await inside();
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  const afterTabs = await inside();
  await page.keyboard.press('ArrowRight');
  const afterArrow = await inside();
  const imageLoaded = await page.evaluate(async () => {
    const image = document.querySelector('dialog.holo img');
    if (!image.complete) await new Promise((resolve) => image.addEventListener('load', resolve, { once: true }));
    return image.naturalWidth > 0;
  });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  const closed = await page.evaluate(() => ({
    open: document.querySelector('dialog.holo').open,
    focusBackOnButton: document.activeElement === document.querySelector('[data-hologram="1"]'),
  }));
  return {
    opensWithEnter: opened.open && opened.focusInside,
    focusStaysInside: afterTabs.open && afterTabs.focusInside,
    arrowSteps: opened.count !== afterArrow.count,
    figureLoads: imageLoaded,
    escapeCloses: !closed.open,
    focusReturns: closed.focusBackOnButton,
  };
}

/** The checks on a desktop-sized window. */
async function checkDesktop(name, browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const problems = watchProblems(page);
  await openSite(page, SITE);
  const result = { ...(await describePage(page)), renderer: await graphicsHardware(page) };
  result.frameTimes = { hero: await frameTimes(page, 4000) };
  await saveShot(page, `${name}-hero`);
  result.visit = await visitPlatforms(page);
  await page.evaluate(() => document.querySelectorAll('.platform')[2].scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(2500);
  result.frameTimes.platform = await frameTimes(page, 4000);
  result.frameTimes.scrolling = await frameTimes(page, 4000, { scroll: true });
  result.tierAfterwards = await page.evaluate(() => window.__lab.tier);
  result.motion = await flyPlatforms(page); // each platform flies as one piece
  await page.evaluate(() => document.querySelectorAll('.platform')[2].scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(1500);
  await saveShot(page, `${name}-platform`);
  result.viewer = await useViewerByKeyboard(page);
  await page.evaluate(() => window.__lab.lightbox.open(12));
  await page.waitForTimeout(2000);
  await saveShot(page, `${name}-hologram`);
  await page.evaluate(() => window.__lab.lightbox.close());
  result.problems = [...problems];
  result.graphicsDriverNotes = problems.driverNotes;
  result.cancelledRequests = problems.cancelledRequests;
  await context.close();
  return result;
}

/** The checks on a phone-sized screen (Firefox cannot emulate a phone, so it gets a narrow window). */
async function checkPhone(name, browser) {
  const phone = name === 'webkit' ? devices['iPhone 15'] : name === 'chromium' ? devices['Pixel 7'] : { viewport: { width: 390, height: 844 } };
  const context = await browser.newContext({ ...phone });
  const page = await context.newPage();
  const problems = watchProblems(page);
  await openSite(page, SITE);
  const result = await page.evaluate(() => ({
    tier: window.__lab.tier,
    webgl: !!window.__lab.scene,
    screenWidth: document.documentElement.clientWidth,
  }));
  result.visit = await visitPlatforms(page);
  // The page must never be wider than the screen.
  result.pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  result.noSidewaysScroll = result.pageWidth <= result.screenWidth;
  // Platforms here are taller than the screen: leaning must not push a deck past its edge.
  result.motion = await flyPlatforms(page);
  await page.evaluate(() => document.querySelectorAll('.platform')[2].scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(2500);
  await saveShot(page, `${name}-phone`);
  result.problems = [...problems];
  result.graphicsDriverNotes = problems.driverNotes;
  result.cancelledRequests = problems.cancelledRequests;
  await context.close();
  return result;
}

/** WCAG relative luminance of an sRGB colour [r, g, b] (0..255). Source: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html */
function luminance([r, g, b]) {
  const linear = (channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/**
 * Contrast of the text of the first visible element matching each selector,
 * against what is really drawn behind its letters. The element is photographed
 * twice, with its text and with the text made transparent. The pixels that
 * differ are the letters; the second photo shows what lies behind each of
 * them. Reported: the contrast for the typical letter pixel (median) and a
 * near-worst one (the 5 % with the least contrast), because the background is
 * a gradient over a scene, not one colour.
 * @param {import('playwright').Page} page
 * @param {string[]} selectors
 */
async function measureContrast(page, selectors) {
  const rows = [];
  /** Raw RGB pixels of the element as it is on screen. */
  const photograph = async (target) => (await sharp(await target.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  for (const selector of selectors) {
    const target = page.locator(selector).first();
    if (!(await target.count()) || !(await target.isVisible())) {
      rows.push({ selector, missing: true });
      continue;
    }
    await target.scrollIntoViewIfNeeded();
    const withText = await photograph(target);
    const style = await target.evaluate((element) => {
      const computed = getComputedStyle(element);
      // The colour the text is painted in, as numbers (a canvas converts any CSS colour).
      const context = document.createElement('canvas').getContext('2d');
      context.fillStyle = computed.color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      // Children with a colour of their own (a badge, a link) keep it and are left out.
      // No transition, or the second photo would catch the text half faded.
      element.style.setProperty('transition', 'none', 'important');
      element.style.setProperty('color', 'transparent', 'important');
      return { color: [r, g, b], fontSizePx: parseFloat(computed.fontSize), fontWeight: Number(computed.fontWeight) };
    });
    const withoutText = await photograph(target);
    await target.evaluate((element) => {
      element.style.removeProperty('color');
      element.style.removeProperty('transition');
    });

    const text = luminance(style.color);
    const ratios = [];
    for (let i = 0; i < withoutText.length; i += 3) {
      // A letter pixel: clearly different between the two photos.
      const difference = Math.abs(withText[i] - withoutText[i]) + Math.abs(withText[i + 1] - withoutText[i + 1]) + Math.abs(withText[i + 2] - withoutText[i + 2]);
      if (difference < 48) continue;
      const background = luminance([withoutText[i], withoutText[i + 1], withoutText[i + 2]]);
      ratios.push((Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05));
    }
    if (ratios.length < 20) {
      rows.push({ selector, missing: true }); // no letters found (nothing changed between the photos)
      continue;
    }
    ratios.sort((a, b) => a - b);
    // WCAG AA: 4.5:1, or 3:1 for large text (24 px, or 18.66 px bold).
    const large = style.fontSizePx >= 24 || (style.fontSizePx >= 18.66 && style.fontWeight >= 700);
    const required = large ? 3 : 4.5;
    const typical = +ratios[Math.floor(ratios.length / 2)].toFixed(2);
    const nearWorst = +ratios[Math.floor(ratios.length * 0.05)].toFixed(2);
    rows.push({ selector, fontSizePx: style.fontSizePx, required, typical, nearWorst, passes: nearWorst >= required });
  }
  return rows;
}

/** axe-core in three states of the page, and the accessibility tree. Chromium only. */
async function checkAccessibility(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await openSite(page, SITE);
  /** Run the WCAG A and AA rules plus axe's best-practice rules; keep what matters of the answer. */
  const audit = async () => {
    const { violations, incomplete, passes } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    const brief = (items) => items.map((item) => ({ id: item.id, impact: item.impact, help: item.help, nodes: item.nodes.length, example: item.nodes[0]?.target.join(' ') }));
    return { rulesPassed: passes.length, violations: brief(violations), needsReview: brief(incomplete) };
  };
  const result = { top: await audit() };
  await visitPlatforms(page); // so every platform has arrived and is audited as shown
  result.allPlatformsShown = await audit();
  // axe cannot judge contrast over gradients and canvases, so it is measured from pixels.
  // Motion is paused for this, so the scene behind the text holds still.
  await page.locator('.hud__pause').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1500);
  const heroText = await measureContrast(page, ['.hero__eyebrow', '.hero__tagline', '.hero__lead', '.hero__lead a', '.hero__cue', '.hud__pause span']);
  await page.evaluate(() => document.querySelectorAll('.platform')[2].scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(1500);
  const platformText = await measureContrast(page, [
    '.platform.is-focus .platform__label', '.platform.is-focus .platform__label > :first-child', '.platform.is-focus .platform__title a', '.platform.is-focus .platform__text p',
    '.platform.is-focus .platform__more-label a', '.platform.is-focus [data-readme-text] p',
    '.platform.is-focus .btn', '.platform.is-focus .btn--holo', '.ringmap__count', '.ringmap__count b',
  ]);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1500);
  const footerText = await measureContrast(page, ['.footer__name', '.footer__links a', '.footer__note']);
  await page.evaluate(() => window.__lab.lightbox.open(1));
  await page.waitForTimeout(1500);
  result.viewerOpen = await audit();
  const viewerText = await measureContrast(page, ['#holo-title', '.holo__text', '.holo__source', '.holo__count', '.holo__close', '.holo__step']);
  result.contrast = [...heroText, ...platformText, ...footerText, ...viewerText];
  await page.evaluate(() => window.__lab.lightbox.close());
  await page.locator('.hud__pause').click();
  // The accessibility tree as text: roles and names in reading order.
  writeFileSync(`${RESULTS}aria-snapshot.yml`, `${await page.locator('body').ariaSnapshot()}\n`);
  await context.close();
  return result;
}

async function main() {
  mkdirSync(SHOTS, { recursive: true });
  if (ACCESSIBILITY_ONLY) {
    const report = JSON.parse(readFileSync(`${RESULTS}browser-check.json`, 'utf8'));
    const browser = await chromium.launch();
    report.accessibility = await checkAccessibility(browser);
    await browser.close();
    writeFileSync(`${RESULTS}browser-check.json`, `${JSON.stringify(report, null, 2)}\n`);
    console.log('updated the accessibility part of results/browser-check.json');
    return;
  }
  const report = { site: SITE, date: new Date().toISOString().slice(0, 10), headed: HEADED, engines: {} };
  for (const [name, type] of Object.entries(ENGINES)) {
    const browser = await type.launch({ headless: !HEADED });
    report.engines[name] = { version: browser.version(), desktop: await checkDesktop(name, browser), phone: await checkPhone(name, browser) };
    if (name === 'chromium' && !HEADED && !DEPLOYED) report.accessibility = await checkAccessibility(browser);
    await browser.close();
    console.log(name, 'done');
  }
  const file = `browser-check${DEPLOYED ? '-deployed' : ''}${HEADED ? '-headed' : ''}.json`;
  writeFileSync(`${RESULTS}${file}`, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`wrote results/${file}`);
}

await main();
