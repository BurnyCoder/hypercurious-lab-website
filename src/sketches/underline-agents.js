// src/sketches/underline-agents.js — backdrop for "Auto fact checker of websites apps".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, as a loop: a page of text in which one sentence gets
// underlined -> an agent fans out to three tools (search, fetch, sandbox) and
// the answers come back -> a verdict tag snaps onto the sentence (confirmed
// and corrected alternate from loop to loop).
import { cycle, span, ease, bump, box, line, dot, ring, arrow, packet, check, cross, label, ink, glow, noGlow } from './kit.js';

const TOOLS = ['search', 'fetch', 'sandbox'];

/** A small icon for each tool, centred on (x, y). */
function toolIcon(ctx, tool, x, y, s, color) {
  if (tool === 'search') {
    // Magnifying glass.
    ring(ctx, x - s * 0.1, y - s * 0.1, s * 0.3, color, 1.6);
    line(ctx, x + s * 0.12, y + s * 0.12, x + s * 0.4, y + s * 0.4, color, 1.8);
  } else if (tool === 'fetch') {
    // A page with a downward arrow.
    box(ctx, x, y, s * 0.6, s * 0.76, { stroke: color, radius: 2, width: 1.4 });
    arrow(ctx, x, y - s * 0.2, x, y + s * 0.22, color, { head: 4, width: 1.4 });
  } else {
    // Sandbox: a box with a prompt mark inside.
    box(ctx, x, y, s * 0.8, s * 0.62, { stroke: color, radius: 2, width: 1.4 });
    line(ctx, x - s * 0.22, y - s * 0.1, x - s * 0.06, y, color, 1.4);
    line(ctx, x - s * 0.06, y, x - s * 0.22, y + s * 0.1, color, 1.4);
    line(ctx, x + s * 0.02, y + s * 0.12, x + s * 0.2, y + s * 0.12, color, 1.4);
  }
}

export function draw(ctx, t, w, h, palette) {
  const period = 9;
  const u = cycle(t, period);
  const confirmed = Math.floor(t / period) % 2 === 0; // verdict alternates each loop
  const horizontal = w >= h * 1.3;

  // Page on one side, agent and tools on the other.
  const page = horizontal ? { x: w * 0.22, y: h * 0.5, w: w * 0.36, h: h * 0.78 } : { x: w * 0.5, y: h * 0.2, w: w * 0.82, h: h * 0.3 };
  const agent = horizontal ? [w * 0.56, h * 0.5] : [w * 0.5, h * 0.52];
  const toolAt = (i) => (horizontal ? [w * 0.86, h * (0.2 + i * 0.3)] : [w * (0.2 + i * 0.3), h * 0.82]);

  // The page: lines of text; the third line is the claim under inspection.
  box(ctx, page.x, page.y, page.w, page.h, { fill: ink(0.05), stroke: ink(0.4), radius: 5 });
  const lines = 6;
  const claimLine = 2;
  let claimY = page.y;
  for (let i = 0; i < lines; i += 1) {
    const y = page.y - page.h * 0.36 + (i / (lines - 1)) * page.h * 0.72;
    if (i === claimLine) claimY = y;
    line(ctx, page.x - page.w * 0.4, y, page.x + page.w * (0.36 - (i % 3) * 0.1), y, ink(i === claimLine ? 0.9 : 0.42), 1.8);
  }
  // Wavy underline drawn across the claim.
  const underline = ease(span(u, 0.03, 0.16));
  const left = page.x - page.w * 0.4;
  const length = page.w * 0.66 * underline;
  ctx.strokeStyle = palette.alt.css('accent');
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 0; x <= length; x += 3) {
    const y = claimY + 5 + Math.sin(x * 0.55) * 1.6;
    if (x === 0) ctx.moveTo(left + x, y);
    else ctx.lineTo(left + x, y);
  }
  ctx.stroke();

  // Claim -> agent.
  const claimEnd = [page.x + page.w * 0.3, claimY];
  arrow(ctx, claimEnd[0], claimEnd[1], agent[0], agent[1], palette.css('dim', 0.9), { head: 5 });
  packet(ctx, claimEnd[0], claimEnd[1], agent[0], agent[1], span(u, 0.14, 0.26), palette.css('accent'));

  // Agent -> tools and back.
  TOOLS.forEach((tool, i) => {
    const [tx, ty] = toolAt(i);
    const busy = bump(u, 0.26 + i * 0.05, 0.62 + i * 0.05);
    line(ctx, agent[0], agent[1], tx, ty, palette.css('dim', 0.75), 1.2);
    packet(ctx, agent[0], agent[1], tx, ty, span(u, 0.26 + i * 0.05, 0.4 + i * 0.05), palette.css('accent'));
    packet(ctx, tx, ty, agent[0], agent[1], span(u, 0.46 + i * 0.05, 0.62 + i * 0.05), ink(0.95));
    const s = Math.min(w, h) * 0.13;
    glow(ctx, palette.css('strong'), 10 * busy);
    toolIcon(ctx, tool, tx, ty, s, palette.css('accent', 0.6 + 0.4 * busy));
    noGlow(ctx);
    if (s > 26) label(ctx, tool, tx, ty + s * 0.66, ink(0.55), 8.5);
  });

  // The agent: a node that pulses while it works.
  const working = bump(u, 0.24, 0.72);
  glow(ctx, palette.css('strong'), 8 + 12 * working);
  dot(ctx, agent[0], agent[1], 8 + 2 * working, palette.css('accent'));
  noGlow(ctx);
  ring(ctx, agent[0], agent[1], 14 + 4 * working, palette.css('accent', 0.4), 1.2);

  // Verdict tag returns to the claim.
  const verdict = ease(span(u, 0.7, 0.82)) * (1 - ease(span(u, 0.95, 1)));
  packet(ctx, agent[0], agent[1], claimEnd[0], claimEnd[1], span(u, 0.66, 0.76), ink(0.95));
  if (verdict > 0.01) {
    const tagColor = confirmed ? palette.css('accent') : palette.alt.css('accent');
    const tagX = page.x + page.w * 0.36;
    glow(ctx, tagColor, 10);
    dot(ctx, tagX, claimY, 8 * verdict, tagColor);
    noGlow(ctx);
    if (verdict > 0.6) {
      if (confirmed) check(ctx, tagX, claimY, 8, '#06040f', 2);
      else cross(ctx, tagX, claimY, 7, '#06040f', 2);
    }
  }
}
