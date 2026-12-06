// src/sketches/lora-fact.js — backdrop for "Training facts into LLMs".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: a column of frozen model layers with small LoRA adapters
// attached beside some of them (LoRA trains only small added matrices and
// leaves the original weights untouched: https://arxiv.org/abs/2106.09685 ).
// A prompt travels through the column; at the end the trained fact lights up,
// while a near-identical name is turned away.
import { cycle, span, ease, bump, lerp, box, line, dot, check, cross, label, ink, glow, noGlow } from './kit.js';

const LAYERS = 5;
/** Layers that carry an adapter. */
const ADAPTED = [1, 2, 3];

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 7);
  const horizontal = w >= h * 1.3;
  // The column runs along the longer side; outputs sit at its far end.
  const long = horizontal ? w : h;
  const short = horizontal ? h : w;
  const layerLength = (long * 0.62) / LAYERS;
  const layerWidth = Math.min(short * 0.34, 120);
  /** Centre of layer i. The prompt enters at layer 0. */
  const at = (i) => {
    const along = long * 0.1 + layerLength * (i + 0.5);
    return horizontal ? [along, short * 0.56] : [short * 0.42, long - along];
  };

  // Where the prompt is: -0.5 before the first layer .. LAYERS - 0.5 after the last.
  const travel = lerp(-0.6, LAYERS - 0.4, ease(span(u, 0.05, 0.6)));

  for (let i = 0; i < LAYERS; i += 1) {
    const [x, y] = at(i);
    const active = bump(travel, i - 0.6, i + 0.6); // the prompt is passing through
    const bw = horizontal ? layerLength * 0.72 : layerWidth;
    const bh = horizontal ? layerWidth : layerLength * 0.72;
    // Frozen layer: dim, with frost-like hatching.
    box(ctx, x, y, bw, bh, { fill: ink(0.05 + 0.08 * active), stroke: ink(0.4), radius: 5 });
    for (let k = -1; k <= 1; k += 1) {
      line(ctx, x + k * bw * 0.25 - 4, y + 4, x + k * bw * 0.25 + 4, y - 4, ink(0.22), 1);
    }
    // Adapter: a small bright block beside the layer, joined to it.
    if (ADAPTED.includes(i)) {
      const ax = horizontal ? x : x + layerWidth * 0.86;
      const ay = horizontal ? y - layerWidth * 0.86 : y;
      line(ctx, x + (horizontal ? 0 : bw / 2), y - (horizontal ? bh / 2 : 0), ax - (horizontal ? 0 : bw * 0.16), ay + (horizontal ? bh * 0.16 : 0), palette.css('accent', 0.7), 1.3);
      glow(ctx, palette.css('strong'), 6 + 12 * active);
      box(ctx, ax, ay, bw * 0.34, bh * 0.34, { fill: palette.css('strong', 0.35 + 0.5 * active), stroke: palette.css('accent'), radius: 3 });
      noGlow(ctx);
    }
  }

  // Labels for the two kinds of part.
  const [fx, fy] = at(0);
  const [lx, ly] = at(ADAPTED[0]);
  if (horizontal) {
    label(ctx, 'frozen', fx, fy + layerWidth * 0.72, ink(0.6), 9);
    label(ctx, 'LoRA', lx, ly - layerWidth * 1.22, palette.css('accent', 0.9), 9);
  } else {
    label(ctx, 'frozen', fx - layerWidth * 0.62, fy, ink(0.6), 9, 'right');
    label(ctx, 'LoRA', lx + layerWidth * 0.86, ly - layerLength * 0.44, palette.css('accent', 0.9), 9);
  }

  // The prompt: a bright dot moving through the column.
  if (travel < LAYERS - 0.45) {
    const i = Math.max(0, Math.min(LAYERS - 1, travel));
    const [x0, y0] = at(Math.floor(i));
    const [x1, y1] = at(Math.min(LAYERS - 1, Math.floor(i) + 1));
    const part = i - Math.floor(i);
    glow(ctx, ink(1), 10);
    dot(ctx, lerp(x0, x1, part), lerp(y0, y1, part), 4, ink(0.95));
    noGlow(ctx);
  }

  // Outputs beyond the last layer: the fact, and a near-name that is rejected.
  const [ex, ey] = at(LAYERS - 1);
  const answered = ease(span(u, 0.6, 0.72)) * (1 - ease(span(u, 0.94, 1)));
  const spread = layerWidth * 0.5;
  const out = layerLength * 0.95;
  const fact = horizontal ? [ex + out, ey - spread] : [ex - spread, ey - out];
  const near = horizontal ? [ex + out, ey + spread] : [ex + spread, ey - out];
  // The near-name slides aside and fades as it is turned away.
  const away = ease(span(u, 0.72, 0.86));
  const nearX = near[0] + (horizontal ? 0 : away * 14);
  const nearY = near[1] + (horizontal ? away * 12 : 0);
  line(ctx, ex, ey, fact[0], fact[1], palette.css('accent', 0.6 * answered), 1.3);
  line(ctx, ex, ey, nearX, nearY, palette.alt.css('dim', 0.5 * answered * (1 - away * 0.6)), 1.3);
  glow(ctx, palette.css('strong'), 14 * answered);
  dot(ctx, fact[0], fact[1], 9 * answered, palette.css('accent', 0.9));
  noGlow(ctx);
  if (answered > 0.5) check(ctx, fact[0], fact[1], 9, '#06040f', 2);
  dot(ctx, nearX, nearY, 8 * answered, palette.alt.css('dim', 0.75 * (1 - away * 0.5)));
  if (answered > 0.5 && away > 0.3) cross(ctx, nearX, nearY, 8, ink(0.85), 1.8);
}
