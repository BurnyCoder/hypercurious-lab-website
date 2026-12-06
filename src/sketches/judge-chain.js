// src/sketches/judge-chain.js — backdrop for "Verifying verifier of verifier LLM reinforcement learning".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, as a loop: a solver emits an answer -> judge 1 scores the
// answer -> judge 2 scores judge 1 -> judge 3 scores judge 2 -> a reward arcs
// all the way back to the solver.
import { cycle, span, ease, bump, stages, dot, ring, box, arrow, packet, label, ink, glow, noGlow } from './kit.js';

const NAMES = ['solver', 'judge 1', 'judge 2', 'judge 3'];

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 8);
  const flow = stages(w, h, 4);
  const size = Math.min(flow.size, 60);
  const points = NAMES.map((_, i) => {
    const [x, y] = flow.at(i);
    // In a tall panel the chain climbs upward: solver at the bottom.
    return flow.horizontal ? [x, y + h * 0.08] : [x - w * 0.04, h - y];
  });

  // Each link of the chain: a message forward, then a score back.
  for (let i = 0; i < 3; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const start = 0.04 + i * 0.2;
    // Shorten the arrows so they stop at the node outlines.
    const gap = size * 0.5;
    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / length;
    const uy = (y2 - y1) / length;
    const from = [x1 + ux * gap, y1 + uy * gap];
    const to = [x2 - ux * gap, y2 - uy * gap];
    const bend = size * 0.16;
    arrow(ctx, from[0], from[1], to[0], to[1], palette.css('dim', 0.9), { head: 5, bend });
    arrow(ctx, to[0], to[1], from[0], from[1], palette.alt.css('dim', 0.9), { head: 5, bend, dash: [3, 4] });
    packet(ctx, from[0], from[1], to[0], to[1], span(u, start, start + 0.1), ink(0.95), { bend });
    packet(ctx, to[0], to[1], from[0], from[1], span(u, start + 0.1, start + 0.2), palette.alt.css('accent'), { bend });
  }

  // Nodes: the solver is a square, the judges are circles (each a bit smaller).
  points.forEach(([x, y], i) => {
    // A node pulses while a message is at it.
    const active = bump(u, 0.04 + (i - 1) * 0.2 + 0.06, 0.04 + i * 0.2 + 0.14);
    glow(ctx, palette.css('strong'), 6 + 12 * active);
    if (i === 0) {
      box(ctx, x, y, size * 0.8, size * 0.8, { fill: palette.css('deep', 0.9), stroke: palette.css('accent'), radius: 6, width: 2 });
    } else {
      const radius = size * (0.44 - i * 0.03);
      dot(ctx, x, y, radius, palette.css('deep', 0.9));
      ring(ctx, x, y, radius, i === 3 ? palette.alt.css('accent') : palette.css('accent'), 2);
      // An inner mark: one more ring for each level of judging.
      for (let k = 1; k < i; k += 1) ring(ctx, x, y, radius - k * 5, palette.css('accent', 0.5), 1);
    }
    noGlow(ctx);
    // Names beside the chain.
    if (flow.horizontal) label(ctx, NAMES[i], x, y + size * 0.72, ink(0.6), 8.5);
    else label(ctx, NAMES[i], x - size * 0.62, y, ink(0.6), 8.5, 'right');
  });

  // Reward: a long arc from the last judge back to the solver.
  const [sx, sy] = points[0];
  const [jx, jy] = points[3];
  // A positive bend bows the arc upward (horizontal chain); a negative one bows it to the right (vertical chain).
  const arc = flow.horizontal ? h * 0.32 : -w * 0.3;
  const reward = span(u, 0.68, 0.94);
  arrow(ctx, jx, jy - (flow.horizontal ? size * 0.45 : 0), sx, sy - (flow.horizontal ? size * 0.45 : 0), palette.css('accent', 0.75), { bend: arc, head: 6, width: 1.6 });
  packet(ctx, jx, jy - (flow.horizontal ? size * 0.45 : 0), sx, sy - (flow.horizontal ? size * 0.45 : 0), ease(reward), palette.css('accent'), { bend: arc, radius: 4.5 });
}
