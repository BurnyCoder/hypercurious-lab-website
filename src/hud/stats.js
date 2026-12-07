// src/hud/stats.js — an optional speed readout for checking a device.
//
// Global context: how fast the site runs depends on the visitor's device, and
// a phone cannot be measured from a development machine. Opening the site with
// ?stats in the address (for example .../hypercurious-lab-website/?stats) shows
// a small panel with the quality tier in use and how long frames take, so the
// numbers can be read on the device itself. Nothing here is loaded without
// that parameter (src/main.js imports this file on demand).
//
// Local explanation: frame durations come from the single animation loop
// (src/core/loop.js). They are collected for two seconds, summarised, shown,
// and the collection starts again.
import '../styles/stats.css';

/**
 * Summary of a set of frame durations.
 * @param {number[]} samples - frame durations in ms
 * @returns {{frames:number, medianMs:number, p95Ms:number, fps:number}|null} null without samples.
 *   medianMs is the typical frame; p95Ms is a slow one (95 of 100 frames are faster);
 *   fps is the frame rate the typical frame corresponds to.
 */
export function summariseFrames(samples) {
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
  const medianMs = at(0.5);
  return { frames: sorted.length, medianMs, p95Ms: at(0.95), fps: 1000 / medianMs };
}

/**
 * Name of the graphics hardware behind a WebGL context.
 * @param {WebGLRenderingContext|WebGL2RenderingContext|null|undefined} gl
 */
export function graphicsName(gl) {
  if (!gl) return 'no WebGL';
  // Firefox gives the name through RENDERER and warns when the extension is used.
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info
  const info = navigator.userAgent.includes('Firefox') ? null : gl.getExtension('WEBGL_debug_renderer_info');
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
}

/**
 * Add the readout to the page and keep it up to date.
 * @param {object} options
 * @param {{onFrame:(listener:(frameMs:number)=>void)=>void}} options.loop - the animation loop
 * @param {()=>string} options.getTier - the quality tier in use right now
 * @param {string} options.hardware - name of the graphics hardware
 * @param {number} [options.windowMs=2000] - how long frames are collected before each update
 * @param {number} [options.ignoreAboveMs=900] - longer frames mean the tab was in the background
 */
export function createStats({ loop, getTier, hardware, windowMs = 2000, ignoreAboveMs = 900 }) {
  const panel = document.createElement('div');
  panel.className = 'stats';
  panel.textContent = 'measuring…';
  document.body.append(panel);

  let samples = []; // frame durations of the current window
  let total = 0; // their sum, i.e. how long the window has lasted

  loop.onFrame((frameMs) => {
    if (frameMs > ignoreAboveMs) return;
    samples.push(frameMs);
    total += frameMs;
    if (total < windowMs) return;
    const { medianMs, p95Ms, fps } = summariseFrames(samples);
    samples = [];
    total = 0;
    panel.textContent = [
      `tier ${getTier()} · ${Math.round(fps)} frames per second`,
      `typical frame ${medianMs.toFixed(1)} ms · 95 in 100 under ${p95Ms.toFixed(1)} ms`,
      `${window.innerWidth}×${window.innerHeight} at ×${window.devicePixelRatio} · ${hardware}`,
    ].join('\n');
  });
}
