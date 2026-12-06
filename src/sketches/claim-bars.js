// src/sketches/claim-bars.js — backdrop for "Auto but actually fact checker evaluator".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, as a loop: a block of text -> it splits into separate claims
// -> each claim gets a score bar that fills to its own level (the levels are
// arbitrary, for illustration) -> an arrow loops back to the text: the
// corrected text can be checked again.
import { cycle, span, ease, lerp, box, line, bar, arrow, packet, ink, glow, noGlow } from './kit.js';

const CLAIMS = 4;
/** Illustrative fill levels of the four bars (not data). */
const LEVELS = [0.9, 0.35, 0.7, 0.55];

export function draw(ctx, t, w, h, palette) {
  const u = cycle(t, 9);
  const horizontal = w >= h * 1.3;
  // Text block on one side, claims with bars on the other.
  const text = horizontal ? { x: w * 0.2, y: h * 0.5, w: w * 0.3, h: h * 0.7 } : { x: w * 0.5, y: h * 0.16, w: w * 0.78, h: h * 0.2 };
  const list = horizontal ? { x: w * 0.44, y: h * 0.14, w: w * 0.5, h: h * 0.72 } : { x: w * 0.1, y: h * 0.4, w: w * 0.8, h: h * 0.5 };

  // The text block: lines, grouped into four "sentences" that light up in turn.
  box(ctx, text.x, text.y, text.w, text.h, { fill: ink(0.05), stroke: ink(0.4), radius: 5 });
  const split = span(u, 0.05, 0.3);
  const lines = 8;
  for (let i = 0; i < lines; i += 1) {
    const claim = Math.floor((i / lines) * CLAIMS);
    const lit = ease(span(split, claim / CLAIMS, (claim + 0.6) / CLAIMS));
    const y = text.y - text.h * 0.38 + (i / (lines - 1)) * text.h * 0.76;
    const length = text.w * (0.78 - (i % 2) * 0.2);
    line(ctx, text.x - text.w * 0.4, y, text.x - text.w * 0.4 + length, y, lit > 0.05 ? palette.css('accent', 0.5 + 0.5 * lit) : ink(0.45), 1.8);
  }

  // Claims: a chip (the claim) and a bar (its score) per row.
  const rowHeight = list.h / CLAIMS;
  for (let i = 0; i < CLAIMS; i += 1) {
    const y = list.y + rowHeight * (i + 0.5);
    const appear = ease(span(u, 0.12 + i * 0.06, 0.24 + i * 0.06));
    const chipW = list.w * 0.3;
    // The chip flies out of the text block into its row.
    const chipX = lerp(text.x, list.x + chipW / 2, appear);
    const chipY = lerp(text.y, y, appear);
    box(ctx, chipX, chipY, chipW, Math.min(rowHeight * 0.5, 16), { fill: palette.css('deep', 0.85), stroke: palette.css('accent', appear), radius: 8, width: 1.3 });
    line(ctx, chipX - chipW * 0.3, chipY, chipX + chipW * 0.26, chipY, ink(0.7 * appear), 1.6);

    // The bar fills to its level; low scores take the contrasting colour.
    const filled = ease(span(u, 0.36 + i * 0.07, 0.56 + i * 0.07)) * LEVELS[i];
    const color = LEVELS[i] < 0.5 ? palette.alt.css('accent') : palette.css('accent');
    const barX = list.x + chipW + 10;
    const barW = list.w - chipW - 10;
    glow(ctx, color, 6);
    bar(ctx, barX, y - 4, barW, 8, filled * appear, color);
    noGlow(ctx);
  }

  // Loop back: corrected text returns to be checked again.
  const back = span(u, 0.78, 0.97);
  const from = horizontal ? [list.x + list.w * 0.6, list.y + list.h + 4] : [list.x + list.w, list.y + list.h * 0.5];
  const to = horizontal ? [text.x, text.y + text.h / 2 + 4] : [text.x + text.w / 2 + 2, text.y];
  const bend = horizontal ? Math.min(h * 0.12, 26) : -Math.min(w * 0.1, 30);
  arrow(ctx, from[0], from[1], to[0], to[1], palette.css('dim', 0.9), { bend, head: 5, dash: [4, 5] });
  packet(ctx, from[0], from[1], to[0], to[1], back, ink(0.95), { bend });
}
