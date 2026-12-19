// scripts/compare-text-protection.mjs — which ways of protecting the hero's
// text meet the contrast minimum, and which do not.
//
// Global context: the hero's text floats on the 3D scene. The site protects it
// with a dark rim and halo around the letters (--halo in src/styles/tokens.css)
// and a see-through shade behind the lower lines (--shade in
// src/styles/hero.css). This script measures the site as it is next to the
// alternatives that were considered, so the choice rests on numbers anyone can
// take again: no protection at all (a control), the soft halo alone, the soft
// halo with four strengths of shade (the design planned first), a rim of one
// pixel, and the site's halo without its shade (what the shade adds).
//
// Every alternative is the same page with one style rule swapped in, measured
// on the same paused moments of the scene: they differ in nothing else. The
// measurement is the one check-browsers.mjs records (scripts/contrast-photos.mjs).
//
// Usage:
//   npm run dev                         (in another terminal)
//   npm run compare:text-protection     (about twenty minutes, no window)
// Writes results/text-protection.json; `npm run report:checks` turns it into a table.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { DEV_SITE, openSite } from './browser-helpers.mjs';
import { HERO_TEXT, MOMENTS, SCREENS, WHITE_BACKDROP, contrastRow, measureContrast, setPaused } from './contrast-photos.mjs';

const RESULTS = fileURLToPath(new URL('../results/', import.meta.url));
/** The hero's own lines; the pause button in HERO_TEXT has a surface of its own. */
const TEXT = HERO_TEXT.filter((selector) => selector.startsWith('.hero'));

/** The halo planned first: four blurred shadows of the page colour, no rim. */
const SOFT_HALO = '0 0 2px var(--void), 0 0 5px var(--void), 0 0 12px rgb(5 3 15 / 0.9), 0 0 26px rgb(5 3 15 / 0.7)';
/** The blurred shadows the site puts around its rim. */
const FADE = '0 0 5px var(--void), 0 0 12px rgb(5 3 15 / 0.9), 0 0 26px rgb(5 3 15 / 0.7)';
/** A rim one pixel wide: the text's shadow, unblurred, moved one pixel in each of eight directions. */
const RIM_1PX = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => `${x}px ${y}px 0 var(--void)`).join(', ');
/** A style rule that swaps in a halo and a strength of shade (0 to 1). */
const rule = (halo, shade) => `:root { --halo: ${halo} !important; } .hero { --shade: rgb(5 3 15 / ${shade}) !important; }`;

/** What is compared. `css` is added to the page; none for the site as it is. */
const CANDIDATES = [
  { name: 'No halo, no shade (control)', css: rule('none', 0) },
  { name: 'Soft halo, no shade', css: rule(SOFT_HALO, 0) },
  { name: 'Soft halo, shade 35 %', css: rule(SOFT_HALO, 0.35) },
  { name: 'Soft halo, shade 45 %', css: rule(SOFT_HALO, 0.45) },
  { name: 'Soft halo, shade 55 %', css: rule(SOFT_HALO, 0.55) },
  { name: 'Soft halo, shade 65 %', css: rule(SOFT_HALO, 0.65) },
  {
    name: 'Soft halo, shade 65 %, the scroll cue in the lightest ink, a shade behind the eyebrow too',
    css: `${rule(SOFT_HALO, 0.65)} .hero__cue { color: var(--ink) !important; } .hero__eyebrow { border-radius: 999px; background: var(--shade); box-shadow: 0 0 1rem 1rem var(--shade); }`,
  },
  { name: 'Rim of 1 px and fade, shade 35 %', css: rule(`${RIM_1PX}, ${FADE}`, 0.35) },
  { name: 'Rim of 2 px drawn once and fade, shade 35 %', css: rule(`var(--rim), ${FADE}`, 0.35) },
  { name: 'The site without its shade (rim of 2 px drawn twice and fade)', css: '.hero { --shade: transparent !important; }' },
  { name: 'The site as it is (rim of 2 px drawn twice and fade, shade 35 %)', css: '' },
];

/** Every candidate's lines, where the page is now: { candidate name: measureContrast() result }. */
async function measureCandidates(page) {
  const found = {};
  for (const candidate of CANDIDATES) {
    // Source: https://playwright.dev/docs/api/class-page#page-add-style-tag
    const tag = candidate.css ? await page.addStyleTag({ content: candidate.css }) : null;
    found[candidate.name] = await measureContrast(page, TEXT);
    if (tag) await tag.evaluate((node) => node.remove());
  }
  return found;
}

const browser = await chromium.launch();
const rows = [];
for (const [width, height] of SCREENS) {
  // The same page as in check-browsers.mjs: the highest tier, the lowest at phone size, not scrolled.
  const quality = width < 600 ? 'low' : 'high';
  const where = { screen: `${width} × ${height}`, quality };
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await openSite(page, `${DEV_SITE}?quality=${quality}`);
  await page.waitForFunction(() => window.scrollY === 0 && window.__lab.scroll.progress === 0);
  const moments = [];
  for (let m = 0; m < MOMENTS; m++) {
    if (m) {
      await setPaused(page, false);
      await page.waitForTimeout(1500);
    }
    await setPaused(page, true);
    moments.push(await measureCandidates(page));
  }
  const white = await page.addStyleTag({ content: WHITE_BACKDROP });
  await page.waitForTimeout(400);
  const overWhite = await measureCandidates(page);
  await white.evaluate((node) => node.remove());
  for (const { name } of CANDIDATES) {
    TEXT.forEach((selector, i) => {
      const row = contrastRow(selector, moments.map((moment) => moment[name][i]), { candidate: name, ...where });
      const onWhite = contrastRow(selector, [overWhite[name][i]]);
      if (!row.missing && !onWhite.missing) row.overWhite = { typical: onWhite.typical, nearWorst: onWhite.nearWorst, passes: onWhite.passes };
      rows.push(row);
    });
  }
  await context.close();
  console.log(`compared at ${where.screen}`);
}
await browser.close();

writeFileSync(
  `${RESULTS}text-protection.json`,
  `${JSON.stringify({ site: DEV_SITE, date: new Date().toISOString().slice(0, 10), screens: SCREENS.map(([w, h]) => `${w} × ${h}`), moments: MOMENTS, candidates: CANDIDATES, rows }, null, 2)}\n`,
);
console.log('wrote results/text-protection.json');
