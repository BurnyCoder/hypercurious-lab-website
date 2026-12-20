// scripts/check-browsers.mjs — the same checks in three browser engines, plus
// an accessibility audit.
//
// Global context: the site is developed in Chromium. This script loads it in
// Chromium, Firefox and WebKit (the engine of Safari) with Playwright and
// checks, in each: no console errors, WebGL running, every platform arriving
// with its backdrop drawn, each platform flying as one piece (its thrusters
// staying under its deck), the hologram viewer and the note about the artwork
// working from the keyboard, no sideways scrolling on a phone-sized screen,
// and how long frames take.
// In Chromium it also runs the axe-core accessibility rules, saves the
// accessibility tree (what a screen reader is given) for reading, and measures
// from photos how well each kind of text stands out from what is drawn around
// it (scripts/contrast.mjs): the text on the platforms, in the viewer and in
// the note about the artwork once, the text over the open scene at five
// screen sizes and five moments each.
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
// results/aria-snapshot.yml, results/aria-snapshot-art-note.yml and results/screenshots/.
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
import { FOOTER_TEXT, HERO_TEXT, SCREENS, contrastRow, measureAtMoments, measureContrast, setPaused } from './contrast-photos.mjs';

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
        // The note about the artwork: the attribute, its method and the selector its styles use.
        // Source: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using#detecting_popover_support
        popover: 'popover' in HTMLElement.prototype && 'showPopover' in HTMLElement.prototype && CSS.supports('selector(:popover-open)'),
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

/**
 * Use the note about the artwork as a visitor without a mouse would, then
 * dismiss it with a click beside it. The note is a popover opened by plain
 * buttons, with no script of the site's involved, so this checks what each
 * engine itself does with `popover` and `popovertarget`.
 * Source: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using
 */
async function useArtNoteByKeyboard(page) {
  // An instant jump to the top: the page scrolls smoothly, and a glide would still be under way.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(600);
  /** Is the note open, and where is the keyboard focus? */
  const state = () =>
    page.evaluate(() => {
      const note = document.getElementById('about-the-art');
      const active = document.activeElement;
      let open = false;
      try {
        open = note.matches(':popover-open');
      } catch {
        // An engine that does not know the selector has no popovers to open.
      }
      return { open, focusInside: note.contains(active), focusOn: active?.closest('.hero, .hud, .footer')?.className.split(' ')[0] ?? '' };
    });
  const press = async (key) => {
    await page.keyboard.press(key);
    await page.waitForTimeout(350);
    return state();
  };
  // From the hero: Enter opens, Tab goes into the note, Escape closes and gives the focus back.
  await page.locator('.hero [popovertarget]').focus();
  const opened = await press('Enter');
  const afterTab = await press('Tab');
  const afterEscape = await press('Escape');
  // From the heads-up display: the same button opens and closes.
  await page.locator('.hud [popovertarget]').focus();
  const hudOnce = await press('Enter');
  const hudTwice = await press('Enter');
  // From the footer, with the other key that presses a button.
  await page.locator('.footer [popovertarget]').focus();
  const fromFooter = await press('Space');
  // A click on the page beside the note ("light dismiss"). The note is in the
  // lower left corner; the point is in the upper right quarter, below the
  // heads-up display's buttons.
  const { width, height } = page.viewportSize();
  await page.mouse.click(width * 0.75, height * 0.3);
  await page.waitForTimeout(350);
  const afterClick = await state();
  return {
    opensWithEnter: opened.open,
    tabGoesInside: afterTab.open && afterTab.focusInside,
    escapeCloses: !afterEscape.open,
    focusReturns: afterEscape.focusOn === 'hero',
    sameButtonCloses: hudOnce.open && !hudTwice.open,
    opensWithSpace: fromFooter.open,
    clickBesideCloses: fromFooter.open && !afterClick.open,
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
  // Last, because it scrolls to both ends of the page and moves the mouse (the camera follows it).
  result.artNote = await useArtNoteByKeyboard(page);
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

/** axe-core in four states of the page, and the accessibility tree. Chromium only. */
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
  // axe cannot judge contrast over gradients and canvases, so it is measured from pixels.
  // Motion is paused for this, so what is behind the text holds still.
  const screen = '1440 × 900';
  /** Rows for texts measured once, where the page is now. */
  const rowsFor = async (selectors) => (await measureContrast(page, selectors)).map((measured, i) => contrastRow(selectors[i], [measured], { screen }));
  // The note about the artwork, opened with the method its buttons call
  // (a mouse on its way to a button would move the camera under the photos).
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/showPopover
  await page.evaluate(() => document.getElementById('about-the-art').showPopover());
  await page.waitForTimeout(600);
  result.artNoteOpen = await audit();
  await setPaused(page, true);
  const noteText = await rowsFor(['#artnote-title', '.artnote__intro', '.artnote__legend dt', '.artnote__legend dd', '.artnote__close']);
  await setPaused(page, false);
  // What a screen reader is given of the open note. (Closed, it is not in the accessibility tree at all.)
  writeFileSync(`${RESULTS}aria-snapshot-art-note.yml`, `${await page.locator('#about-the-art').ariaSnapshot()}\n`);
  await page.evaluate(() => document.getElementById('about-the-art').hidePopover());
  await visitPlatforms(page); // so every platform has arrived and is audited as shown
  result.allPlatformsShown = await audit();
  // The jump to the platform is instant: the page's smooth scrolling would
  // still be gliding when the photos are taken.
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
  result.contrast = [...platformText, ...viewerText, ...noteText];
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
