// src/sketches/depth-attention.js — backdrop for "General physics attention residuals transformer".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: behind, a coarse grid whose cells brighten and dim as waves
// cross it (a physical field on a coarse grid). In front, a stack of model
// blocks joined by a rail. One block at a time is lit; arcs run to it from
// every earlier block, some thicker than others: the block is choosing how
// much to take from each earlier depth instead of simply adding them all up
// ("attention over network depth"). The arc weights are made up.
import { cycle, span, ease, hash, lerp, line, box, arrow, packet, ink, glow, noGlow } from './kit.js';

const BLOCKS = 6;

export function draw(ctx, t, w, h, palette) {
  // --- The field: a coarse grid with travelling waves ----------------------------------
  const cell = Math.max(18, Math.min(w, h) / 9);
  const columns = Math.max(1, Math.floor(w / cell));
  const rows = Math.max(1, Math.floor(h / cell));
  const cellW = w / columns;
  const cellH = h / rows;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      // Two crossing waves; the product swirls.
      const value = Math.sin(i * 0.62 + t * 0.7) * Math.cos(j * 0.48 - t * 0.5) + 0.5 * Math.sin((i + j) * 0.3 - t * 0.9);
      const strength = Math.min(1, Math.abs(value) / 1.5);
      ctx.fillStyle = value > 0 ? palette.alt.css('accent', 0.05 + 0.2 * strength) : palette.css('accent', 0.04 + 0.14 * strength);
      ctx.fillRect(i * cellW + 1.5, j * cellH + 1.5, cellW - 3, cellH - 3);
    }
  }

  // --- The stack of blocks ----------------------------------------------------------------
  const horizontal = w >= h;
  const step = (horizontal ? w : h) / BLOCKS;
  const blockLong = step * 0.56; // size along the stack
  const blockShort = horizontal ? Math.min(h * 0.34, 46) : Math.min(w * 0.36, 150); // size across it
  /** Centre of block i: depth grows to the right, or upward in a tall panel. */
  const centre = (i) => (horizontal ? [step * (i + 0.5), h * 0.64] : [w * 0.34, h - step * (i + 0.5)]);
  /** Where arcs attach to block i: its top edge, or its right edge in a tall panel. */
  const port = (i) => {
    const [x, y] = centre(i);
    return horizontal ? [x, y - blockShort / 2] : [x + blockShort / 2, y];
  };

  // The rail through the blocks (the ordinary path of the signal).
  const [railX1, railY1] = centre(0);
  const [railX2, railY2] = centre(BLOCKS - 1);
  line(ctx, railX1, railY1, railX2, railY2, palette.css('dim', 0.9), 2);

  // Which block is attending now: blocks 1..5 take turns.
  const turn = cycle(t, 7.5) * (BLOCKS - 1);
  const current = 1 + Math.min(BLOCKS - 2, Math.floor(turn));
  const within = turn - Math.floor(turn);
  const shown = Math.sin(Math.min(1, within) * Math.PI); // fades in and out within a turn

  // Arcs from every earlier block to the current one.
  // Room for the arcs to bow into, so the widest stays inside the drawing area.
  const room = horizontal ? port(0)[1] - 4 : w - port(0)[0] - 4;
  const bowPerBlock = Math.min(step * 0.24, room / (BLOCKS - 1));
  // Made-up weights that sum to one, like the output of a softmax.
  const raw = Array.from({ length: current }, (_, j) => 0.25 + hash(current * 7.3 + j * 3.1));
  const total = raw.reduce((sum, value) => sum + value, 0);
  const [toX, toY] = port(current);
  for (let j = 0; j < current; j += 1) {
    const weight = raw[j] / total;
    const [fromX, fromY] = port(j);
    // The sign makes the arc bow away from the stack (up, or to the right).
    const bend = (current - j) * bowPerBlock * (horizontal ? -1 : 1);
    arrow(ctx, fromX, fromY, toX, toY, palette.css('accent', (0.25 + 0.75 * weight) * shown), {
      bend,
      head: 4 + 4 * weight,
      width: 0.8 + 4.5 * weight,
    });
    packet(ctx, fromX, fromY, toX, toY, ease(span(within, 0.1, 0.8)), ink(0.9), { bend, radius: 2 + 3 * weight });
  }

  // The blocks.
  for (let i = 0; i < BLOCKS; i += 1) {
    const [x, y] = centre(i);
    const lit = i === current ? shown : 0;
    glow(ctx, palette.css('strong'), 4 + 14 * lit);
    box(ctx, x, y, horizontal ? blockLong : blockShort, horizontal ? blockShort : blockLong, {
      fill: palette.css('deep', 0.94),
      stroke: palette.css('accent', lerp(0.55, 1, lit)),
      width: 1.6 + lit,
      radius: 7,
    });
    noGlow(ctx);
    // Two bars inside each block stand for its layers.
    const inner = (horizontal ? blockLong : blockShort) * 0.5;
    line(ctx, x - inner / 2, y - 3.5, x + inner / 2, y - 3.5, ink(0.3 + 0.6 * lit), 1.6);
    line(ctx, x - inner / 2, y + 3.5, x + inner * 0.2, y + 3.5, ink(0.3 + 0.6 * lit), 1.6);
  }
}
