// scripts/browser-helpers.mjs — small helpers shared by the Playwright scripts
// (check-browsers.mjs, measure-slow-devices.mjs and measure-in-turn.mjs).
//
// Global context: these scripts open the running site in a browser and read
// how long its animation frames take. The reading is the same everywhere: the
// intervals between requestAnimationFrame callbacks, i.e. how often the
// browser really presents a frame, not how long the site's own code runs.
import { BASE } from '../vite.config.js';

/** Address of the Vite dev server (the default target of the scripts). */
export const DEV_SITE = `http://localhost:5173${BASE}`;

/**
 * Open the site and wait until its scripts have started.
 * @param {import('playwright').Page} page
 * @param {string} url - full address, query included
 */
export async function openSite(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lab, null, { timeout: 30000 });
  await page.waitForTimeout(4000); // fonts, the 3D code and the first frames
}

/**
 * Frame intervals over `ms` milliseconds, summarised.
 * @param {import('playwright').Page} page
 * @param {number} ms - how long to watch
 * @param {{scroll?:boolean}} [options] - scroll: scroll down steadily while watching
 * @returns {Promise<{frames:number, medianMs:number, p95Ms:number, maxMs:number}>}
 */
export function frameTimes(page, ms, { scroll = false } = {}) {
  return page.evaluate(
    async ({ duration, scrolling }) => {
      const start = window.scrollY;
      const t0 = performance.now();
      // A steady scroll of 1.5 px per millisecond: a brisk flick of the wheel.
      const timer = scrolling ? setInterval(() => window.scrollTo(0, start + (performance.now() - t0) * 1.5), 8) : 0;
      const times = await new Promise((resolve) => {
        const out = [];
        let last = performance.now();
        const end = last + duration;
        const frame = (now) => {
          out.push(now - last);
          last = now;
          if (now < end) requestAnimationFrame(frame);
          else resolve(out);
        };
        requestAnimationFrame(frame);
      });
      clearInterval(timer);
      times.shift(); // the first interval includes the wait for the first frame
      times.sort((a, b) => a - b);
      const at = (q) => +times[Math.min(times.length - 1, Math.floor(times.length * q))].toFixed(1);
      return { frames: times.length, medianMs: at(0.5), p95Ms: at(0.95), maxMs: at(1) };
    },
    { duration: ms, scrolling: scroll },
  );
}

/**
 * The three standard readings: at rest on the hero, at rest on a platform, and while scrolling.
 * @param {import('playwright').Page} page
 */
export async function standardFrameTimes(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1500);
  const hero = await frameTimes(page, 4000);
  await page.evaluate(() => document.querySelectorAll('.platform')[2].scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(2500);
  const platform = await frameTimes(page, 4000);
  const scrolling = await frameTimes(page, 4000, { scroll: true });
  return { hero, platform, scrolling };
}

/**
 * Fling the page and watch every platform near the viewport, frame by frame.
 * A platform must fly as one piece: its hull (.platform__rig) and its deck may
 * only move with the platform, never on their own. It leans in flight, is
 * level again afterwards, and its deck stays on the screen.
 * The fling is 4 px per millisecond for 1.2 s, which is faster than the full
 * lean needs, and it bypasses the page's smooth scrolling so the speed is exact.
 * @param {import('playwright').Page} page
 * @returns {Promise<{samples:number, onePiece:boolean, maxLeanDeg:number, levelAfterwards:boolean, wholePixelsWhenLevel:boolean, deckRoomPx:number}>}
 *   deckRoomPx: the least room left between a deck and the nearer edge of the screen (negative: a deck went past it)
 */
export async function flyPlatforms(page) {
  await page.evaluate(() => document.querySelectorAll('.platform')[2].scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(2500);
  return page.evaluate(async () => {
    const platforms = [...document.querySelectorAll('.platform')];
    const start = window.scrollY;
    const t0 = performance.now();
    const seen = [];
    await new Promise((resolve) => {
      const frame = (now) => {
        const elapsed = now - t0;
        if (elapsed < 1200) window.scrollTo({ top: start + elapsed * 4, behavior: 'instant' });
        for (const platform of platforms) {
          if (!platform.classList.contains('is-near')) continue; // only these are animated
          const style = getComputedStyle(platform);
          // The pose as the browser applies it. Source: https://developer.mozilla.org/en-US/docs/Web/API/DOMMatrixReadOnly
          const matrix = new DOMMatrixReadOnly(style.transform);
          const deck = platform.querySelector('.platform__deck');
          const box = deck.getBoundingClientRect();
          seen.push({
            elapsed,
            lean: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI,
            whole: Number.isInteger(matrix.e) && Number.isInteger(matrix.f),
            partsStill: getComputedStyle(platform.querySelector('.platform__rig')).transform === 'none' && getComputedStyle(deck).transform === 'none',
            // The fly-in comes from the side on purpose; a platform counts once it has landed.
            landed: style.translate === 'none',
            room: Math.min(box.left, document.documentElement.clientWidth - box.right),
          });
        }
        if (elapsed < 4000) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
    const end = Math.max(...seen.map((s) => s.elapsed));
    return {
      samples: seen.length,
      onePiece: seen.every((s) => s.partsStill),
      maxLeanDeg: +Math.max(...seen.map((s) => Math.abs(s.lean))).toFixed(2),
      levelAfterwards: seen.filter((s) => s.elapsed === end).every((s) => s.lean === 0),
      wholePixelsWhenLevel: seen.filter((s) => s.lean === 0).every((s) => s.whole),
      deckRoomPx: +Math.min(...seen.filter((s) => s.landed).map((s) => s.room)).toFixed(1),
    };
  });
}

/** Name of the graphics hardware the page's WebGL scene runs on, or null without WebGL. */
export function graphicsHardware(page) {
  return page.evaluate(() => {
    const gl = window.__lab.scene?.renderer.getContext();
    if (!gl) return null;
    // Firefox reports the hardware through RENDERER and warns about the old extension.
    const ext = navigator.userAgent.includes('Firefox') ? null : gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
}
