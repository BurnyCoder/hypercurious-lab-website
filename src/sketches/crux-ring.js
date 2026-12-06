// src/sketches/crux-ring.js — backdrop for "Truth through multi-agentic good-faith disagreement".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, as a loop: a panel of agents sits in a ring, each in its own
// colour (a different point of view) with a dial around it (how confident it
// is; the dials drift independently). First each agent sends a "steelman" to
// another one (it restates that agent's view: arcs along the rim). Then every
// agent sends its crux to the synthesizer in the middle (lines inward), and
// the synthesizer pulses.
import { TAU, cycle, span, ease, bump, dot, ring, line, polygon, polyline, arrow, packet, ink, glow, noGlow } from './kit.js';
import { oklchCss } from '../core/color.js';

const AGENTS = 7;

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 10);
  const cx = w / 2;
  const cy = h / 2;
  const rx = w * 0.4;
  const ry = h * 0.4;
  const size = Math.min(w, h) * 0.05 + 4; // radius of one agent
  /** Seat i on the ring: [x, y]. */
  const seat = (i) => {
    const angle = (i / AGENTS) * TAU - Math.PI / 2;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  };
  /** Each agent's own colour: hues fanned out around the platform's hue. */
  const tint = (i, alpha = 1) => oklchCss(0.82, 0.15, palette.hue + (i - (AGENTS - 1) / 2) * 34, alpha);

  // --- Crux links: agent -> synthesizer --------------------------------------------
  const cruxPhase = span(u, 0.44, 0.8);
  for (let i = 0; i < AGENTS; i += 1) {
    const [x, y] = seat(i);
    // Stop the line short of the agent and of the synthesizer.
    const length = Math.hypot(cx - x, cy - y) || 1;
    const ux = (cx - x) / length;
    const uy = (cy - y) / length;
    const x1 = x + ux * (size + 6);
    const y1 = y + uy * (size + 6);
    const x2 = cx - ux * size * 2;
    const y2 = cy - uy * size * 2;
    const start = (i / AGENTS) * 0.5; // the agents speak one after another
    const active = bump(cruxPhase, start, start + 0.5);
    line(ctx, x1, y1, x2, y2, tint(i, 0.14 + 0.5 * active), 1.2);
    packet(ctx, x1, y1, x2, y2, ease(span(cruxPhase, start, start + 0.5)), tint(i), { radius: 3 });
  }

  // --- Steelman arcs: agent i restates the view of agent i + 2 -----------------------
  const steelPhase = span(u, 0.04, 0.42);
  for (let i = 0; i < AGENTS; i += 1) {
    const [x1, y1] = seat(i);
    const [x2, y2] = seat((i + 2) % AGENTS);
    const start = (i / AGENTS) * 0.55;
    const active = bump(steelPhase, start, start + 0.45);
    // A positive bend bows the arc toward the middle of the ring.
    const bend = size * 1.1;
    const [ax, ay] = [x1 + (x2 - x1) * 0.12, y1 + (y2 - y1) * 0.12];
    const [bx, by] = [x1 + (x2 - x1) * 0.88, y1 + (y2 - y1) * 0.88];
    arrow(ctx, ax, ay, bx, by, tint(i, 0.12 + 0.6 * active), { bend, head: 4.5, width: 1.1 });
    packet(ctx, ax, ay, bx, by, ease(span(steelPhase, start, start + 0.45)), tint(i), { bend, radius: 2.8 });
  }

  // --- Agents and their confidence dials ------------------------------------------------
  for (let i = 0; i < AGENTS; i += 1) {
    const [x, y] = seat(i);
    // Each dial drifts on its own; nothing here is measured.
    const confidence = 0.55 + 0.3 * Math.sin(t * 0.45 + i * 2.1);
    glow(ctx, tint(i), 8);
    dot(ctx, x, y, size, palette.css('deep', 0.95));
    ring(ctx, x, y, size, tint(i), 1.8);
    noGlow(ctx);
    dot(ctx, x, y, size * 0.34, tint(i));
    ring(ctx, x, y, size + 4.5, ink(0.16), 2); // dial track
    ring(ctx, x, y, size + 4.5, ink(0.85), 2, -Math.PI / 2, -Math.PI / 2 + confidence * TAU); // dial
  }

  // --- Synthesizer ---------------------------------------------------------------------
  const pulse = bump(u, 0.78, 0.98);
  const hexagon = Array.from({ length: 6 }, (_, k) => {
    const angle = (k / 6) * TAU + t * 0.25;
    const radius = size * (1.55 + 0.25 * pulse);
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  });
  glow(ctx, palette.css('strong'), 8 + 16 * pulse);
  polygon(ctx, hexagon, palette.css('deep', 0.95));
  polyline(ctx, hexagon, palette.css('accent'), 2, true);
  noGlow(ctx);
  dot(ctx, cx, cy, size * (0.4 + 0.3 * pulse), ink(0.7 + 0.3 * pulse));
  // A ring spreading out from the synthesizer when it speaks.
  const spread = span(u, 0.8, 0.98);
  if (spread > 0 && spread < 1) ring(ctx, cx, cy, size * (2 + spread * 4), palette.css('accent', 0.6 * (1 - spread)), 1.5);
}
