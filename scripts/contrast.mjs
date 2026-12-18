// scripts/contrast.mjs — how well letters stand out from what is drawn around them.
//
// Global context: much of the site's text floats over a moving 3D scene, where
// a rule-based checker (axe) cannot judge contrast. scripts/check-browsers.mjs
// therefore photographs the text in a real browser and hands the photos to
// this module, which is pure (pixels in, numbers out) and tested in
// tests/contrast.test.js.
//
// The method is the test procedure of the W3C techniques for contrast:
//   1. measure the relative luminance of the letters,
//   2. measure the relative luminance of "the background pixels immediately
//      next to the letter",
//   3. contrast ratio = (lighter + 0.05) / (darker + 0.05),
//   4. check it against 4.5:1, or 3:1 for large text.
// Sources: https://www.w3.org/WAI/WCAG22/Techniques/general/G18 (4.5:1)
//          https://www.w3.org/WAI/WCAG22/Techniques/general/G145 (3:1, large text)
// Step 2 is why a dark halo around light letters helps, as both techniques
// say it may: it changes what is immediately next to the letter.
//
// Finding the letters: each text is photographed three times, painted black,
// painted white, and not painted at all. A browser blends a letter over its
// backdrop by how much of the pixel the letter covers, so
//   black photo = backdrop × (1 − coverage)
//   white photo = backdrop × (1 − coverage) + 255 × coverage
// and their difference is 255 × coverage whatever the backdrop is. (Comparing
// a photo of the text as it is with one without it, as the check first did,
// loses the letters that look like their backdrop: the ones that matter.)

/** A pixel counts as letter from this coverage up, */
const LETTER = 0.5;
/** and as backdrop below this one; in between is the smoothed edge of a letter, which is neither. */
const CLEAR = 0.05;
/** How far from a letter pixel "immediately next to the letter" reaches, in pixels: past a smoothed edge one pixel wide. */
const REACH = 2;
/** Fewer letter pixels than this is no text (a stray difference between the photos). */
const FEWEST_LETTERS = 20;

/**
 * WCAG relative luminance of an sRGB colour: 0 for black, 1 for white.
 * Source: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
 * @param {ArrayLike<number>} rgb - [r, g, b], each 0..255
 */
export function luminance([r, g, b]) {
  // Undo the sRGB encoding of one channel, so the three can be added as light.
  const linear = (channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  // The eye's sensitivity to red, green and blue light.
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/**
 * WCAG contrast ratio of two relative luminances, from 1 (equal) to 21 (black on white).
 * Source: https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
 */
export function contrastRatio(a, b) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * The share of pixels in which two photos of the same size differ, 0..1.
 * The check takes the same photo before and after the others of a text: if
 * the two differ, something moved in between (the scene, or the page's
 * layout by a pixel) and the photos cannot be compared pixel by pixel.
 * @param {ArrayLike<number>} a - raw RGB bytes, 3 per pixel
 * @param {ArrayLike<number>} b
 */
export function differingShare(a, b) {
  if (a.length !== b.length) return 1;
  let differing = 0;
  for (let i = 0; i < a.length; i += 3) {
    // More than a rounding step in the three channels together.
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) differing += 1;
  }
  return differing / (a.length / 3);
}

/** The value a share `q` of the way through an ascending list (0.5: the median). */
const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];

/**
 * Contrast of one text against the pixels immediately next to its letters.
 * @param {object} photos - three photos of the same element, as raw RGB bytes (3 per pixel, row by row)
 * @param {ArrayLike<number>} photos.black - with the text painted black
 * @param {ArrayLike<number>} photos.white - with the text painted white
 * @param {ArrayLike<number>} photos.bare - with the text transparent (halo and backdrop remain)
 * @param {number} photos.width - of each photo, in pixels
 * @param {number} photos.height
 * @param {number[]} photos.textColor - the colour the text is really painted in, [r, g, b]
 * @returns {null | {letters:number, typical:number, nearWorst:number, backdropMedian:number, backdropMax:number}}
 *   null when the photos show no letters. `typical`: the contrast against the
 *   median backdrop pixel next to a letter; `nearWorst`: against the 5 % of
 *   them that give the least; `backdrop…`: the luminance of those pixels.
 */
export function letterContrast({ black, white, bare, width, height, textColor }) {
  const pixels = width * height;
  // How much of each pixel the text covers (see the file header), 0..1.
  const coverage = new Float32Array(pixels);
  for (let p = 0; p < pixels; p++) {
    const i = p * 3;
    coverage[p] = (white[i] - black[i] + white[i + 1] - black[i + 1] + white[i + 2] - black[i + 2]) / 765;
  }
  // Mark every pixel within REACH of a letter pixel.
  const nextToLetter = new Uint8Array(pixels);
  let letters = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (coverage[y * width + x] < LETTER) continue;
      letters += 1;
      for (let ny = Math.max(0, y - REACH); ny <= Math.min(height - 1, y + REACH); ny++) {
        for (let nx = Math.max(0, x - REACH); nx <= Math.min(width - 1, x + REACH); nx++) nextToLetter[ny * width + nx] = 1;
      }
    }
  }
  if (letters < FEWEST_LETTERS) return null;

  // Of those, the ones the text does not touch are the backdrop a reader sees the letter against.
  const text = luminance(textColor);
  const backdrop = [];
  for (let p = 0; p < pixels; p++) {
    if (nextToLetter[p] && coverage[p] < CLEAR) backdrop.push(luminance([bare[p * 3], bare[p * 3 + 1], bare[p * 3 + 2]]));
  }
  if (!backdrop.length) return null;
  backdrop.sort((a, b) => a - b);
  const ratios = backdrop.map((b) => contrastRatio(text, b)).sort((a, b) => a - b);
  return {
    letters,
    typical: quantile(ratios, 0.5),
    nearWorst: quantile(ratios, 0.05),
    backdropMedian: quantile(backdrop, 0.5),
    backdropMax: backdrop[backdrop.length - 1],
  };
}

/** The middle value of a list of numbers (the mean of the two middle ones for an even count). */
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * One row for a text measured at several moments of a moving scene: it passes
 * only if it could be read at every one of them.
 * @param {(null | ReturnType<typeof letterContrast>)[]} moments - letterContrast() results, one per moment
 * @param {number} required - the contrast ratio asked for (4.5, or 3 for large text)
 * @returns {null | {moments:number, typical:number, nearWorst:number, backdropMedian:number, backdropMax:number, passes:boolean}}
 *   null when the text was not found at some moment. Ratios to two decimals, luminances to three.
 */
export function worstOfMoments(moments, required) {
  if (!moments.length || moments.some((m) => !m)) return null;
  const nearWorst = Math.min(...moments.map((m) => m.nearWorst));
  return {
    moments: moments.length,
    typical: +median(moments.map((m) => m.typical)).toFixed(2),
    nearWorst: +nearWorst.toFixed(2),
    backdropMedian: +median(moments.map((m) => m.backdropMedian)).toFixed(3),
    backdropMax: +Math.max(...moments.map((m) => m.backdropMax)).toFixed(3),
    passes: nearWorst >= required, // judged before rounding
  };
}
