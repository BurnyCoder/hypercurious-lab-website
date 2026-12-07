// src/core/quality.js — picks how much the scene draws on this device.
//
// Global context: the same page must run on a gaming desktop and on a phone.
// The WebGL scene's cost is dominated by fill rate (additive star sprites and
// bloom), so quality is a small set of tiers that scale the star count, the
// pixel ratio, bloom and the robot fleet. A frame-time monitor steps a tier
// down if the device turns out slower than it looked.
//
// Local explanation: everything here is pure (no DOM access) so it is unit
// tested; src/main.js gathers the device facts and passes them in.

/** Tier names from most to least demanding. */
export const TIER_ORDER = ['high', 'medium', 'low'];

/** What each tier draws. */
export const TIERS = {
  high: {
    stars: 90000, // galaxy particles
    backgroundStars: 5000, // distant static stars
    bloom: true, // post-processing glow
    pixelRatioCap: 1.5, // WebGL buffer scale
    robots: 14, // flying robots
    glyphs: 110, // drifting maths symbols
    collisionTracks: 26, // particle tracks per collision
  },
  medium: {
    stars: 48000,
    backgroundStars: 3500,
    bloom: false,
    pixelRatioCap: 1.25,
    robots: 9,
    glyphs: 70,
    collisionTracks: 18,
  },
  low: {
    stars: 20000,
    backgroundStars: 2000,
    bloom: false,
    pixelRatioCap: 1,
    robots: 6,
    glyphs: 40,
    collisionTracks: 12,
  },
};

/**
 * Choose the starting tier from what the browser reports about the device.
 * @param {object} device
 * @param {number} device.width - viewport width in CSS px
 * @param {boolean} device.coarsePointer - primary input is touch
 * @param {number} [device.cores] - navigator.hardwareConcurrency
 * @param {number} [device.memory] - navigator.deviceMemory in GB (Chromium only)
 * @returns {'high'|'medium'|'low'}
 */
export function detectTier({ width, coarsePointer, cores = 4, memory = 4 }) {
  // Phones: small touch screens. Bloom and big star counts are too heavy.
  if (coarsePointer && width < 820) return 'low';
  // Tablets and touch laptops, or desktops that report little CPU / memory.
  if (coarsePointer || cores < 8 || memory < 8) return 'medium';
  return 'high';
}

/**
 * The next tier down, or the same tier if already at the bottom.
 * @param {'high'|'medium'|'low'} tier
 */
export function lowerTier(tier) {
  const i = TIER_ORDER.indexOf(tier);
  return TIER_ORDER[Math.min(TIER_ORDER.length - 1, i + 1)];
}

/**
 * Watches frame times and reports when the device cannot keep up.
 *
 * Frames are grouped into windows of `windowMs` of animation. If the median
 * frame time of `strikes` consecutive windows exceeds `budgetMs`, `onSlow`
 * is called once and counting restarts.
 *
 * Why windows of time: a window of a fixed number of frames lasts longer the
 * slower the device is, so the devices that most need a lower tier would wait
 * longest for it (measured with software rendering: about 6 frames a second on
 * the high tier, where a 90-frame window lasted 15 seconds).
 * Why the median: a few long frames (a shader compiling, an image decoding)
 * raise an average but leave the median alone.
 * Why very long frames are skipped: a page in the background, or one the
 * browser throttles to a frame a second, is not a slow device.
 *
 * @param {object} options
 * @param {()=>void} options.onSlow - called when a downgrade is warranted
 * @param {number} [options.budgetMs=40] - median frame time that counts as too slow (25 fps).
 *   Deliberately above 33.3 ms: a screen or power-saving mode that limits
 *   animation to 30 frames per second is not an overloaded device.
 * @param {number} [options.windowMs=1500] - animation time per window
 * @param {number} [options.minFrames=3] - a window needs at least this many frames
 * @param {number} [options.strikes=2] - consecutive slow windows required
 * @param {number} [options.ignoreAboveMs=900] - frames longer than this are skipped
 */
export function createFrameMonitor({ onSlow, budgetMs = 40, windowMs = 1500, minFrames = 3, strikes = 2, ignoreAboveMs = 900 }) {
  const samples = []; // frame times of the current window, in ms
  let total = 0; // their sum
  let slowWindows = 0; // consecutive slow windows so far

  return {
    /** Record one frame's duration in milliseconds. */
    sample(frameMs) {
      if (frameMs > ignoreAboveMs) return; // not representative of rendering cost
      samples.push(frameMs);
      total += frameMs;
      if (total < windowMs || samples.length < minFrames) return;
      // Window complete: judge its median, then start a new window.
      samples.sort((a, b) => a - b);
      const median = samples[Math.floor(samples.length / 2)];
      samples.length = 0;
      total = 0;
      slowWindows = median > budgetMs ? slowWindows + 1 : 0;
      if (slowWindows >= strikes) {
        slowWindows = 0;
        onSlow();
      }
    },
  };
}
