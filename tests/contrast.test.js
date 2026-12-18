// tests/contrast.test.js — the arithmetic behind the text-contrast check.
//
// Global context: scripts/check-browsers.mjs photographs each kind of text on
// the page and hands the photos to scripts/contrast.mjs, which says how well
// the letters stand out from what is drawn around them. That module is pure
// (pixels in, numbers out), so it is pinned down here on small made-up
// pictures whose right answer is known in advance.
//
// Why it has tests of its own: the first version of the check found the
// letters by comparing a photo with the text to one without it, and so lost
// exactly the letters that looked like their backdrop. It reported the hero as
// easy to read while a third of the tagline sat on the galaxy's bright core.
import { describe, it, expect } from 'vitest';
import { luminance, contrastRatio, letterContrast, differingShare, worstOfMoments } from '../scripts/contrast.mjs';

const WIDTH = 24;
const HEIGHT = 16;

/**
 * The three photos the check takes of one element, made up from a backdrop
 * and a letter shape: the text painted black, painted white, and not painted.
 * A browser blends a letter over its backdrop by the letter's coverage of the
 * pixel (1 inside, 0 outside, in between on the smoothed edge), which is what
 * this does.
 * @param {(x:number, y:number)=>number[]} backdrop - colour [r, g, b] behind pixel (x, y)
 * @param {(x:number, y:number)=>number} coverage - how much of pixel (x, y) the letter covers, 0..1
 */
function photos(backdrop, coverage) {
  const black = new Uint8Array(WIDTH * HEIGHT * 3);
  const white = new Uint8Array(WIDTH * HEIGHT * 3);
  const bare = new Uint8Array(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const c = coverage(x, y);
      backdrop(x, y).forEach((value, channel) => {
        const i = (y * WIDTH + x) * 3 + channel;
        bare[i] = value;
        black[i] = Math.round(value * (1 - c));
        white[i] = Math.round(value * (1 - c) + 255 * c);
      });
    }
  }
  return { black, white, bare, width: WIDTH, height: HEIGHT };
}

/** A solid bar of "letter", 12 by 4 pixels, in the middle of the picture. */
const bar = (x, y) => (x >= 6 && x < 18 && y >= 6 && y < 10 ? 1 : 0);
/** Distance of a pixel from the bar, in pixels (0 inside it); the larger of the sideways and the vertical gap. */
const fromBar = (x, y) => Math.max(6 - x, x - 17, 6 - y, y - 9, 0);

describe('contrast: luminance and ratio', () => {
  // Reference values: the definitions in WCAG 2.2.
  // Source: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
  //         https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
  it('gives white 1, black 0 and mid grey about a fifth', () => {
    expect(luminance([255, 255, 255])).toBeCloseTo(1, 6);
    expect(luminance([0, 0, 0])).toBe(0);
    expect(luminance([128, 128, 128])).toBeCloseTo(0.2159, 3);
  });

  it('weighs green most and blue least', () => {
    expect(luminance([0, 255, 0])).toBeCloseTo(0.7152, 4);
    expect(luminance([255, 0, 0])).toBeCloseTo(0.2126, 4);
    expect(luminance([0, 0, 255])).toBeCloseTo(0.0722, 4);
  });

  it('gives 21:1 for black on white, either way round, and 1:1 for equal colours', () => {
    expect(contrastRatio(1, 0)).toBeCloseTo(21, 6);
    expect(contrastRatio(0, 1)).toBeCloseTo(21, 6);
    expect(contrastRatio(0.3, 0.3)).toBe(1);
  });
});

