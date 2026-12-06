// src/sketches/causal-set.js — backdrop for "Quantum gravity bench".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows: a causal set, one of the research programmes the benchmark's
// text names. Events are sprinkled at random into a "causal diamond" of
// 1+1-dimensional spacetime (time runs upward, the edges are light rays). Two
// events are joined when one can influence the other with no event in
// between (a "link"); then a longest chain of links lights up from the bottom
// to the top. Beside it stands a ladder of milestones drawn neutrally:
// outlined rungs and a light scanning them, neither ticked nor crossed.
//
// Background on sprinkling, links and chains:
// S. Surya, "The causal set approach to quantum gravity", https://arxiv.org/abs/1903.11544
// The points here are pseudo-random decoration, not a physics calculation.
import { cycle, span, ease, hash, lerp, dot, line, polyline, box, ink, glow, noGlow } from './kit.js';

const COUNT = 30;
const RUNGS = 5;

// Events in light-cone coordinates (p, q), each uniform in 0..1. In these
// coordinates the diamond is the unit square and a uniform scatter is a
// uniform sprinkling; event a can influence event b when a.p < b.p and a.q < b.q.
const EVENTS = Array.from({ length: COUNT }, (_, i) => ({
  p: hash(i * 1.9 + 0.3),
  q: hash(i * 3.7 + 8.1),
  appears: 0.03 + 0.4 * hash(i * 5.1 + 2.2), // when in the loop this event is sprinkled
})).sort((a, b) => a.p + a.q - (b.p + b.q)); // earliest first
const precedes = (a, b) => a.p < b.p && a.q < b.q;

// Links: pairs a -> b with no event c between them (the transitive reduction).
const LINKS = [];
for (let i = 0; i < COUNT; i += 1) {
  for (let j = i + 1; j < COUNT; j += 1) {
    const a = EVENTS[i];
    const b = EVENTS[j];
    if (precedes(a, b) && !EVENTS.some((c) => precedes(a, c) && precedes(c, b))) LINKS.push([i, j]);
  }
}

// A longest chain, by dynamic programming over the time order: the longest
// chain ending at j extends the longest chain ending at some earlier i.
const CHAIN = (() => {
  const best = EVENTS.map(() => 1);
  const previous = EVENTS.map(() => -1);
  for (let j = 0; j < COUNT; j += 1) {
    for (let i = 0; i < j; i += 1) {
      if (precedes(EVENTS[i], EVENTS[j]) && best[i] + 1 > best[j]) {
        best[j] = best[i] + 1;
        previous[j] = i;
      }
    }
  }
  const chain = [];
  for (let at = best.indexOf(Math.max(...best)); at >= 0; at = previous[at]) chain.unshift(at);
  return chain;
})();

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 11);
  const wide = w >= h * 1.3;
  // The diamond takes most of the area; the ladder stands beside or below it.
  const dx = wide ? w * 0.36 : w / 2;
  const dy = wide ? h / 2 : h * 0.41;
  const reach = wide ? Math.min(h * 0.48, w * 0.32) : Math.min(w * 0.46, h * 0.38); // half-diagonal
  const fade = 1 - ease(span(u, 0.94, 1));
  /** Screen position of an event: p runs up-right, q up-left. */
  const place = ({ p, q }) => [dx + (p - q) * reach, dy - (p + q - 1) * reach];

  // The diamond: its edges are the paths of light.
  const corners = [[dx, dy + reach], [dx + reach, dy], [dx, dy - reach], [dx - reach, dy]];
  polyline(ctx, corners, palette.css('dim', 0.9), 1.2, true);
  dot(ctx, dx, dy + reach, 2.5, ink(0.7));
  dot(ctx, dx, dy - reach, 2.5, ink(0.7));

  // How visible each event is: it pops in at its moment.
  const shown = EVENTS.map((event) => ease(span(u, event.appears, event.appears + 0.05)) * fade);

  // Links, once both ends exist.
  const linking = ease(span(u, 0.45, 0.6));
  for (const [i, j] of LINKS) {
    const [x1, y1] = place(EVENTS[i]);
    const [x2, y2] = place(EVENTS[j]);
    line(ctx, x1, y1, x2, y2, palette.css('accent', 0.4 * linking * shown[i] * shown[j]), 1);
  }

  // The longest chain lights up from the earliest event to the latest.
  const climbing = span(u, 0.62, 0.88) * (CHAIN.length - 1);
  glow(ctx, palette.alt.css('strong'), 10);
  for (let k = 0; k < CHAIN.length - 1; k += 1) {
    const part = ease(span(climbing, k, k + 1)) * fade;
    if (part <= 0) break;
    const [x1, y1] = place(EVENTS[CHAIN[k]]);
    const [x2, y2] = place(EVENTS[CHAIN[k + 1]]);
    line(ctx, x1, y1, lerp(x1, x2, part), lerp(y1, y2, part), palette.alt.css('accent'), 2.2);
  }
  noGlow(ctx);

  // The events themselves.
  EVENTS.forEach((event, i) => {
    if (shown[i] <= 0) return;
    const [x, y] = place(event);
    const onChain = CHAIN.indexOf(i);
    const lit = onChain >= 0 && climbing >= onChain ? fade : 0;
    dot(ctx, x, y, (2.4 + 1.6 * lit) * shown[i], lit ? ink(0.95) : palette.css('accent', 0.9));
  });

  // The milestone ladder: outlined rungs, a light scanning to and fro.
  const scan = (0.5 + 0.5 * Math.sin(t * 0.7)) * (RUNGS - 1);
  const rungWidth = wide ? Math.min(w * 0.16, 54) : Math.min((w * 0.84) / RUNGS - 8, 54);
  const rungHeight = wide ? Math.min((h * 0.84) / RUNGS - 6, 18) : Math.min(h * 0.07, 18);
  /** Centre of rung i (0 = first milestone). */
  const rung = (i) => {
    const s = RUNGS > 1 ? i / (RUNGS - 1) : 0;
    return wide ? [w * 0.84, lerp(h * 0.86, h * 0.14, s)] : [lerp(w * 0.12, w * 0.88, s), h * 0.92];
  };
  const [firstX, firstY] = rung(0);
  const [lastX, lastY] = rung(RUNGS - 1);
  line(ctx, firstX, firstY, lastX, lastY, palette.css('dim', 0.7), 1.2); // the rail
  for (let i = 0; i < RUNGS; i += 1) {
    const [x, y] = rung(i);
    const near = Math.max(0, 1 - Math.abs(i - scan));
    box(ctx, x, y, rungWidth, rungHeight, {
      fill: 'rgb(8 6 24 / 0.9)',
      stroke: palette.css('accent', 0.3 + 0.6 * near),
      width: 1.4,
      radius: 4,
    });
  }
}
