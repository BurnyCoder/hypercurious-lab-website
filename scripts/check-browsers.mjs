// scripts/check-browsers.mjs — the same checks in three browser engines, plus
// an accessibility audit.
//
// Global context: the site is developed in Chromium. This script loads it in
// Chromium, Firefox and WebKit (the engine of Safari) with Playwright and
// checks, in each: no console errors, WebGL running, every platform arriving
// with its backdrop drawn, each platform flying as one piece (its thrusters
// staying under its deck), the hologram viewer working from the keyboard, no
// sideways scrolling on a phone-sized screen, and how long frames take.
// In Chromium it also runs the axe-core accessibility rules, saves the
// accessibility tree (what a screen reader is given) for reading, and measures
// from photos how well each kind of text stands out from what is drawn around
// it (scripts/contrast.mjs): the text on the platforms and in the viewer once,
// the text over the open scene at five screen sizes and five moments each.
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
import { differingShare, letterContrast, worstOfMoments } from './contrast.mjs';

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

/** Photograph an element as it is on screen: raw RGB bytes and the photo's size. */
async function photograph(target) {
  const { data, info } = await sharp(await target.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/**
 * Pause or resume the site's motion with its own button, and wait for the
 * frame that shows it. The button is clicked through the DOM, not with the
 * mouse: a mouse on its way to the button would shift the camera (the scene
 * follows the pointer, and keeps easing toward it while paused), and the
 * photos of one text must all show the same scene.
 * @param {import('playwright').Page} page
 * @param {boolean} paused
 */
async function setPaused(page, paused) {
  await page.evaluate((wanted) => {
    if (window.__lab.loop.paused !== wanted) document.querySelector('.hud__pause').click();
    // Two animation frames: the first draws the new state, the second follows its presentation.
    return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, paused);
  await page.waitForTimeout(400);
}

/** Two photos count as the same picture when at most this share of their pixels differs (see measureContrast()). */
const SAME_PICTURE = 0.005;

/**
 * Contrast of the text of the first visible element matching each selector,
 * against what is really drawn immediately next to its letters (the W3C test
 * procedure; see scripts/contrast.mjs). The element is photographed
 * with its text black, white and transparent. The first two show where the
 * letters are whatever is behind them; the third shows what is around them, a
 * halo included. Motion must be paused, so the photos show the same scene.
 * @param {import('playwright').Page} page
 * @param {string[]} selectors
 * @returns {Promise<object[]>} per selector: the result of letterContrast()
 *   with the font size and the contrast ratio WCAG AA asks of it, or
 *   `{ missing: reason }` when the text could not be measured
 */
async function measureContrast(page, selectors) {
  const found = [];
  for (const selector of selectors) {
    const target = page.locator(selector).first();
    if (!(await target.count()) || !(await target.isVisible())) {
      found.push({ missing: 'not shown' });
      continue;
    }
    await target.scrollIntoViewIfNeeded();
    const style = await target.evaluate((element) => {
      const computed = getComputedStyle(element);
      // The colour the text is painted in, as numbers (a canvas converts any CSS colour).
      const context = document.createElement('canvas').getContext('2d');
      context.fillStyle = computed.color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      // No transition, or a photo would catch the text half way between two colours.
      element.style.setProperty('transition', 'none', 'important');
      return { color: [r, g, b], fontSizePx: parseFloat(computed.fontSize), fontWeight: Number(computed.fontWeight) };
    });
    // Children with a colour of their own (a badge, a link) keep it and are left out.
    // The transparent photo is taken first and last: the two are the same
    // picture unless something moved meanwhile, and then the photos cannot be
    // compared pixel by pixel, so they are taken again. (The hologram viewer,
    // for one, settles a pixel lower a moment after it opens.) "The same" allows
    // SAME_PICTURE of the pixels to differ: Chromium redraws the rounded ends of
    // the footer note's dark pill a shade lighter or darker each time the text
    // colour changes (8 of its 10,240 pixels, at the left and right edge, far
    // from the letters), while a shift by one pixel or a running scene changes
    // every edge in the photo.
    let photos = null;
    for (let attempt = 0; attempt < 4 && !photos; attempt++) {
      if (attempt) await page.waitForTimeout(700);
      const taken = {};
      for (const [name, color] of [['before', 'transparent'], ['black', '#000'], ['white', '#fff'], ['bare', 'transparent']]) {
        await target.evaluate((element, value) => element.style.setProperty('color', value, 'important'), color);
        taken[name] = await photograph(target);
      }
      if (differingShare(taken.before.data, taken.bare.data) <= SAME_PICTURE && taken.black.data.length === taken.bare.data.length && taken.white.data.length === taken.bare.data.length) photos = taken;
    }
    await target.evaluate((element) => {
      element.style.removeProperty('color');
      element.style.removeProperty('transition');
    });
    if (!photos) {
      console.warn(`${selector} did not hold still for its photos`);
      found.push({ missing: 'did not hold still' });
      continue;
    }
    const measured = letterContrast({
      black: photos.black.data,
      white: photos.white.data,
      bare: photos.bare.data,
      width: photos.bare.width,
      height: photos.bare.height,
      textColor: style.color,
    });
    // WCAG AA: 4.5:1, or 3:1 for large text (24 px, or 18.66 px bold).
    const large = style.fontSizePx >= 24 || (style.fontSizePx >= 18.66 && style.fontWeight >= 700);
    found.push(measured ? { ...measured, fontSizePx: style.fontSizePx, required: large ? 3 : 4.5 } : { missing: 'no letters found' });
  }
  return found;
}

/**
 * A row of the results for one text, from its measurements at one or more
 * moments (see worstOfMoments() in scripts/contrast.mjs).
 * @param {string} selector
 * @param {object[]} moments - measureContrast() results for this text
 * @param {object} [where] - further columns, e.g. the screen size
 */
function contrastRow(selector, moments, where = {}) {
  // Not measured at one moment: no row of numbers, and the reason why.
  const gap = moments.find((moment) => moment.missing);
  if (gap) return { selector, ...where, missing: gap.missing };
  return { selector, ...where, fontSizePx: moments[0].fontSizePx, required: moments[0].required, ...worstOfMoments(moments, moments[0].required) };
}

/** Screen sizes at which the text over the open scene is measured, [width, height] in CSS pixels: a wide and short window, two common desktop sizes, an upright tablet, a phone. */
const SCREENS = [[1894, 900], [1440, 900], [1280, 720], [820, 1180], [390, 844]];
/** How many moments of the moving scene each of those texts is measured at. */
const MOMENTS = 5;
/** The text that floats over the open scene: at the top of the page, */
const HERO_TEXT = ['.hero__eyebrow', '.hero__tagline', '.hero__lead', '.hero__lead a', '.hero__cue', '.hud__pause span'];
/** and at its end. */
const FOOTER_TEXT = ['.footer__name', '.footer__links a', '.footer__note'];
/** Hides the scene and puts pure white in its place: the brightest thing that could ever be behind the text. */
const WHITE_BACKDROP = '#collider { visibility: hidden !important; } #space { background: #fff !important; }';

/**
 * Measure texts where the page is now: at several moments of the scene, and
 * once over pure white. The white backdrop is the designers' test for text
 * over pictures: text that can be read over white can be read over anything
 * lighter text is put on.
 * Source: https://prototypr.io/news/techniques-to-display-text-over-background-images
 * @param {import('playwright').Page} page
 * @param {string[]} selectors
 * @param {object} where - columns added to every row (screen size, quality tier)
 */
async function measureAtMoments(page, selectors, where) {
  const moments = [];
  for (let m = 0; m < MOMENTS; m++) {
    if (m) {
      // Let the scene run on: robots fly, collisions flash, the galaxy turns.
      await setPaused(page, false);
      await page.waitForTimeout(1500);
    }
    await setPaused(page, true);
    moments.push(await measureContrast(page, selectors));
  }
  const style = await page.addStyleTag({ content: WHITE_BACKDROP });
  await page.waitForTimeout(400);
  const overWhite = await measureContrast(page, selectors);
  await style.evaluate((node) => node.remove());
  await setPaused(page, false);
  return selectors.map((selector, i) => {
    const row = contrastRow(selector, moments.map((moment) => moment[i]), where);
    const white = contrastRow(selector, [overWhite[i]]);
    if (!row.missing && !white.missing) row.overWhite = { typical: white.typical, nearWorst: white.nearWorst, passes: white.passes };
    return row;
  });
}

/**
 * Contrast of the text that floats over the open scene (hero, pause button,
 * footer), on a page of its own per screen size.
 *
 * Why apart from the rest: what is behind this text is the scene itself, so
 * the numbers mean something only if the scene is the one a visitor sees.
 *   - The highest quality tier is pinned (`?quality=high`): it adds the glow,
 *     which makes the backdrop brighter. The phone size gets the tier a phone
 *     gets. Without the pin a headless browser, drawing in software, is moved
 *     down to the lowest tier within seconds.
 *   - The hero is measured on a page that has not been scrolled, and the
 *     footer after a jump made with `behavior: 'instant'`. The page sets
 *     `scroll-behavior: smooth`, so a plain scrollTo() only starts a glide and
 *     a fixed wait may end anywhere along it.
 *   - Each row records how bright the backdrop was, so an empty one shows.
 * @param {import('playwright').Browser} browser
 */
async function measureOverScene(browser) {
  const rows = [];
  for (const [width, height] of SCREENS) {
    const quality = width < 600 ? 'low' : 'high';
    const where = { screen: `${width} × ${height}`, quality };
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await openSite(page, `${SITE}?quality=${quality}`);
    await page.waitForFunction(() => window.scrollY === 0 && window.__lab.scroll.progress === 0);
    rows.push(...(await measureAtMoments(page, HERO_TEXT, where)));
    await saveShot(page, `hero-${width}x${height}`);
    // Source: https://developer.mozilla.org/en-US/docs/Web/API/Window/scrollTo
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    // The camera has arrived when the eased flight progress equals the one of the scroll position.
    await page.waitForFunction(() => window.__lab.scroll.target > 1 && window.__lab.scroll.progress === window.__lab.scroll.target);
    await page.waitForTimeout(1500);
    rows.push(...(await measureAtMoments(page, FOOTER_TEXT, where)));
    await saveShot(page, `footer-${width}x${height}`);
    await context.close();
    console.log(`contrast over the scene measured at ${where.screen}`);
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
  // Motion is paused for this, so what is behind the text holds still. The
  // jump to the platform is instant: the page's smooth scrolling would still
  // be gliding when the photos are taken.
  const screen = '1440 × 900';
  /** Rows for texts measured once, where the page is now. */
  const rowsFor = async (selectors) => (await measureContrast(page, selectors)).map((measured, i) => contrastRow(selectors[i], [measured], { screen }));
  await page.evaluate(() => document.querySelectorAll('.platform')[2].scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(1500);
  await setPaused(page, true);
  const platformText = await rowsFor([
    '.platform.is-focus .platform__label', '.platform.is-focus .platform__label > :first-child', '.platform.is-focus .platform__title a', '.platform.is-focus .platform__text p',
    '.platform.is-focus .platform__more-label a', '.platform.is-focus [data-readme-text] p',
    '.platform.is-focus .btn', '.platform.is-focus .btn--holo', '.ringmap__count', '.ringmap__count b',
  ]);
  await page.evaluate(() => window.__lab.lightbox.open(1));
  await page.waitForTimeout(1500);
  result.viewerOpen = await audit();
  const viewerText = await rowsFor(['#holo-title', '.holo__text', '.holo__source', '.holo__count', '.holo__close', '.holo__step']);
  result.contrast = [...platformText, ...viewerText];
  await page.evaluate(() => window.__lab.lightbox.close());
  await setPaused(page, false);
  // The accessibility tree as text: roles and names in reading order.
  writeFileSync(`${RESULTS}aria-snapshot.yml`, `${await page.locator('body').ariaSnapshot()}\n`);
  await context.close();
  // The text over the open scene (hero, pause button, footer), on pages of its own.
  result.sceneContrast = await measureOverScene(browser);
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
