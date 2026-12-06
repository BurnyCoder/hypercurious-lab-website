// src/sketches/kit.js — drawing helpers shared by the 20 backdrop sketches.
//
// Global context: every platform has an animated backdrop: a small 2D canvas
// sketch of the project's architecture or idea (src/sketches/<id>.js). The
// sketches are schematic only: no data, no numbers, no results. Each one is a
// pure function draw(ctx, t, w, h, palette): given the time it draws one
// frame from scratch. Because nothing is remembered between frames, a sketch
// can be paused, resumed, resized or unit-tested without any setup.
//
// Local explanation: this file holds the timing maths (loops and eased
// phases), a deterministic "random" number, and small wrappers around the
// Canvas 2D API so the sketches read as descriptions of what is drawn.
// Canvas 2D reference: https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D
import { paletteFor } from '../core/color.js';

export const TAU = Math.PI * 2;

// --- Timing ---------------------------------------------------------------------

/** Limit x to [low, high]. */
export const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
/** Linear blend from a to b. */
export const lerp = (a, b, u) => a + (b - a) * u;
/** Smoothstep: eases in and out, 0..1. */
export const ease = (u) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
/** Position inside a repeating cycle: 0 at the start of each `period` seconds, rising to 1. */
export const cycle = (t, period) => (((t % period) + period) % period) / period;
/** How far `u` has travelled through the window [from, to], clamped to 0..1. */
export const span = (u, from, to) => clamp((u - from) / (to - from));
/** A bump that rises from 0 to 1 and falls back to 0 as u crosses [from, to]. */
export const bump = (u, from, to) => Math.sin(span(u, from, to) * Math.PI);
/**
 * Deterministic pseudo-random number in 0..1 for an integer-ish seed. The same
 * seed always gives the same value, so scattered points do not jump about.
 * (The classic one-line sine hash from shader programming.)
 */
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// --- Colour ---------------------------------------------------------------------

/** Near-white "ink" for neutral lines and labels. */
export const ink = (alpha = 1) => `rgb(236 244 255 / ${alpha})`;

/**
 * The colours a sketch may use: the platform's own hue and a contrasting one.
 * @param {number} hue - the platform's hue in degrees
 * @returns {{hue:number, css:(level:string, alpha?:number)=>string, alt:{css:(level:string, alpha?:number)=>string}}}
 */
export function sketchPalette(hue) {
  return { ...paletteFor(hue), alt: paletteFor((hue + 150) % 360) };
}

// --- Drawing --------------------------------------------------------------------

/** Turn on a soft glow for whatever is drawn next (canvas shadow used as light). */
export function glow(ctx, color, blur = 10) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}
/** Turn the glow off again. */
export function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

/** A straight line. */
export function line(ctx, x1, y1, x2, y2, color, width = 1.5) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/**
 * A line through a list of points.
 * @param {number[][]} points - [[x, y], ...]
 * @param {boolean} [close=false] - join the last point to the first
 */
export function polyline(ctx, points, color, width = 1.5, close = false) {
  if (points.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  if (close) ctx.closePath();
  ctx.stroke();
}

/** A filled shape through a list of points. */
export function polygon(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

/** A filled circle. */
export function dot(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, radius), 0, TAU);
  ctx.fill();
}

/** A circle outline, or part of one (`from`..`to` in radians). */
export function ring(ctx, x, y, radius, color, width = 1.5, from = 0, to = TAU) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, radius), from, to);
  ctx.stroke();
}

/**
 * A rounded rectangle centred on (x, y).
 * @param {object} [style] - { fill, stroke, width, radius }
 */
