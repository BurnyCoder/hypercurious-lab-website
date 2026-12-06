// src/sketches/persistent-loops.js — backdrop for "Topology of neural geometry".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: seven clusters of points arranged in a ring (the days of the
// week). A ball grows around every point; where balls of neighbouring
// clusters meet, an edge appears; when the last gap closes, the edges form a
// loop around a hole. That is the idea behind persistent homology: grow balls
// and watch when holes are born. Then a pointer winds once around the hole.
// (Background: https://en.wikipedia.org/wiki/Persistent_homology )
import { TAU, cycle, span, ease, hash, dot, ring, line, label, ink, glow, noGlow } from './kit.js';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const POINTS_PER_DAY = 5;

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 10);
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * 0.34;

  // Cluster centres on a ring, each with a few scattered points.
  const centres = DAYS.map((_, i) => {
    const angle = (i / DAYS.length) * TAU - Math.PI / 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, angle];
  });
  // Distance between neighbouring centres: balls of half this radius touch.
  const gap = 2 * radius * Math.sin(Math.PI / DAYS.length);

  // Balls grow, hold, and shrink again at the end of the loop.
  const grow = ease(span(u, 0.04, 0.5)) * (1 - ease(span(u, 0.92, 1)));
  const ballRadius = grow * gap * 0.62;
  const touching = ballRadius >= gap / 2; // every neighbouring pair has met

  // Growing balls (translucent discs) around each cluster.
  for (const [x, y] of centres) {
    dot(ctx, x, y, ballRadius, palette.css('strong', 0.1));
    ring(ctx, x, y, ballRadius, palette.css('accent', 0.35), 1);
  }

  // Edges between clusters whose balls have met; the loop glows once closed.
  if (touching) glow(ctx, palette.css('strong'), 12);
  for (let i = 0; i < centres.length; i += 1) {
    const [x1, y1] = centres[i];
    const [x2, y2] = centres[(i + 1) % centres.length];
    // Edges appear one after another as the balls reach each other.
    const reach = span(ballRadius, gap * (0.36 + 0.02 * i), gap * 0.5);
    if (reach > 0) line(ctx, x1, y1, x1 + (x2 - x1) * reach, y1 + (y2 - y1) * reach, palette.css('accent', 0.9), touching ? 2.2 : 1.4);
  }
  noGlow(ctx);

  // The points themselves, jittered around their centres, and the day letters.
  centres.forEach(([x, y, angle], day) => {
    for (let p = 0; p < POINTS_PER_DAY; p += 1) {
      const seed = day * 31 + p;
      const jitter = radius * 0.12;
      dot(ctx, x + (hash(seed) - 0.5) * 2 * jitter, y + (hash(seed + 0.5) - 0.5) * 2 * jitter, 2.2, ink(0.9));
    }
    label(ctx, DAYS[day], cx + Math.cos(angle) * (radius + 26), cy + Math.sin(angle) * (radius + 26), palette.css('accent', 0.9), 10);
  });

  // A pointer winds exactly once around the hole while the loop is closed.
  const wind = span(u, 0.5, 0.9);
  if (wind > 0 && wind < 1) {
    const angle = ease(wind) * TAU - Math.PI / 2;
    line(ctx, cx, cy, cx + Math.cos(angle) * radius * 0.78, cy + Math.sin(angle) * radius * 0.78, palette.alt.css('accent', 0.95), 2);
    ring(ctx, cx, cy, radius * 0.3, palette.alt.css('accent', 0.7), 1.5, -Math.PI / 2, angle);
  }
  dot(ctx, cx, cy, 3, palette.alt.css('accent', 0.9));
}
