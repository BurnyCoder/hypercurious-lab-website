// scripts/contrast-photos.mjs — the photos behind the contrast measurement.
//
// Global context: scripts/contrast.mjs holds the arithmetic (where the letters
// are, how well they stand out from the pixels next to them). This file takes
// the photos that arithmetic needs from a page in a Playwright browser: each
// text with its letters black, white and transparent, with the site's motion
// paused so all photos show the same scene. Used by check-browsers.mjs (the
// record in results/browser-check.json) and by compare-text-protection.mjs
// (which ways of protecting the hero's text meet the contrast minimum).
// Sources: https://www.w3.org/WAI/WCAG22/Techniques/general/G18 (test procedure)
//          https://playwright.dev/docs/api/class-locator#locator-screenshot
import sharp from 'sharp';
import { differingShare, letterContrast, worstOfMoments } from './contrast.mjs';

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
export async function setPaused(page, paused) {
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
export async function measureContrast(page, selectors) {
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
export function contrastRow(selector, moments, where = {}) {
  // Not measured at one moment: no row of numbers, and the reason why.
  const gap = moments.find((moment) => moment.missing);
  if (gap) return { selector, ...where, missing: gap.missing };
  return { selector, ...where, fontSizePx: moments[0].fontSizePx, required: moments[0].required, ...worstOfMoments(moments, moments[0].required) };
}

/** Screen sizes at which the text over the open scene is measured, [width, height] in CSS pixels: a wide and short window, two common desktop sizes, an upright tablet, a phone. */
export const SCREENS = [[1894, 900], [1440, 900], [1280, 720], [820, 1180], [390, 844]];
/** How many moments of the moving scene each of those texts is measured at. */
export const MOMENTS = 5;
/**
 * The hero's lines that lie on the scene itself, protected by a rim, a halo
 * and a shade (compare-text-protection.mjs compares ways of doing that).
 * (The scroll cue is measured by the span that holds its words. The cue itself
 * also draws a capsule outline in the text colour, which the photos would take
 * for letters; it is a drawing, and this check is about text.)
 */
export const HERO_LINES = ['.hero__eyebrow', '.hero__tagline', '.hero__lead', '.hero__lead a', '.hero__cue span'];
/**
 * The text that floats over the open scene: at the top of the page (the
 * hero's lines, then the texts with a dark surface of their own: the line
 * about the artwork with its button, and the two buttons of the heads-up
 * display, whose labels are hidden on narrow screens),
 */
export const HERO_TEXT = [...HERO_LINES, '.hero__art-text', '.hero__art .artbtn', '.hud__art span', '.hud__pause span'];
/** and at its end. */
export const FOOTER_TEXT = ['.footer__name', '.footer__links a', '.footer__links .artbtn', '.footer__note'];
/** Hides the scene and puts pure white in its place: the brightest thing that could ever be behind the text. */
export const WHITE_BACKDROP = '#collider { visibility: hidden !important; } #space { background: #fff !important; }';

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
export async function measureAtMoments(page, selectors, where) {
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