export function box(ctx, x, y, width, height, { fill, stroke, width: lineWidth = 1.5, radius = 6 } = {}) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/roundRect
  ctx.roundRect(x - width / 2, y - height / 2, Math.max(0, width), Math.max(0, height), r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/**
 * A point on the path from (x1, y1) to (x2, y2), where `bend` bows the path
 * sideways (a quadratic curve; bend is the sideways offset of its middle).
 * @returns {number[]} [x, y]
 */
export function along(x1, y1, x2, y2, u, bend = 0) {
  if (!bend) return [lerp(x1, x2, u), lerp(y1, y2, u)];
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  // Control point: the midpoint pushed out along the path's normal.
  const cx = (x1 + x2) / 2 - ((y2 - y1) / length) * bend * 2;
  const cy = (y1 + y2) / 2 + ((x2 - x1) / length) * bend * 2;
  const v = 1 - u;
  return [v * v * x1 + 2 * v * u * cx + u * u * x2, v * v * y1 + 2 * v * u * cy + u * u * y2];
}

/**
 * An arrow from (x1, y1) to (x2, y2), optionally bowed sideways.
 * @param {object} [style] - { width, head (size of the arrowhead), bend, dash }
 */
export function arrow(ctx, x1, y1, x2, y2, color, { width = 1.5, head = 6, bend = 0, dash = null } = {}) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const steps = bend ? 16 : 1;
  for (let i = 1; i <= steps; i += 1) {
    const [x, y] = along(x1, y1, x2, y2, i / steps, bend);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (dash) ctx.setLineDash([]);
  // Arrowhead: a small triangle pointing along the last bit of the path.
  const [px, py] = along(x1, y1, x2, y2, 0.92, bend);
  const angle = Math.atan2(y2 - py, x2 - px);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(angle - 0.45) * head, y2 - Math.sin(angle - 0.45) * head);
  ctx.lineTo(x2 - Math.cos(angle + 0.45) * head, y2 - Math.sin(angle + 0.45) * head);
  ctx.closePath();
  ctx.fill();
}

/** A glowing dot travelling along the same path an arrow would take; drawn only while 0 < u < 1. */
export function packet(ctx, x1, y1, x2, y2, u, color, { bend = 0, radius = 3.2 } = {}) {
  if (u <= 0 || u >= 1) return;
  const [x, y] = along(x1, y1, x2, y2, u, bend);
  glow(ctx, color, 10);
  dot(ctx, x, y, radius, color);
  noGlow(ctx);
}

/** A horizontal progress bar with its top-left corner at (x, y), filled to `fraction`. */
export function bar(ctx, x, y, width, height, fraction, color, track = ink(0.14)) {
  ctx.fillStyle = track;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * clamp(fraction), height);
}

/** A tick mark centred on (x, y). */
export function check(ctx, x, y, size, color, width = 2) {
  polyline(ctx, [[x - size * 0.5, y], [x - size * 0.12, y + size * 0.4], [x + size * 0.55, y - size * 0.45]], color, width);
}

/** A cross centred on (x, y). */
export function cross(ctx, x, y, size, color, width = 2) {
  line(ctx, x - size * 0.45, y - size * 0.45, x + size * 0.45, y + size * 0.45, color, width);
  line(ctx, x + size * 0.45, y - size * 0.45, x - size * 0.45, y + size * 0.45, color, width);
}

/** A short label. Sketches use these sparingly, for names of parts only. */
export function label(ctx, text, x, y, color, size = 10, align = 'center') {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px "JetBrains Mono Variable", ui-monospace, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

// --- Layout ---------------------------------------------------------------------

/**
 * Places for `count` stages of a pipeline, spread along the longer side of the
 * drawing area and centred across the shorter one. Sketches use this so the
 * same drawing works in a tall desktop panel and a wide phone banner.
 * @returns {{horizontal:boolean, step:number, size:number, at:(i:number)=>number[]}}
 *   at(i) gives the centre of stage i; step is the distance between stages;
 *   size is a comfortable size for one stage.
 */
export function stages(w, h, count) {
  const horizontal = w >= h;
  const long = horizontal ? w : h;
  const short = horizontal ? h : w;
  const step = long / count;
  return {
    horizontal,
    step,
    size: Math.min(step * 0.62, short * 0.62),
    at: (i) => (horizontal ? [step * (i + 0.5), h / 2] : [w / 2, step * (i + 0.5)]),
  };
}
