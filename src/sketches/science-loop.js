// src/sketches/science-loop.js — backdrop for "AI/ML scientist researcher AGENTS.md".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: the scientific-method loop as a ring of steps (question,
// hypothesis, experiment, analysis, review, refine) with an agent cursor
// travelling round it, and a short list of scientific "crimes" that get
// struck out one by one as the agent completes each lap.
import { TAU, cycle, span, ease, dot, ring, line, polygon, label, ink, glow, noGlow } from './kit.js';

const STEPS = ['question', 'hypothesis', 'experiment', 'analysis', 'review', 'refine'];
const CRIMES = ['p-hacking', 'data leakage', 'reward hacking'];

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 12);
  const horizontal = w >= h * 1.3;
  // The loop takes one part of the area, the checklist the other.
  const radius = (horizontal ? Math.min(h * 0.36, w * 0.2) : Math.min(w * 0.32, h * 0.22));
  const cx = horizontal ? w * 0.28 : w / 2;
  const cy = horizontal ? h / 2 : h * 0.32;

  // The ring and its six steps.
  ring(ctx, cx, cy, radius, palette.css('dim', 0.8), 1.4);
  // The cursor makes three laps per loop of the sketch, one per crime.
  const lap = u * 3;
  const around = (lap % 1) * TAU - Math.PI / 2;
  STEPS.forEach((name, i) => {
    const angle = (i / STEPS.length) * TAU - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    // A step lights up as the cursor passes it.
    let away = Math.abs(around - angle) % TAU;
    if (away > Math.PI) away = TAU - away;
    const near = Math.max(0, 1 - away / 0.7);
    if (near > 0) glow(ctx, palette.css('strong'), 12 * near);
    dot(ctx, x, y, 4 + 3 * near, palette.css(near > 0.3 ? 'accent' : 'dim'));
    noGlow(ctx);
    // Names sit outside the ring; skipped when there is no room for them
    // (a small ring, or a checklist standing close beside it).
    if (radius > 44 && (!horizontal || w * 0.58 - (cx + radius) > 80)) {
      const out = radius + 13;
      const align = Math.cos(angle) > 0.3 ? 'left' : Math.cos(angle) < -0.3 ? 'right' : 'center';
      label(ctx, name, cx + Math.cos(angle) * out, cy + Math.sin(angle) * (out + 3), ink(0.55 + 0.45 * near), 8.5, align);
    }
  });

  // The agent cursor: a small arrowhead flying along the ring.
  const ax = cx + Math.cos(around) * radius;
  const ay = cy + Math.sin(around) * radius;
  const heading = around + Math.PI / 2; // tangent direction (clockwise)
  glow(ctx, ink(1), 10);
  polygon(
    ctx,
    [
      [ax + Math.cos(heading) * 9, ay + Math.sin(heading) * 9],
      [ax + Math.cos(heading + 2.5) * 7, ay + Math.sin(heading + 2.5) * 7],
      [ax + Math.cos(heading - 2.5) * 7, ay + Math.sin(heading - 2.5) * 7],
    ],
    ink(0.95),
  );
  noGlow(ctx);

  // Checklist: each crime is struck out at the end of one lap.
  const listX = horizontal ? w * 0.58 : w * 0.5 - 62;
  const listY = horizontal ? h / 2 - 22 : h * 0.72;
  const reset = 1 - ease(span(u, 0.96, 1)); // strikes fade just before the loop restarts
  CRIMES.forEach((crime, i) => {
    const y = listY + i * 22;
    const struck = ease(span(lap, i + 0.75, i + 1)) * reset;
    label(ctx, crime, listX + 14, y, ink(0.9 - 0.45 * struck), 10, 'left');
    ring(ctx, listX, y, 4, palette.alt.css('accent', 0.9), 1.4);
    if (struck > 0) {
      const width = ctx.measureText(crime).width;
      line(ctx, listX + 12, y, listX + 12 + (width + 6) * struck, y, palette.alt.css('accent'), 2);
    }
  });
}
