// src/core/color.js — OKLCH colour conversion shared by CSS-free code paths.
//
// Global context: every platform has one hue (degrees). CSS derives its accent
// colours from that hue with `oklch()` (see src/styles/tokens.css). The 2D
// backdrops and the WebGL scene must use the SAME colours, but canvas support
// for oklch() strings is recent and three.js wants linear RGB numbers, so the
// conversion is done here once, in plain math.
//
// Local explanation: OKLCH is the polar form of OKLab. The matrices below are
// Björn Ottosson's reference OKLab -> linear sRGB conversion.
// Source: https://bottosson.github.io/posts/oklab/#converting-from-linear-srgb-to-oklab

/** Clamp x to the range [0, 1]. */
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * OKLCH -> linear-light sRGB (the working colour space of three.js).
 * @param {number} l - lightness, 0..1
 * @param {number} c - chroma, roughly 0..0.4
 * @param {number} hDeg - hue in degrees
 * @returns {[number, number, number]} linear r, g, b, each clamped to 0..1
 */
export function oklchToLinearRgb(l, c, hDeg) {
  // Polar (chroma, hue) -> rectangular (a, b) coordinates of OKLab.
  const h = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);

  // OKLab -> non-linear cone responses (l', m', s').
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  // Undo the cube-root non-linearity.
  const L = l_ ** 3;
  const M = m_ ** 3;
  const S = s_ ** 3;

  // Cone responses -> linear sRGB. Out-of-gamut values are clamped.
  return [
    clamp01(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
    clamp01(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
    clamp01(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
  ];
}

/**
 * Linear-light channel -> gamma-encoded sRGB channel (the sRGB transfer function).
 * Source: https://www.w3.org/TR/css-color-4/#color-conversion-code
 */
function encodeSrgb(x) {
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
}

/**
 * OKLCH -> gamma-encoded sRGB, each channel 0..1 (what CSS `rgb()` and 2D canvas expect).
 * @returns {[number, number, number]}
 */
export function oklchToSrgb(l, c, hDeg) {
  return oklchToLinearRgb(l, c, hDeg).map(encodeSrgb);
}

/**
 * OKLCH -> a CSS colour string understood by every browser and by 2D canvas.
 * @param {number} [alpha=1] - opacity, 0..1
 * @returns {string} e.g. "rgb(94 242 255 / 0.5)"
 */
export function oklchCss(l, c, hDeg, alpha = 1) {
  const [r, g, b] = oklchToSrgb(l, c, hDeg).map((x) => Math.round(x * 255));
  return `rgb(${r} ${g} ${b} / ${alpha})`;
}

/**
 * The accent colours of one platform. The (lightness, chroma) pairs are the
 * same ones src/styles/tokens.css uses, so canvas, WebGL and CSS agree.
 * tests/color.test.js checks this file against the stylesheet.
 */
export const ACCENT_LEVELS = {
  accent: [0.86, 0.13], // light: lines, labels
  strong: [0.78, 0.19], // saturated: glows, highlights
  dim: [0.56, 0.13], // muted: secondary lines
  deep: [0.27, 0.08], // dark: fills
};

/**
 * Colour helpers for one hue.
 * @param {number} hue - degrees
 * @returns {{hue:number, css:(level:string, alpha?:number)=>string, linear:(level:string)=>number[]}}
 */
export function paletteFor(hue) {
  return {
    hue,
    // CSS string for 2D canvas, e.g. palette.css('strong', 0.4)
    css: (level, alpha = 1) => oklchCss(...ACCENT_LEVELS[level], hue, alpha),
    // Linear RGB triple for three.js, e.g. color.setRGB(...palette.linear('accent'))
    linear: (level) => oklchToLinearRgb(...ACCENT_LEVELS[level], hue),
  };
}
