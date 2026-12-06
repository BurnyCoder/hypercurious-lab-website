// src/sketches/twin-networks.js — backdrop for "Verifiable mechanistic interpretability".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, as a loop: residues on a clock circle (modular addition) ->
// an explanation card being written -> a second network being rebuilt from
// the card alone, next to the original -> the two compared: an arrow between
// their outputs (KL) and a bridge between their hidden layers.
import { TAU, cycle, span, ease, bump, stages, ring, dot, line, box, arrow, packet, label, ink, glow, noGlow } from './kit.js';

const LAYERS = [3, 4, 3]; // nodes per layer of the little networks

/**
 * A small fully connected network centred on (cx, cy).
 * @param {number} built - 0..1, how much of it exists yet (nodes appear in order)
 * @returns {number[][][]} node positions per layer, for drawing links to it
 */
function network(ctx, cx, cy, size, color, built) {
  const nodes = LAYERS.map((count, layer) =>
    Array.from({ length: count }, (_, i) => [cx + (layer - 1) * size * 0.42, cy + (i - (count - 1) / 2) * size * 0.26]),
  );
  // Connections between neighbouring layers.
  for (let layer = 0; layer < nodes.length - 1; layer += 1) {
    for (const [x1, y1] of nodes[layer]) {
      for (const [x2, y2] of nodes[layer + 1]) line(ctx, x1, y1, x2, y2, color(0.22 * built), 1);
    }
  }
  // Nodes appear one after another as the network is built.
  const total = LAYERS.reduce((a, b) => a + b, 0);
  let index = 0;
  for (const layer of nodes) {
    for (const [x, y] of layer) {
      const appear = ease(span(built, index / total, (index + 1) / total));
      dot(ctx, x, y, size * 0.055 * appear, color(0.95));
      index += 1;
    }
  }
  return nodes;
}

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 9);
  const flow = stages(w, h, 3);
  const [ax, ay] = flow.at(0);
  const [bx, by] = flow.at(1);
  const [cx, cy] = flow.at(2);
  const size = flow.size;

  // 1. Clock circle: twelve residues, a hand stepping round them.
  const radius = size * 0.42;
  ring(ctx, ax, ay, radius, palette.css('dim', 0.8), 1.2);
  const active = Math.floor(t * 1.3) % 12;
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * TAU - Math.PI / 2;
    const lit = i === active;
    if (lit) glow(ctx, palette.css('strong'), 10);
    dot(ctx, ax + Math.cos(angle) * radius, ay + Math.sin(angle) * radius, lit ? 4.2 : 2.4, palette.css(lit ? 'accent' : 'dim'));
    noGlow(ctx);
  }
  const hand = (active / 12) * TAU - Math.PI / 2;
  line(ctx, ax, ay, ax + Math.cos(hand) * radius * 0.82, ay + Math.sin(hand) * radius * 0.82, palette.css('accent', 0.8), 1.5);

  // 2. Explanation card: three lines of "text" written in turn.
  const cardW = size * 0.86;
  const cardH = size * 0.62;
  box(ctx, bx, by, cardW, cardH, { fill: palette.css('deep', 0.75), stroke: palette.css('accent', 0.85) });
  const written = span(u, 0.14, 0.44);
  for (let i = 0; i < 3; i += 1) {
    const part = ease(span(written, i / 3, (i + 1) / 3));
    const y = by + (i - 1) * cardH * 0.26;
    line(ctx, bx - cardW * 0.36, y, bx - cardW * 0.36 + cardW * (0.72 - i * 0.14) * part, y, ink(0.8), 2);
  }

  // 3. Twin networks: the original, and one rebuilt from the card.
  const apart = size * 0.46;
  // Side by side in a tall panel, stacked in a wide banner.
  const [ox, oy] = flow.horizontal ? [cx, cy - apart] : [cx - apart, cy];
  const [rx, ry] = flow.horizontal ? [cx, cy + apart] : [cx + apart, cy];
  const netSize = size * 0.62;
  const built = span(u, 0.52, 0.78);
  const original = network(ctx, ox, oy, netSize, (a) => palette.alt.css('accent', a), 1);
  const rebuilt = network(ctx, rx, ry, netSize, (a) => palette.css('accent', a), built);

  // Comparison: outputs (last layer) and hidden states (middle layer).
  const compare = bump(u, 0.78, 1);
  if (compare > 0.01) {
    const [o1x, o1y] = original[2][1];
    const [o2x, o2y] = rebuilt[2][1];
    glow(ctx, ink(0.9), 8);
    arrow(ctx, o1x, o1y, o2x, o2y, ink(0.9 * compare), { head: 5, bend: netSize * 0.12 });
    arrow(ctx, o2x, o2y, o1x, o1y, ink(0.9 * compare), { head: 5, bend: -netSize * 0.12 });
    noGlow(ctx);
    label(ctx, 'KL', (o1x + o2x) / 2 + (flow.horizontal ? netSize * 0.3 : 0), (o1y + o2y) / 2 + (flow.horizontal ? 0 : netSize * 0.34), ink(compare), 10);
    // Bridge between the two hidden layers.
    const [h1x, h1y] = original[1][2];
    const [h2x, h2y] = rebuilt[1][1];
    arrow(ctx, h1x, h1y, h2x, h2y, palette.css('strong', compare), { head: 0, dash: [3, 4], width: 1.4 });
  }

  // Flow between the three parts.
  const gap = size * 0.56;
  const dx = flow.horizontal ? 1 : 0;
  const dy = flow.horizontal ? 0 : 1;
  arrow(ctx, ax + dx * gap, ay + dy * gap, bx - dx * gap, by - dy * (cardH / 2 + 6), palette.css('dim', 0.9), { head: 5 });
  arrow(ctx, bx + dx * gap, by + dy * (cardH / 2 + 6), cx - dx * gap * 1.1, cy - dy * gap * 0.75, palette.css('dim', 0.9), { head: 5 });
  packet(ctx, ax + dx * gap, ay + dy * gap, bx - dx * gap, by - dy * (cardH / 2 + 6), span(u, 0.02, 0.16), palette.css('accent'));
  packet(ctx, bx + dx * gap, by + dy * (cardH / 2 + 6), cx - dx * gap * 1.1, cy - dy * gap * 0.75, span(u, 0.42, 0.56), palette.css('accent'));
}
