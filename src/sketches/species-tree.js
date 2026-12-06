// src/sketches/species-tree.js — backdrop for "Phylogenetic geometry of tree of life in LLMs".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: a slowly rotating 3D cloud of points (species) with the
// branches of a tree threaded through it: closely related species (leaves of
// the same branch) sit close together in the cloud, and each of the four big
// branches has its own colour. The tree is generated, not real: a binary tree
// grown in 3D with a fixed pseudo-random recipe.
import { hash, dot, line, ink, glow, noGlow } from './kit.js';
import { oklchCss } from '../core/color.js';

const DEPTH = 4; // four splits after the root: 2^4 = 16 leaf groups
const SPECIES_PER_LEAF = 5;

/**
 * Grow the tree once. It is drawn the way unrooted evolutionary trees often
 * are: the common ancestor sits in the middle and the branches run outward in
 * all directions, each splitting in two and getting shorter.
 * @returns {{branches:number[][], leaves:number[][]}} branches as
 *   [x1,y1,z1,x2,y2,z2,depth], leaves as [x,y,z,id]; everything fits a ball of radius 1
 */
function grow() {
  const branches = [];
  const leaves = [];
  /** Grow one branch from (x, y, z) in direction (dx, dy, dz), then its two children. */
  const split = (x, y, z, dx, dy, dz, depth, id) => {
    const length = 0.5 * 0.8 ** (depth - 1);
    const x2 = x + dx * length;
    const y2 = y + dy * length;
    const z2 = z + dz * length;
    branches.push([x, y, z, x2, y2, z2, depth]);
    if (depth === DEPTH) {
      leaves.push([x2, y2, z2, id]);
      return;
    }
    // "Outward" at the branch's tip, so the tree keeps spreading instead of folding back.
    const out = Math.hypot(x2, y2, z2) || 1;
    for (const side of [0, 1]) {
      // Turn the direction by a fixed pseudo-random amount, lean outward, renormalise.
      const seed = id * 2 + side + depth * 17;
      let nx = dx + (hash(seed) - 0.5) * 2.4 + (x2 / out) * 0.5;
      let ny = dy + (hash(seed + 0.3) - 0.5) * 2.4 + (y2 / out) * 0.5;
      let nz = dz + (hash(seed + 0.7) - 0.5) * 2.4 + (z2 / out) * 0.5;
      const norm = Math.hypot(nx, ny, nz) || 1;
      nx /= norm;
      ny /= norm;
      nz /= norm;
      split(x2, y2, z2, nx, ny, nz, depth + 1, id * 2 + side);
    }
  };
  // Two first branches leave the root in roughly opposite directions (ids 2 and 3,
  // so the leaves, four splits later, carry ids 16..31).
  split(0, 0, 0, 0.92, 0.34, 0.2, 1, 2);
  split(0, 0, 0, -0.9, -0.3, -0.32, 1, 3);

  // Rescale so that the farthest tip is at distance 1 from the root.
  const reach = Math.max(...branches.map(([, , , x, y, z]) => Math.hypot(x, y, z)));
  return {
    branches: branches.map(([x1, y1, z1, x2, y2, z2, depth]) => [x1 / reach, y1 / reach, z1 / reach, x2 / reach, y2 / reach, z2 / reach, depth]),
    leaves: leaves.map(([x, y, z, id]) => [x / reach, y / reach, z / reach, id]),
  };
}
const TREE = grow();

export function draw(ctx, t, w, h, palette) {
  const cx = w / 2;
  const cy = h / 2;
  // The tree fits a ball of radius 1, and only a few tips reach that far, so
  // the ball is allowed to be nearly as large as the drawing area.
  const scale = Math.min(w, h) * 0.42;
  const tall = Math.min(1.3, (h * 0.42) / scale); // a tall panel stretches the tree upward a little
  const wide = Math.min(1.8, (w * 0.42) / scale); // and a wide banner stretches it sideways
  const spin = t * 0.35;
  const cos = Math.cos(spin);
  const sin = Math.sin(spin);
  /** Rotate about the vertical axis and project with a little perspective. */
  const project = (x, y, z) => {
    const rx = x * cos - z * sin;
    const rz = x * sin + z * cos;
    const depth = 1 / (1 + rz * 0.35); // nearer points are larger
    return [cx + rx * scale * wide * depth, cy - y * scale * tall * depth, depth];
  };

  // Branches: thicker near the root.
  for (const [x1, y1, z1, x2, y2, z2, depth] of TREE.branches) {
    const [ax, ay, ad] = project(x1, y1, z1);
    const [bx, by] = project(x2, y2, z2);
    line(ctx, ax, ay, bx, by, palette.css('accent', 0.3 + 0.3 * ad - depth * 0.04), Math.max(0.8, 3.4 - depth * 0.6));
  }

  // Species: a few points around each leaf, coloured by which big branch
  // (clade) they belong to.
  TREE.leaves.forEach(([x, y, z, id], leaf) => {
    // The top two splits define four clades; ids at depth 4 run 16..31.
    const clade = Math.floor((id - 16) / 4);
    const hue = palette.hue + (clade - 1.5) * 48;
    for (let k = 0; k < SPECIES_PER_LEAF; k += 1) {
      const seed = leaf * 13 + k;
      const [px, py, depth] = project(
        x + (hash(seed) - 0.5) * 0.3,
        y + (hash(seed + 0.4) - 0.5) * 0.3,
        z + (hash(seed + 0.8) - 0.5) * 0.3,
      );
      glow(ctx, oklchCss(0.8, 0.17, hue), 6);
      dot(ctx, px, py, 2.6 * depth + 0.8, oklchCss(0.85, 0.15, hue, Math.min(1, 0.45 + 0.45 * depth)));
    }
  });
  noGlow(ctx);

  // The root: the common ancestor.
  const [rx, ry] = project(0, 0, 0);
  dot(ctx, rx, ry, 4, ink(0.9));
}
