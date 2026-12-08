// tests/core.test.js — the pure logic behind colour, scroll progress, quality tiers and the loop.
//
// Global context: these modules decide what colour a platform is, where the
// camera is for a scroll position, how much a device draws, and how time
// advances. They are pure (no DOM), so their behaviour is pinned down here.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { oklchToSrgb, oklchToLinearRgb, oklchCss, paletteFor, ACCENT_LEVELS } from '../src/core/color.js';
import { damp, progressFromAnchors, focusIndex } from '../src/core/scroll.js';
import { detectTier, lowerTier, createFrameMonitor, TIERS, TIER_ORDER } from '../src/core/quality.js';
import { createLoop } from '../src/core/loop.js';

describe('color: OKLCH conversion', () => {
  // Reference values: the OKLCH coordinates of the sRGB primaries, from the
  // CSS Color 4 sample code (https://www.w3.org/TR/css-color-4/#color-conversion-code).
  it('maps white, black and the sRGB primaries correctly', () => {
    const close = (actual, expected) => actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 2));
    close(oklchToSrgb(1, 0, 0), [1, 1, 1]);
    close(oklchToSrgb(0, 0, 0), [0, 0, 0]);
    close(oklchToSrgb(0.62796, 0.25768, 29.234), [1, 0, 0]); // red
    close(oklchToSrgb(0.86644, 0.29483, 142.495), [0, 1, 0]); // green
    close(oklchToSrgb(0.45201, 0.31321, 264.052), [0, 0, 1]); // blue
  });

  it('returns linear values darker than their gamma-encoded counterparts', () => {
    const linear = oklchToLinearRgb(0.7, 0.1, 200);
    const encoded = oklchToSrgb(0.7, 0.1, 200);
    linear.forEach((v, i) => expect(v).toBeLessThan(encoded[i]));
  });

  it('formats CSS colours and clamps out-of-gamut input', () => {
    expect(oklchCss(1, 0, 0)).toBe('rgb(255 255 255 / 1)');
    expect(oklchCss(0, 0, 0, 0.5)).toBe('rgb(0 0 0 / 0.5)');
    // A wildly out-of-gamut colour still yields channels within 0..255.
    for (const channel of oklchCss(0.9, 0.4, 150).match(/\d+(?= )/g).map(Number)) {
      expect(channel).toBeGreaterThanOrEqual(0);
      expect(channel).toBeLessThanOrEqual(255);
    }
  });

  it('uses the same lightness/chroma pairs as the stylesheet', () => {
    // src/styles/tokens.css derives --accent etc. with oklch(L C var(--hue)).
    const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
    const cssName = { accent: '--accent', strong: '--accent-strong', dim: '--accent-dim', deep: '--accent-deep' };
    for (const [level, [l, c]] of Object.entries(ACCENT_LEVELS)) {
      expect(css).toContain(`${cssName[level]}: oklch(${l} ${c} var(--hue))`);
    }
    expect(paletteFor(190).css('accent')).toMatch(/^rgb\(\d+ \d+ \d+ \/ 1\)$/);
    expect(paletteFor(190).linear('strong')).toHaveLength(3);
  });
});

