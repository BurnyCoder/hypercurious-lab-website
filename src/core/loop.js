// src/core/loop.js — the one animation loop of the site.
//
// Global context: the WebGL scene, the robots, the platform motion, the 2D
// backdrops and the HUD all animate. Giving each its own requestAnimationFrame
// would make pausing, reduced-motion and frame-time measurement impossible to
// reason about, so every animated module registers a task here instead.
//
// Local explanation: each task is called once per frame as
//   task(dt, time, realDt)
//     dt     - seconds of ANIMATION time since the last frame (0 while paused)
//     time   - total animation time in seconds (frozen while paused)
//     realDt - real seconds since the last frame (for scroll easing, which
//              must keep working while decorative motion is paused)
// requestAnimationFrame already stops in background tabs; the animation step
// is capped so the first frame after returning does not make everything jump.
// The real time is not capped. Scroll easing shrinks the distance to the real
// scroll position by a fixed share per second, so with the whole frame time it
// arrives equally fast at any frame rate, and after a long gap it simply is
// where the page is. Capped, it ran slow on any device that draws fewer than
// ten frames a second: the camera trailed the page and the platforms stayed
// leaning for seconds after the visitor had stopped scrolling.
// Source: https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame

/** Longest step a single frame may advance the animation, in seconds. */
const MAX_DT = 0.1;

/**
 * @param {object} [env] - injectable timing functions (replaced in tests)
 * @param {(cb:(ts:number)=>void)=>number} [env.raf]
 * @param {(id:number)=>void} [env.caf]
 */
export function createLoop({ raf = (cb) => requestAnimationFrame(cb), caf = (id) => cancelAnimationFrame(id) } = {}) {
  const tasks = new Set(); // registered per-frame callbacks
  const frameListeners = new Set(); // observers of raw frame duration (ms)
  let handle = 0; // id of the pending animation frame, 0 when stopped
  let last = -1; // timestamp of the previous frame, -1 before the first
  let time = 0; // accumulated animation time in seconds
  let paused = false; // decorative motion paused by the visitor

  function frame(timestamp) {
    handle = raf(frame); // schedule the next frame first, so a throwing task cannot stop the loop
    const realMs = last < 0 ? 16.7 : timestamp - last; // assume one 60 Hz frame for the very first
    last = timestamp;
    const realDt = realMs / 1000; // the whole frame, however long it took
    const dt = paused ? 0 : Math.min(realDt, MAX_DT);
    time += dt;
    for (const listener of frameListeners) listener(realMs);
    for (const task of tasks) task(dt, time, realDt);
  }

  return {
    /** Register a per-frame task. Returns a function that unregisters it. */
    add(task) {
      tasks.add(task);
      return () => tasks.delete(task);
    },
    /** Observe raw frame durations in ms (used by the quality monitor). */
    onFrame(listener) {
      frameListeners.add(listener);
      return () => frameListeners.delete(listener);
    },
    start() {
      if (!handle) {
        last = -1;
        handle = raf(frame);
      }
    },
    stop() {
      if (handle) caf(handle);
      handle = 0;
    },
    /** Pause or resume decorative motion; scroll-driven updates continue. */
    setPaused(value) {
      paused = Boolean(value);
    },
    get paused() {
      return paused;
    },
    get time() {
      return time;
    },
  };
}
