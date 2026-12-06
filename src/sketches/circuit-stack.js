// src/sketches/circuit-stack.js — backdrop for "Circuits and manifolds ... atlas".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: on one side a stack of model layers drawn as tilted plates,
// with a "circuit" lighting up through them: a path of nodes, one per layer,
// from the bottom to the top. On the other side a helix turning slowly: a
// "manifold", the kind of curved shape features are found to lie on.
import { TAU, cycle, span, ease, hash, lerp, dot, line, polygon, polyline, ink, glow, noGlow } from './kit.js';

const LAYERS = 6;
const NODES = 5; // nodes per layer

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 7);
  const horizontal = w >= h * 1.3;
  // Stack and helix share the area: side by side when wide, stacked when tall.
  const stack = horizontal ? { x: w * 0.3, y: h * 0.5, w: w * 0.44, h: h * 0.8 } : { x: w * 0.5, y: h * 0.34, w: w * 0.78, h: h * 0.52 };
  const helix = horizontal ? { x: w * 0.78, y: h * 0.5, w: w * 0.3, h: h * 0.74 } : { x: w * 0.5, y: h * 0.82, w: w * 0.7, h: h * 0.22 };

  // --- Layer stack ---------------------------------------------------------------
  const plateW = stack.w * 0.8;
  const skew = plateW * 0.22; // how far the back edge is shifted: gives the tilt
  const plateH = Math.min(stack.h / (LAYERS + 1), 26) * 0.5;
  /** Screen position of node n (0..NODES-1) on layer l (0 = bottom). */
  const node = (l, n) => {
    const y = stack.y + stack.h * 0.42 - (l / (LAYERS - 1)) * stack.h * 0.84;
    const across = (n + 0.5) / NODES - 0.5;
    return [stack.x + across * plateW * 0.8 + skew * 0.1, y];
  };
  // Which node of each layer belongs to the circuit (fixed pseudo-random path).
  const path = Array.from({ length: LAYERS }, (_, l) => Math.floor(hash(l * 3.3 + 1.2) * NODES));
  const lit = span(u, 0.05, 0.7) * LAYERS; // how many layers the signal has reached
  const fade = 1 - ease(span(u, 0.9, 1));

  for (let l = 0; l < LAYERS; l += 1) {
    const [, y] = node(l, 0);
    const reached = ease(span(lit, l, l + 1)) * fade;
    // The plate: a parallelogram.
    polygon(
      ctx,
      [
        [stack.x - plateW / 2, y + plateH],
        [stack.x + plateW / 2, y + plateH],
        [stack.x + plateW / 2 + skew, y - plateH],
        [stack.x - plateW / 2 + skew, y - plateH],
      ],
      palette.css('deep', 0.55 + 0.25 * reached),
    );
    polyline(
      ctx,
      [
        [stack.x - plateW / 2, y + plateH],
        [stack.x + plateW / 2, y + plateH],
        [stack.x + plateW / 2 + skew, y - plateH],
        [stack.x - plateW / 2 + skew, y - plateH],
      ],
      palette.css('accent', 0.3 + 0.4 * reached),
      1,
      true,
    );
    for (let n = 0; n < NODES; n += 1) {
      const [x, ny] = node(l, n);
      const onPath = n === path[l];
      if (onPath && reached > 0.05) glow(ctx, palette.css('strong'), 12 * reached);
      dot(ctx, x, ny, onPath ? 3 + 2.5 * reached : 2, onPath ? ink(0.5 + 0.5 * reached) : palette.css('dim', 0.8));
      noGlow(ctx);
    }
    // The circuit's edge from this layer up to the next.
    if (l < LAYERS - 1) {
      const [x1, y1] = node(l, path[l]);
      const [x2, y2] = node(l + 1, path[l + 1]);
      const drawn = ease(span(lit, l + 0.4, l + 1.2)) * fade;
      if (drawn > 0) {
        glow(ctx, palette.css('strong'), 8);
        line(ctx, x1, y1, lerp(x1, x2, drawn), lerp(y1, y2, drawn), palette.css('accent'), 2);
        noGlow(ctx);
      }
    }
  }

  // --- Helix -----------------------------------------------------------------------
  // Two strands winding around an axis; the axis runs along the helix box's longer side.
  const alongX = helix.w > helix.h;
  const length = alongX ? helix.w : helix.h;
  const radius = (alongX ? helix.h : helix.w) * 0.36;
  const turns = 2.5;
  const steps = 40;
  for (const strand of [0, 1]) {
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const s = i / steps;
      const angle = s * turns * TAU + t * 0.9 + strand * Math.PI;
      const offset = Math.sin(angle) * radius;
      const depth = Math.cos(angle); // -1 back .. 1 front
      const along = (s - 0.5) * length;
      const x = alongX ? helix.x + along : helix.x + offset;
      const y = alongX ? helix.y + offset : helix.y + along;
      points.push([x, y, depth]);
      // Rungs between the strands, every few steps.
      if (strand === 0 && i % 4 === 0) {
        const ox = alongX ? x : helix.x - offset;
        const oy = alongX ? helix.y - offset : y;
        line(ctx, x, y, ox, oy, palette.alt.css('dim', 0.5), 1);
      }
    }
    polyline(ctx, points, strand ? palette.alt.css('accent', 0.9) : palette.css('accent', 0.9), 2);
    // Beads: larger when at the front.
    for (let i = 0; i <= steps; i += 4) {
      const [x, y, depth] = points[i];
      dot(ctx, x, y, 2 + depth * 1.2, ink(0.55 + 0.35 * depth));
    }
  }
}