describe('scroll: flight progress', () => {
  // Hero centred at 400; platforms centred at 1500, 2500, 3500; page end at 4200.
  const centers = [400, 1500, 2500, 3500, 4200];
  const vh = 800;

  it('is 0 at the top and N+1 at the bottom', () => {
    expect(progressFromAnchors(0, vh, centers)).toBe(0);
    expect(progressFromAnchors(99999, vh, centers)).toBe(4);
  });

  it('equals k exactly when platform k is centred in the viewport', () => {
    expect(progressFromAnchors(1500 - vh / 2, vh, centers)).toBe(1);
    expect(progressFromAnchors(2500 - vh / 2, vh, centers)).toBe(2);
    expect(progressFromAnchors(3500 - vh / 2, vh, centers)).toBe(3);
  });

  it('is linear between anchors and never decreases', () => {
    expect(progressFromAnchors(2000 - vh / 2, vh, centers)).toBeCloseTo(1.5, 10);
    let previous = -1;
    for (let y = 0; y <= 4200; y += 37) {
      const p = progressFromAnchors(y, vh, centers);
      expect(p).toBeGreaterThanOrEqual(previous);
      previous = p;
    }
  });

  it('survives two anchors at the same height', () => {
    expect(Number.isFinite(progressFromAnchors(1100, vh, [400, 1500, 1500, 3000]))).toBe(true);
  });

  it('focuses the nearest anchor, clamped to the platforms', () => {
    expect(focusIndex(0.4, 20)).toBe(0);
    expect(focusIndex(0.6, 20)).toBe(1);
    expect(focusIndex(7.49, 20)).toBe(7);
    expect(focusIndex(20.9, 20)).toBe(20); // the end-of-page anchor maps to the last platform
  });

  it('damps toward the target independently of frame rate', () => {
    // One 100 ms step should land where ten 10 ms steps land.
    const once = damp(0, 1, 5, 0.1);
    let stepped = 0;
    for (let i = 0; i < 10; i += 1) stepped = damp(stepped, 1, 5, 0.01);
    expect(stepped).toBeCloseTo(once, 10);
    expect(damp(0, 1, 5, 0)).toBe(0); // no time, no movement
    expect(once).toBeGreaterThan(0);
    expect(once).toBeLessThan(1);
  });
});

describe('quality tiers', () => {
  it('puts phones on low, modest machines on medium, strong desktops on high', () => {
    expect(detectTier({ width: 390, coarsePointer: true, cores: 8, memory: 8 })).toBe('low');
    expect(detectTier({ width: 1024, coarsePointer: true, cores: 8, memory: 8 })).toBe('medium');
    expect(detectTier({ width: 1440, coarsePointer: false, cores: 4, memory: 8 })).toBe('medium');
    expect(detectTier({ width: 1440, coarsePointer: false, cores: 16, memory: 16 })).toBe('high');
    // Unknown hardware (browser hides it) is treated as modest.
    expect(detectTier({ width: 1440, coarsePointer: false })).toBe('medium');
  });

  it('steps down one tier at a time and stops at the bottom', () => {
    expect(lowerTier('high')).toBe('medium');
    expect(lowerTier('medium')).toBe('low');
    expect(lowerTier('low')).toBe('low');
  });

  it('makes every tier cheaper than the one above it', () => {
    for (let i = 1; i < TIER_ORDER.length; i += 1) {
      const above = TIERS[TIER_ORDER[i - 1]];
      const below = TIERS[TIER_ORDER[i]];
      expect(below.stars).toBeLessThan(above.stars);
      expect(below.robots).toBeLessThan(above.robots);
      expect(below.pixelRatioCap).toBeLessThanOrEqual(above.pixelRatioCap);
    }
    expect(TIERS.low.bloom).toBe(false); // never bloom on phones
  });

  it('reports slowness only after consecutive slow windows', () => {
    const onSlow = vi.fn();
    // Windows of 400 ms: ten 40 ms frames, or twenty-five 16 ms frames.
    const monitor = createFrameMonitor({ onSlow, budgetMs: 30, windowMs: 400, strikes: 2 });
    for (let i = 0; i < 10; i += 1) monitor.sample(40); // one slow window
    expect(onSlow).not.toHaveBeenCalled();
    for (let i = 0; i < 25; i += 1) monitor.sample(16); // a fast window resets the count
    for (let i = 0; i < 10; i += 1) monitor.sample(40);
    expect(onSlow).not.toHaveBeenCalled();
    for (let i = 0; i < 10; i += 1) monitor.sample(40); // second consecutive slow window
    expect(onSlow).toHaveBeenCalledTimes(1);
  });

  it('reacts within a few seconds however slow the device is', () => {
    // Windows are measured in time, not in frames, so a device that manages
    // only six frames a second is noticed as quickly as one that manages twenty.
    for (const frameMs of [50, 166, 300, 800]) {
      const onSlow = vi.fn();
      const monitor = createFrameMonitor({ onSlow }); // defaults
      let elapsed = 0;
      while (!onSlow.mock.calls.length && elapsed < 60000) {
        monitor.sample(frameMs);
        elapsed += frameMs;
      }
      expect(elapsed, `${frameMs} ms frames`).toBeLessThanOrEqual(5000);
    }
  });

  it('is not fooled by occasional hitches between smooth frames', () => {
    // The median of a window ignores a few long frames (a shader compiling,
    // an image decoding), which an average would not.
    const onSlow = vi.fn();
    const monitor = createFrameMonitor({ onSlow });
    for (let i = 0; i < 4000; i += 1) monitor.sample(i % 20 === 0 ? 600 : 16.7);
    expect(onSlow).not.toHaveBeenCalled();
  });

  it('does not treat a steady 30 frames per second as slow', () => {
    const onSlow = vi.fn();
    const monitor = createFrameMonitor({ onSlow }); // default budget
    for (let i = 0; i < 2000; i += 1) monitor.sample(1000 / 30);
    expect(onSlow).not.toHaveBeenCalled();
    for (let i = 0; i < 2000; i += 1) monitor.sample(1000 / 20); // 20 fps is slow
    expect(onSlow).toHaveBeenCalled();
  });

  it('ignores frames so long they cannot be rendering cost', () => {
    const onSlow = vi.fn();
    const monitor = createFrameMonitor({ onSlow, windowMs: 100, strikes: 1 });
    for (let i = 0; i < 50; i += 1) monitor.sample(5000); // tab was in the background
    for (let i = 0; i < 50; i += 1) monitor.sample(1000); // a browser throttling a hidden page to one frame a second
    expect(onSlow).not.toHaveBeenCalled();
  });
});

