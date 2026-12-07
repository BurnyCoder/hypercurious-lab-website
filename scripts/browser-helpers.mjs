// scripts/browser-helpers.mjs — small helpers shared by the Playwright scripts
// (check-browsers.mjs and measure-slow-devices.mjs).
//
// Global context: both scripts open the running site in a browser and read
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
