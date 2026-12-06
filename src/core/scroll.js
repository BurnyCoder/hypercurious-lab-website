// src/core/scroll.js — turns the page's scroll position into "flight progress".
//
// Global context: scrolling flies the camera along the collider. Rather than a
// raw 0..1 scroll fraction (which would drift whenever text reflows), progress
// is anchored to the platforms themselves:
//
//   f = 0      the hero is centred in the viewport (top of the page)
//   f = k      platform k (1..N) is centred in the viewport
//   f = N + 1  the bottom of the page
//
// and linear in between. So "platform 7 is in front of you" always means
// f = 7 and the camera is always at station 7 of the ring, at any screen size.
//
// Local explanation: the pure functions at the top are unit-tested; the
// tracker at the bottom is the thin DOM wrapper around them. Native scrolling
// is never intercepted: the scroll position is only read, and the animation
// loop eases a smoothed value toward it.

/**
 * Frame-rate independent exponential smoothing: move `current` toward `target`
 * so that the remaining distance shrinks by the same fraction per second
 * regardless of frame rate.
 * Source: https://www.rorydriscoll.com/2016/03/07/frame-rate-independent-damping-using-lerp/
 * @param {number} current
 * @param {number} target
 * @param {number} lambda - speed; higher is snappier (1/seconds)
 * @param {number} dt - seconds since the last frame
 */
export function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Flight progress for a scroll position.
 * @param {number} scrollY - document scroll offset in px
 * @param {number} viewportHeight - px
 * @param {number[]} centers - ascending document Y of each anchor's centre:
 *   [hero, platform 1, ..., platform N, end of page]
 * @returns {number} progress in [0, centers.length - 1]
 */
export function progressFromAnchors(scrollY, viewportHeight, centers) {
  const y = scrollY + viewportHeight / 2; // document Y at the middle of the viewport
  const last = centers.length - 1;
  if (y <= centers[0]) return 0;
  if (y >= centers[last]) return last;
  // Find the segment [centers[k], centers[k + 1]) containing y.
  let k = 0;
  while (k < last - 1 && y >= centers[k + 1]) k += 1;
  const span = centers[k + 1] - centers[k];
  // A zero-length segment (two anchors at the same height) contributes no progress.
  return span > 0 ? k + (y - centers[k]) / span : k;
}

/**
 * Which anchor is "in focus" for a progress value: the nearest one.
 * 0 = hero, 1..N = platforms; the end-of-page anchor maps to the last platform.
 * @param {number} progress
 * @param {number} platformCount - N
 */
export function focusIndex(progress, platformCount) {
  return Math.min(platformCount, Math.max(0, Math.round(progress)));
}

/**
 * DOM wrapper: measures anchors, reads the scroll position, eases progress.
 * @param {object} options
 * @param {HTMLElement} options.hero - the hero section
 * @param {HTMLElement[]} options.platforms - the platform articles, in order
 * @param {(index:number, previous:number)=>void} [options.onFocus] - called when the focused anchor changes
 * @param {number} [options.lambda=5] - smoothing speed
 */
export function createScrollTracker({ hero, platforms, onFocus = () => {}, lambda = 5 }) {
  let centers = [0, 1]; // replaced by measure()
  let target = 0; // progress for the real scroll position
  let current = 0; // smoothed progress the scene follows
  let focus = 0; // currently focused anchor
  let lastWidth = -1; // viewport width at the last measurement

  /** Document Y of an element's vertical centre. */
  const centerOf = (el) => {
    const rect = el.getBoundingClientRect();
    return rect.top + window.scrollY + rect.height / 2;
  };

  /** Re-read anchor positions. Called on load, on width changes and when content reflows. */
  function measure() {
    const pageEnd = document.documentElement.scrollHeight - window.innerHeight / 2;
    centers = [centerOf(hero), ...platforms.map(centerOf), pageEnd];
    // The hero anchor is the top of the page: progress must be exactly 0 at scrollY = 0.
    centers[0] = Math.min(centers[0], window.innerHeight / 2);
    lastWidth = window.innerWidth;
  }

  // Width changes reflow text and move every anchor. Height-only changes (the
  // mobile URL bar sliding in and out) are ignored: they would make the camera
  // twitch while the visitor is simply scrolling.
  window.addEventListener('resize', () => {
    if (window.innerWidth !== lastWidth) measure();
  });
  // Late layout shifts (web fonts arriving, images) change the page height.
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver
  new ResizeObserver(measure).observe(document.body);
  measure();

  return {
    measure,
    /**
     * Advance one frame.
     * @param {number} dt - real seconds since the last frame
     * @param {boolean} [snap=false] - jump instead of easing (reduced motion)
     */
    update(dt, snap = false) {
      target = progressFromAnchors(window.scrollY, window.innerHeight, centers);
      current = snap ? target : damp(current, target, lambda, dt);
      // Close enough: settle exactly so the scene can stop redrawing when idle.
      if (Math.abs(target - current) < 1e-4) current = target;
      const next = focusIndex(target, platforms.length);
      if (next !== focus) {
        const previous = focus;
        focus = next;
        onFocus(focus, previous);
      }
    },
    /** Smoothed progress, 0..N+1. */
    get progress() {
      return current;
    },
    /** Unsmoothed progress for the real scroll position. */
    get target() {
      return target;
    },
    /** Focused anchor: 0 = hero, 1..N = platform. */
    get focus() {
      return focus;
    },
    /** Distance still to travel, in anchors: its sign and size say which way and how fast the visitor is flying. */
    get lag() {
      return target - current;
    },
  };
}