describe('animation loop', () => {
  /** A fake requestAnimationFrame that the test steps by hand. */
  function fakeRaf() {
    let callback = null;
    return {
      raf: (cb) => {
        callback = cb;
        return 1;
      },
      caf: () => {
        callback = null;
      },
      step: (timestamp) => callback && callback(timestamp),
    };
  }

  it('passes animation dt, total time and real dt to tasks', () => {
    const env = fakeRaf();
    const loop = createLoop(env);
    const calls = [];
    loop.add((dt, time, realDt) => calls.push([dt, time, realDt]));
    loop.start();
    env.step(1000);
    env.step(1020);
    expect(calls[1][0]).toBeCloseTo(0.02, 10);
    expect(calls[1][2]).toBeCloseTo(0.02, 10);
    expect(loop.time).toBeCloseTo(calls[0][0] + 0.02, 10);
  });

  it('freezes animation time while paused but keeps reporting real time', () => {
    const env = fakeRaf();
    const loop = createLoop(env);
    const calls = [];
    loop.add((dt, time, realDt) => calls.push([dt, time, realDt]));
    loop.start();
    env.step(0);
    loop.setPaused(true);
    const before = loop.time;
    env.step(50);
    expect(calls.at(-1)[0]).toBe(0);
    expect(calls.at(-1)[2]).toBeCloseTo(0.05, 10);
    expect(loop.time).toBe(before);
  });

  it('caps the animation step but not the real time, so scroll easing keeps pace when frames are slow', () => {
    // Measured in WebKit at phone size without graphics acceleration: frames took
    // 500 to 690 ms. With the real time capped like the animation step, the eased
    // scroll closed the same share of its distance per frame however long the frame
    // took, so the camera and the platforms' lean ran at about a sixth of real speed.
    const env = fakeRaf();
    const loop = createLoop(env);
    const calls = [];
    let lag = 1; // distance the eased scroll still has to travel, eased as in createScrollTracker
    loop.add((dt, time, realDt) => {
      calls.push([dt, realDt]);
      lag = damp(lag, 0, 5, realDt);
    });
    loop.start();
    env.step(0);
    env.step(600);
    expect(calls.at(-1)[0]).toBeLessThanOrEqual(0.1); // decorative motion does not jump
    expect(calls.at(-1)[1]).toBeCloseTo(0.6, 10); // the scroll easing gets the whole frame
    env.step(1200);
    expect(lag).toBeLessThan(0.01); // exp(-5 * 1.2) = 0.0025: arrived after 1.2 s, as at any frame rate
  });

  it('clamps the jump after a long gap and lets tasks unregister', () => {
    const env = fakeRaf();
    const loop = createLoop(env);
    const task = vi.fn();
    const remove = loop.add(task);
    loop.start();
    env.step(0);
    env.step(60_000); // a minute in a background tab
    expect(task.mock.calls.at(-1)[0]).toBeLessThanOrEqual(0.1);
    remove();
    env.step(60_016);
    expect(task).toHaveBeenCalledTimes(2);
  });
});
