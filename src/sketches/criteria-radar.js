// src/sketches/criteria-radar.js — backdrop for "Explanatory power reinforcement learning LLM as a judge".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: a training loop drawn as an orbit with three stops (policy ->
// judge -> update -> policy) and a signal travelling round it. In the middle
// is the judge's rubric as a radar chart with nine axes, one per criterion.
// The shape on the radar breathes at random; it flashes each time the signal
// passes the judge. No axis shows a measured score.
import { TAU, cycle, dot, line, polygon, polyline, box, label, ink, glow, noGlow } from './kit.js';

const CRITERIA = 9;
/** The three stops and where they sit on the orbit (radians, 0 = right, clockwise on screen). */
const STOPS = [
  ['policy', (-150 / 360) * TAU],
  ['judge', (-30 / 360) * TAU],
  ['update', (90 / 360) * TAU],
];

export function draw(ctx, t, w, h, palette) {
  const cx = w / 2;
  const cy = h / 2;
  const rx = w * 0.41;
  const ry = Math.min(h * 0.4, w * 0.56);
  const radar = Math.min(rx, ry) * 0.6;
  /** A point on the orbit. */
  const orbit = (angle) => [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];

  // The signal's position: once round every six seconds, starting at the policy.
  const signal = STOPS[0][1] + cycle(t, 6) * TAU;
  /** How close the signal is to an angle: 1 on top of it, 0 from about 45 degrees away. */
  const nearness = (angle) => {
    let away = Math.abs(signal - angle) % TAU;
    if (away > Math.PI) away = TAU - away;
    return Math.max(0, 1 - away / 0.8);
  };
  const judging = nearness(STOPS[1][1]);

  // --- Radar: the nine criteria ---------------------------------------------------------
  /** Corner i of a nine-sided web at a fraction of the radar's radius. */
  const corner = (i, fraction) => {
    const angle = (i / CRITERIA) * TAU - Math.PI / 2;
    return [cx + Math.cos(angle) * radar * fraction, cy + Math.sin(angle) * radar * fraction];
  };
  for (const fraction of [1 / 3, 2 / 3, 1]) {
    polyline(ctx, Array.from({ length: CRITERIA }, (_, i) => corner(i, fraction)), palette.css('dim', 0.55), 1, true);
  }
  for (let i = 0; i < CRITERIA; i += 1) {
    const [x, y] = corner(i, 1);
    line(ctx, cx, cy, x, y, palette.css('dim', 0.55), 1);
  }
  // The breathing shape: two slow sine waves per axis, out of step with each other.
  const shape = Array.from({ length: CRITERIA }, (_, i) =>
    corner(i, 0.52 + 0.26 * Math.sin(t * 0.7 + i * 1.9) + 0.12 * Math.sin(t * 1.3 + i * 0.7)),
  );
  polygon(ctx, shape, palette.css('accent', 0.16 + 0.2 * judging));
  glow(ctx, palette.css('strong'), 6 + 14 * judging);
  polyline(ctx, shape, palette.css('accent'), 1.8, true);
  noGlow(ctx);
  for (const [x, y] of shape) dot(ctx, x, y, 2.2, ink(0.9));

  // --- Orbit: policy -> judge -> update -------------------------------------------------
  polyline(ctx, Array.from({ length: 72 }, (_, i) => orbit((i / 72) * TAU)), palette.css('dim', 0.8), 1.2, true);
  // Arrowheads half-way between the stops, pointing the way the signal travels.
  for (let k = 0; k < STOPS.length; k += 1) {
    const angle = STOPS[k][1] + TAU / 6;
    const [x, y] = orbit(angle);
    const heading = Math.atan2(Math.cos(angle) * ry, -Math.sin(angle) * rx); // tangent, clockwise
    polygon(
      ctx,
      [
        [x + Math.cos(heading) * 6, y + Math.sin(heading) * 6],
        [x + Math.cos(heading + 2.5) * 5, y + Math.sin(heading + 2.5) * 5],
        [x + Math.cos(heading - 2.5) * 5, y + Math.sin(heading - 2.5) * 5],
      ],
      palette.css('accent', 0.8),
    );
  }
  // The judge reads the rubric: a dashed tie from its stop to the radar.
  const [judgeX, judgeY] = orbit(STOPS[1][1]);
  const [tieX, tieY] = corner(1.5, 1.05);
  ctx.setLineDash([3, 4]);
  line(ctx, judgeX, judgeY, tieX, tieY, palette.alt.css('accent', 0.35 + 0.5 * judging), 1.2);
  ctx.setLineDash([]);

  // The stops.
  for (const [name, angle] of STOPS) {
    const [x, y] = orbit(angle);
    const near = nearness(angle);
    glow(ctx, palette.css('strong'), 4 + 12 * near);
    box(ctx, x, y, 48, 18, {
      fill: palette.css('deep', 0.95),
      stroke: name === 'judge' ? palette.alt.css('accent') : palette.css('accent'),
      width: 1.6,
      radius: 9,
    });
    noGlow(ctx);
    label(ctx, name, x, y + 0.5, ink(0.7 + 0.3 * near), 8.5);
  }

  // The signal.
  const [sx, sy] = orbit(signal);
  glow(ctx, ink(1), 10);
  dot(ctx, sx, sy, 3.6, ink(0.97));
  noGlow(ctx);
}