describe('contrast: letters against what is around them', () => {
  it('measures white letters on an even grey backdrop', () => {
    const grey = [100, 100, 100];
    const result = letterContrast({ ...photos(() => grey, bar), textColor: [255, 255, 255] });
    const expected = contrastRatio(1, luminance(grey));
    expect(result.letters).toBe(48);
    expect(result.typical).toBeCloseTo(expected, 4);
    expect(result.nearWorst).toBeCloseTo(expected, 4);
    expect(result.backdropMedian).toBeCloseTo(luminance(grey), 4);
  });

  it('still finds letters that are the colour of their backdrop, and reports 1:1', () => {
    // The first version of the check dropped these: a letter pixel had to
    // differ from the backdrop to count as one.
    const ink = [238, 235, 255];
    const result = letterContrast({ ...photos(() => ink, bar), textColor: ink });
    expect(result.letters).toBe(48);
    expect(result.nearWorst).toBeCloseTo(1, 4);
  });

  it('reads the backdrop next to the letters, so a dark halo counts', () => {
    // White everywhere, but dark within two pixels of the letter: a halo.
    // Source: https://www.w3.org/WAI/WCAG22/Techniques/general/G18 (test step 2:
    // "the background pixels immediately next to the letter")
    const halo = (x, y) => (fromBar(x, y) <= 2 ? [5, 3, 15] : [255, 255, 255]);
    const result = letterContrast({ ...photos(halo, bar), textColor: [255, 255, 255] });
    expect(result.nearWorst).toBeGreaterThan(18);
  });

  it('does not read the backdrop under the letters, which nobody sees', () => {
    // Dark only where the letter itself is; white right beside it.
    const hidden = (x, y) => (fromBar(x, y) === 0 ? [5, 3, 15] : [255, 255, 255]);
    const result = letterContrast({ ...photos(hidden, bar), textColor: [255, 255, 255] });
    expect(result.typical).toBeCloseTo(1, 4);
  });

  it('takes a half-covered edge pixel for neither letter nor backdrop', () => {
    // A smoothed edge one pixel wide around the bar, on a backdrop that is
    // bright only under that edge.
    const smoothed = (x, y) => (fromBar(x, y) === 0 ? 1 : fromBar(x, y) === 1 ? 0.3 : 0);
    const brightEdge = (x, y) => (fromBar(x, y) === 1 ? [255, 255, 255] : [0, 0, 0]);
    const result = letterContrast({ ...photos(brightEdge, smoothed), textColor: [255, 255, 255] });
    expect(result.letters).toBe(48);
    expect(result.backdropMax).toBe(0); // the bright edge pixels were not read
    expect(result.typical).toBeCloseTo(21, 4);
  });

  it('reports the typical pixel and the near-worst one apart', () => {
    // Dark backdrop with a bright patch behind the right end of the bar.
    const patch = (x) => (x >= 17 ? [255, 255, 255] : [0, 0, 0]);
    const result = letterContrast({ ...photos(patch, bar), textColor: [255, 255, 255] });
    expect(result.typical).toBeCloseTo(21, 4);
    expect(result.nearWorst).toBeCloseTo(1, 4);
    expect(result.backdropMax).toBeCloseTo(1, 4);
  });

  it('returns null when the photos show no letters', () => {
    expect(letterContrast({ ...photos(() => [9, 9, 9], () => 0), textColor: [255, 255, 255] })).toBeNull();
  });
});

describe('contrast: did the picture hold still', () => {
  it('finds no difference between a photo and itself', () => {
    const { bare } = photos(() => [40, 50, 60], bar);
    expect(differingShare(bare, bare.slice())).toBe(0);
  });

  it('gives the share of pixels that changed, and ignores a rounding step', () => {
    const { bare } = photos(() => [40, 50, 60], bar);
    const moved = bare.slice();
    moved[0] += 2; // a rounding step in one channel of the first pixel: not a change
    moved[3] += 40; // the second pixel: a change
    expect(differingShare(bare, moved)).toBeCloseTo(1 / (WIDTH * HEIGHT), 9);
  });

  it('takes photos of different sizes for entirely different', () => {
    expect(differingShare(new Uint8Array(12), new Uint8Array(24))).toBe(1);
  });
});

describe('contrast: one row for several moments', () => {
  const moment = (typical, nearWorst, backdropMedian, backdropMax) => ({ typical, nearWorst, backdropMedian, backdropMax });

  it('keeps the worst near-worst, the middle typical and the brightest backdrop', () => {
    const row = worstOfMoments([moment(9, 5, 0.03, 0.2), moment(8, 2.5, 0.04, 0.9), moment(10, 6, 0.02, 0.4)], 4.5);
    expect(row).toEqual({ moments: 3, typical: 9, nearWorst: 2.5, backdropMedian: 0.03, backdropMax: 0.9, passes: false });
  });

  it('passes only when every moment reaches what is required', () => {
    expect(worstOfMoments([moment(9, 4.6, 0.03, 0.2), moment(8, 4.5, 0.04, 0.2)], 4.5).passes).toBe(true);
    expect(worstOfMoments([moment(9, 4.6, 0.03, 0.2), moment(8, 4.49, 0.04, 0.2)], 4.5).passes).toBe(false);
  });

  it('is missing when the text was not found at some moment', () => {
    expect(worstOfMoments([moment(9, 5, 0.03, 0.2), null], 4.5)).toBeNull();
  });
});
