// src/sketches/paper-atlas.js — backdrop for "Top AI papers visualized alphaXiv".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, as a loop: a scatter of dots (papers) drifts together into
// topic islands, like a 2D projection of embeddings being laid out; then one
// dot is picked and lines light up to its nearest neighbours.
// The positions are made up (deterministic pseudo-random), not real data.
import { TAU, cycle, span, ease, bump, lerp, hash, dot, line, ring, ink, glow, noGlow } from './kit.js';
import { oklchCss } from '../core/color.js';

const PAPERS = 96;
const ISLANDS = 6;
const NEIGHBOURS = 5;

export function draw(ctx, t, w, h, palette) {
  const period = 10;
  const u = cycle(t, period);
  const round = Math.floor(t / period); // which loop we are in: picks a different dot each time
  const cx = w / 2;
  const cy = h / 2;

  // Islands: centres on a wobbly ring around the middle.
  const islands = Array.from({ length: ISLANDS }, (_, i) => {
    const angle = (i / ISLANDS) * TAU + 0.4;
    const reach = 0.3 + 0.08 * hash(i * 7.3);
    return [cx + Math.cos(angle) * w * reach, cy + Math.sin(angle) * h * reach];
  });

  // How settled the layout is: scattered -> settled -> scattered again.
  const settle = ease(span(u, 0.04, 0.42)) * (1 - ease(span(u, 0.9, 1)));

  // Every paper: a scattered position and a home on its island.
  const points = [];
  for (let i = 0; i < PAPERS; i += 1) {
    const island = i % ISLANDS;
    const scatterX = lerp(0.04, 0.96, hash(i * 1.7)) * w;
    const scatterY = lerp(0.04, 0.96, hash(i * 2.9 + 5)) * h;
    // Home: a point in a disc around the island centre (sqrt gives even spread).
    const angle = hash(i * 4.1 + 2) * TAU;
    const distance = Math.sqrt(hash(i * 5.3 + 9)) * Math.min(w, h) * 0.13;
    const homeX = islands[island][0] + Math.cos(angle) * distance;
    const homeY = islands[island][1] + Math.sin(angle) * distance;
    // A little drift so the scatter is alive.
    const drift = (1 - settle) * 6;
    points.push([
      lerp(scatterX, homeX, settle) + Math.sin(t * 0.7 + i) * drift,
      lerp(scatterY, homeY, settle) + Math.cos(t * 0.6 + i * 1.3) * drift,
      island,
    ]);
  }

  // The picked paper and its nearest neighbours (found by distance, as a
  // nearest-neighbour search over the layout would).
  const picked = Math.floor(hash(round * 3.1 + 1) * PAPERS);
  const linking = bump(u, 0.46, 0.9);
  if (linking > 0.02) {
    const [px, py] = points[picked];
    const nearest = points
      .map(([x, y], i) => ({ i, distance: Math.hypot(x - px, y - py) }))
      .filter(({ i }) => i !== picked)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, NEIGHBOURS);
    glow(ctx, ink(1), 8);
    for (const { i } of nearest) {
      line(ctx, px, py, points[i][0], points[i][1], ink(0.85 * linking), 1.4);
    }
    noGlow(ctx);
    ring(ctx, px, py, 7 + 3 * Math.sin(t * 5), ink(0.9 * linking), 1.5);
  }

  // The dots, coloured by island: hues spread around the platform's own hue.
  points.forEach(([x, y, island], i) => {
    const hue = palette.hue + (island - (ISLANDS - 1) / 2) * 42;
    const lit = i === picked ? linking : 0;
    dot(ctx, x, y, 2.6 + 2.4 * lit, oklchCss(0.82, 0.15, hue, 0.55 + 0.4 * settle));
  });
}
