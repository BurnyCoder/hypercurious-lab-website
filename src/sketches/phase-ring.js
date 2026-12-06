// src/sketches/phase-ring.js — backdrop for "Auto eureka scientist agent harness".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: the harness as a ring of eight phases. A token moves from
// phase to phase, and may only move on once the phase has stamped a receipt:
// a small slip with a tick appears beside each finished phase. When all eight
// receipts exist the ring flashes and the loop starts again.
import { TAU, cycle, span, ease, bump, lerp, dot, ring, box, check, ink, glow, noGlow } from './kit.js';

const PHASES = 8;

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 11);
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * 0.3;
  /** Position of phase i on the ring. */
  const at = (i, r = radius) => {
    const angle = (i / PHASES) * TAU - Math.PI / 2;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };

  // Progress through the phases: 0..8 over most of the loop.
  const progress = span(u, 0.03, 0.86) * PHASES;
  const current = Math.min(PHASES - 1, Math.floor(progress));
  const within = progress - current; // 0..1 inside the current phase
  const finale = bump(u, 0.86, 1); // all receipts in: the ring flashes

  // The ring: the part already travelled is bright.
  ring(ctx, cx, cy, radius, palette.css('dim', 0.7), 1.4);
  glow(ctx, palette.css('strong'), 8 + 16 * finale);
  ring(ctx, cx, cy, radius, palette.css('accent', 0.9), 2.2, -Math.PI / 2, -Math.PI / 2 + (Math.min(progress, PHASES) / PHASES) * TAU);
  noGlow(ctx);

  for (let i = 0; i < PHASES; i += 1) {
    const [x, y] = at(i);
    // A phase is done once the token has spent enough time on it.
    const done = i < current || progress >= PHASES ? 1 : i === current ? ease(span(within, 0.45, 0.75)) : 0;
    dot(ctx, x, y, 5.5, done ? palette.css('accent') : palette.css('dim'));
    ring(ctx, x, y, 9, palette.css('accent', 0.35 + 0.5 * done), 1.2);

    // Receipt: a slip that pops out beyond the phase, with a tick on it.
    if (done > 0) {
      const [rx, ry] = at(i, radius + lerp(8, 30, done));
      const slip = Math.min(w, h) * 0.075;
      box(ctx, rx, ry, slip, slip * 1.25, { fill: ink(0.1 + 0.1 * finale), stroke: palette.alt.css('accent', 0.9 * done), radius: 2, width: 1.2 });
      check(ctx, rx, ry, slip * 0.5, palette.alt.css('accent', done), 1.8);
    }
  }

  // The token: waits on the current phase, then hops to the next.
  if (progress < PHASES) {
    const hop = ease(span(within, 0.75, 1));
    const angle = ((current + hop) / PHASES) * TAU - Math.PI / 2;
    // The hop lifts the token slightly off the ring.
    const lift = radius - Math.sin(hop * Math.PI) * radius * 0.12;
    glow(ctx, ink(1), 12);
    dot(ctx, cx + Math.cos(angle) * lift, cy + Math.sin(angle) * lift, 4.5, ink(0.97));
    noGlow(ctx);
  }

  // Centre: a seal that fills as receipts come in.
  ring(ctx, cx, cy, radius * 0.24, palette.css('accent', 0.5), 1.2);
  dot(ctx, cx, cy, radius * 0.24 * Math.min(1, progress / PHASES), palette.css('strong', 0.25 + 0.5 * finale));
}
