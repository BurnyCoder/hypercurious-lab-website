// src/sketches/axiom-lattice.js — backdrop for "Geometry of representations of mathematics in LLMs".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: algebraic structures as points of a lattice. Stepping along
// one direction adds one axiom: associativity (magma -> semigroup), identity
// (-> monoid), inverses (-> group); stepping up adds commutativity (group ->
// abelian group). Adding the same axiom is always the same direction, so the
// "+commutative" arrows are all parallel. A marker walks the chain
// magma -> semigroup -> monoid -> group -> abelian group.
// (Definitions, table "Group-like structures":
// https://en.wikipedia.org/wiki/Magma_(algebra)#Classification_by_properties )
import { cycle, span, ease, lerp, dot, arrow, label, ink, glow, noGlow } from './kit.js';

const NAMES = ['magma', 'semigroup', 'monoid', 'group'];

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 10);
  const horizontal = w >= h;
  // Lattice axes in screen space: `step` adds an axiom along the chain,
  // `rise` adds commutativity. The lattice is drawn slightly skewed, like a
  // crystal seen at an angle.
  const long = horizontal ? w : h;
  const short = horizontal ? h : w;
  const stepLength = long * 0.25;
  const riseLength = short * 0.42;
  const step = horizontal ? [stepLength, 0] : [0, stepLength];
  const rise = horizontal ? [stepLength * 0.22, -riseLength] : [riseLength, -stepLength * 0.22];
  // Origin (the magma) placed so the whole lattice is centred.
  const ox = (w - step[0] * 3 - rise[0]) / 2;
  const oy = (h - step[1] * 3 - rise[1]) / 2;
  /** Screen position of lattice point (i steps along, j steps up). */
  const at = (i, j) => [ox + step[0] * i + rise[0] * j, oy + step[1] * i + rise[1] * j];

  // Which "+commutative" arrow is being highlighted: they light up together.
  const parallelGlow = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.1));

  // Axiom arrows along both rows, and the parallel commutativity arrows.
  for (let i = 0; i < 4; i += 1) {
    const [x0, y0] = at(i, 0);
    const [x1, y1] = at(i, 1);
    // Shorten each arrow so it does not run into the nodes.
    arrow(ctx, lerp(x0, x1, 0.16), lerp(y0, y1, 0.16), lerp(x0, x1, 0.84), lerp(y0, y1, 0.84), palette.alt.css('accent', parallelGlow), { head: 5, width: 1.4 });
    if (i < 3) {
      for (const j of [0, 1]) {
        const [ax, ay] = at(i, j);
        const [bx, by] = at(i + 1, j);
        arrow(ctx, lerp(ax, bx, 0.14), lerp(ay, by, 0.14), lerp(ax, bx, 0.86), lerp(ay, by, 0.86), palette.css('dim', j ? 0.55 : 0.95), { head: 5, width: 1.4 });
      }
    }
  }

  // Nodes: the bottom row is the named chain; the top row its commutative twins.
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = at(i, 0);
    dot(ctx, x, y, 4.5, palette.css('accent'));
    const [tx, ty] = at(i, 1);
    dot(ctx, tx, ty, 3.5, palette.alt.css('accent', i === 3 ? 1 : 0.6));
    // Labels sit beside the chain, on the side away from the lattice.
    if (horizontal) label(ctx, NAMES[i], x, y + 15, ink(0.8), 9);
    else label(ctx, NAMES[i], x - 10, y, ink(0.8), 9, 'right');
  }
  const [gx, gy] = at(3, 1);
  if (horizontal) label(ctx, 'abelian group', gx, gy - 14, ink(0.85), 9);
  else label(ctx, 'abelian', gx + 9, gy, ink(0.85), 9, 'left');

  // The marker walks magma -> semigroup -> monoid -> group -> abelian group.
  const path = [at(0, 0), at(1, 0), at(2, 0), at(3, 0), at(3, 1)];
  const travel = span(u, 0.05, 0.85) * (path.length - 1);
  const leg = Math.min(path.length - 2, Math.floor(travel));
  const part = ease(travel - leg);
  const mx = lerp(path[leg][0], path[leg + 1][0], part);
  const my = lerp(path[leg][1], path[leg + 1][1], part);
  glow(ctx, palette.css('strong'), 14);
  dot(ctx, mx, my, 6, ink(0.95));
  noGlow(ctx);
}
