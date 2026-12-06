// src/sketches/ribbon-track.js — backdrop for "Reinforcement learning in Trackmania-like racing game".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: a ribbon of track floating in space, seen at an angle. A car
// laps it; a few points on the centre line ahead of the car are joined to it
// (what a driving policy looks at: the road ahead); two fainter "ghost" cars
// run the same lap a little behind, like earlier attempts.
import { TAU, cycle, lerp, dot, line, polyline, polygon, ink, glow, noGlow } from './kit.js';

/** Samples around the track. */
const SAMPLES = 120;

/**
 * Centre line of the track at parameter s (0..1 = one lap): a closed curve
 * with a few bends, flattened to look like it is seen from above at an angle.
 * @returns {{x:number, y:number, nx:number, ny:number, angle:number}} position, unit normal, heading
 */
function trackPoint(s, cx, cy, rx, ry) {
  const a = s * TAU;
  // A circle whose radius wobbles makes a circuit with bends.
  const wobble = 1 + 0.2 * Math.sin(a * 3 + 0.6) + 0.1 * Math.cos(a * 2);
  const x = cx + Math.cos(a) * rx * wobble;
  const y = cy + Math.sin(a) * ry * wobble;
  // Heading from a small step forward.
  const b = a + 0.01;
  const wobbleB = 1 + 0.2 * Math.sin(b * 3 + 0.6) + 0.1 * Math.cos(b * 2);
  const dx = Math.cos(b) * rx * wobbleB + cx - x;
  const dy = Math.sin(b) * ry * wobbleB + cy - y;
  const length = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / length, ny: dx / length, angle: Math.atan2(dy, dx) };
}

/** A car: a small rounded wedge at parameter s. */
function car(ctx, p, size, body, alpha) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.globalAlpha = alpha;
  polygon(ctx, [[size, 0], [size * 0.3, -size * 0.5], [-size * 0.8, -size * 0.5], [-size * 0.8, size * 0.5], [size * 0.3, size * 0.5]], body);
  dot(ctx, size * 0.2, 0, size * 0.22, '#06040f'); // cockpit
  ctx.restore();
}

export function draw(ctx, t, w, h, palette) {
  const cx = w / 2;
  const cy = h * 0.48;
  const rx = w * 0.36;
  const ry = Math.min(h * 0.3, rx * 0.62); // squashed: the ribbon is seen at an angle
  const width = Math.min(w, h) * 0.075; // half-width of the track

  // Ribbon edges and its shadow below (it floats).
  const inner = [];
  const outer = [];
  const centre = [];
  for (let i = 0; i < SAMPLES; i += 1) {
    const p = trackPoint(i / SAMPLES, cx, cy, rx, ry);
    centre.push([p.x, p.y]);
    inner.push([p.x - p.nx * width, p.y - p.ny * width]);
    outer.push([p.x + p.nx * width, p.y + p.ny * width]);
  }
  const drop = Math.min(h * 0.12, 26);
  polyline(ctx, centre.map(([x, y]) => [x, y + drop]), palette.css('deep', 0.9), width * 2.2, true); // shadow
  polyline(ctx, centre, 'rgb(10 8 30 / 0.92)', width * 2, true); // road surface
  glow(ctx, palette.css('strong'), 8);
  polyline(ctx, inner, palette.css('accent', 0.9), 1.6, true);
  polyline(ctx, outer, palette.css('accent', 0.9), 1.6, true);
  noGlow(ctx);
  // Dashed centre line.
  ctx.setLineDash([5, 9]);
  polyline(ctx, centre, ink(0.3), 1.2, true);
  ctx.setLineDash([]);

  // Start/finish line across the track.
  const start = trackPoint(0, cx, cy, rx, ry);
  line(ctx, start.x - start.nx * width, start.y - start.ny * width, start.x + start.nx * width, start.y + start.ny * width, ink(0.8), 2.5);

  // The car and its ghosts. The car slows a little in the bends.
  const lap = cycle(t, 8);
  const position = lap + 0.012 * Math.sin(lap * TAU * 3);
  const size = Math.min(w, h) * 0.045;
  for (const [behind, alpha] of [[0.09, 0.3], [0.045, 0.5]]) {
    car(ctx, trackPoint(position - behind, cx, cy, rx, ry), size, palette.alt.css('accent'), alpha);
  }
  const me = trackPoint(position, cx, cy, rx, ry);

  // Look-ahead points: where the track goes next.
  for (let k = 1; k <= 4; k += 1) {
    const ahead = trackPoint(position + k * 0.035, cx, cy, rx, ry);
    line(ctx, me.x, me.y, ahead.x, ahead.y, palette.css('accent', lerp(0.55, 0.15, k / 4)), 1);
    dot(ctx, ahead.x, ahead.y, 2.6, ink(lerp(0.95, 0.5, k / 4)));
  }
  glow(ctx, palette.css('strong'), 12);
  car(ctx, me, size, ink(0.97), 1);
  noGlow(ctx);
}
