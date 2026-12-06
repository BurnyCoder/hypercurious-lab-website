// src/sketches/steered-walker.js — backdrop for "Reinforcement Learning Locomotion Steering Vectors".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, seen from above: a walking robot sets off twice from the same
// spot. The baseline path runs straight ahead (dashed). On the steered run a
// vector is added to a strip of hidden activations (the cells that light up),
// and the path bends sideways. Each loop steers to the other side.
import { cycle, span, ease, lerp, dot, line, polyline, box, label, ink, glow, noGlow } from './kit.js';

const CELLS = 9; // cells in the strip of hidden activations

export function draw(ctx, t, w, h, palette) {
  const period = 7;
  const u = cycle(t, period);
  // Alternate the steering direction every loop.
  const direction = Math.floor(t / period) % 2 === 0 ? 1 : -1;
  const horizontal = w >= h * 1.3;

  // The walk goes "forward" along the longer side of the drawing area.
  const long = horizontal ? w : h;
  const short = horizontal ? h : w;
  const start = long * 0.1;
  const length = long * 0.62;
  const centre = short * (horizontal ? 0.42 : 0.5);
  /** Screen point for a position `forward` along the walk and `side` across it. */
  const point = (forward, side) => (horizontal ? [start + forward, centre + side] : [centre + side, long - start - forward]);

  // Steering strength ramps up shortly after the start.
  const walked = ease(span(u, 0.06, 0.82));
  const steer = ease(span(u, 0.18, 0.4));

  // Baseline: straight ahead.
  const [bx0, by0] = point(0, 0);
  const [bx1, by1] = point(length, 0);
  ctx.setLineDash([4, 6]);
  line(ctx, bx0, by0, bx1, by1, ink(0.4), 1.4);
  ctx.setLineDash([]);

  // Steered path: drifts sideways more and more (sideways velocity adds up).
  const sideAt = (f) => direction * short * 0.3 * (f / length) ** 1.7;
  const trail = [];
  const reached = walked * length;
  for (let f = 0; f <= reached; f += 6) trail.push(point(f, sideAt(f)));
  trail.push(point(reached, sideAt(reached)));
  glow(ctx, palette.css('strong'), 8);
  polyline(ctx, trail, palette.css('accent'), 2.2);
  noGlow(ctx);
  dot(ctx, bx0, by0, 4, ink(0.7));

  // The walker: a body with four legs that swing as it goes.
  const [wx, wy] = point(reached, sideAt(reached));
  const stride = Math.sin(t * 9) * 5 * (walked < 1 ? 1 : 0);
  // Legs stick out across the direction of travel.
  const across = horizontal ? [0, 1] : [1, 0];
  const forward = horizontal ? [1, 0] : [0, -1];
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const swing = stride * side * end;
      line(
        ctx,
        wx + forward[0] * end * 4,
        wy + forward[1] * end * 4,
        wx + across[0] * side * 11 + forward[0] * (end * 7 + swing),
        wy + across[1] * side * 11 + forward[1] * (end * 7 + swing),
        palette.css('accent', 0.9),
        1.8,
      );
    }
  }
  glow(ctx, palette.css('strong'), 10);
  dot(ctx, wx, wy, 6.5, ink(0.95));
  noGlow(ctx);

  // Hidden activations: a strip of cells; the steering vector lights some up.
  const stripLength = Math.min(long * 0.5, 190);
  const cell = stripLength / CELLS;
  const stripAcross = short * (horizontal ? 0.9 : 0.9);
  const [sx, sy] = horizontal ? [start + length / 2, stripAcross] : [stripAcross, long / 2];
  for (let i = 0; i < CELLS; i += 1) {
    const offset = (i - (CELLS - 1) / 2) * cell;
    const x = horizontal ? sx + offset : sx;
    const y = horizontal ? sy : sy + offset;
    // The vector touches a fixed pattern of cells, signed by direction.
    const pattern = Math.sin(i * 2.1 + 0.7) * direction;
    const added = steer * Math.max(0, pattern);
    box(ctx, x, y, cell * 0.78, cell * 0.78, {
      fill: added > 0.02 ? palette.css('strong', 0.25 + 0.7 * added) : ink(0.07),
      stroke: ink(0.35),
      radius: 2,
      width: 1,
    });
  }
  const labelX = horizontal ? sx - stripLength / 2 - 8 : sx;
  const labelY = horizontal ? sy : sy - stripLength / 2 - 12;
  label(ctx, '+ v', labelX, labelY, palette.css('accent', lerp(0.35, 1, steer)), 10, horizontal ? 'right' : 'center');
}
