// src/sketches/occam-traces.js — backdrop for "Occam's razor reinforcement learning LLM as a judge".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, as a loop: a policy writes a solution trace (a zigzag: one
// kink per step, so a longer solution is a busier line) -> a deterministic
// check stamps it -> a judge fills two bars (upper: is it justified, lower: is
// it simple; the lower one is fuller for a shorter trace) -> a reward flies
// back to the policy. Each round has a trace of a different length. The
// sketch shows the reward design only; it says nothing about what training
// achieved.
import { cycle, span, ease, lerp, stages, dot, box, bar, check, polygon, polyline, arrow, packet, label, ink, glow, noGlow } from './kit.js';

/** How many steps the solution trace has in each round of the loop. */
const STEPS = [9, 4, 7, 3];
const LONGEST = Math.max(...STEPS);
const SHORTEST = Math.min(...STEPS);

export function draw(ctx, t, w, h, palette) {
  const period = 6;
  const u = cycle(t, period);
  // Which round this is (kept non-negative so it can index STEPS).
  const round = ((Math.floor(t / period) % STEPS.length) + STEPS.length) % STEPS.length;
  const steps = STEPS[round];
  const simple = lerp(0.95, 0.2, (steps - SHORTEST) / (LONGEST - SHORTEST)); // shorter trace -> fuller bar

  const flow = stages(w, h, 3);
  const size = Math.min(flow.size, 56);
  /** Centre of stage i, nudged to leave room for the reward arc. */
  const place = (i) => {
    const [x, y] = flow.at(i);
    return flow.horizontal ? [x, y + h * 0.1] : [x - w * 0.1, y];
  };
  const [px, py] = place(0); // policy
  const [gx, gy] = place(1); // check gate
  const [jx, jy] = place(2); // judge
  // Unit vectors: along the flow, and across it.
  const fx = flow.horizontal ? 1 : 0;
  const fy = flow.horizontal ? 0 : 1;
  const ax = fy;
  const ay = fx;
  const fade = 1 - ease(span(u, 0.92, 1)); // everything of this round fades before the next

  // --- The trace: a zigzag from the policy to the check gate ------------------------
  const sx = px + fx * size * 0.55;
  const sy = py + fy * size * 0.55;
  const ex = gx - fx * size * 0.45;
  const ey = gy - fy * size * 0.45;
  const amplitude = size * 0.34;
  /** Position of kink k (0 = at the policy, `steps` = at the gate). */
  const kink = (k) => {
    const s = k / steps;
    const side = k === 0 || k === steps ? 0 : k % 2 ? 1 : -1;
    return [lerp(sx, ex, s) + ax * amplitude * side, lerp(sy, ey, s) + ay * amplitude * side];
  };
  const drawn = ease(span(u, 0.04, 0.36)) * steps; // how many segments have been written
  const points = [];
  for (let k = 0; k <= steps; k += 1) {
    if (k <= drawn) {
      points.push(kink(k));
    } else {
      // The segment being written right now: stop part-way along it.
      const [x0, y0] = kink(k - 1);
      const [x1, y1] = kink(k);
      const part = drawn - (k - 1);
      points.push([lerp(x0, x1, part), lerp(y0, y1, part)]);
      break;
    }
  }
  glow(ctx, palette.css('strong'), 8);
  polyline(ctx, points, palette.css('accent', 0.9 * fade), 1.8);
  noGlow(ctx);
  for (let k = 1; k < steps && k <= drawn; k += 1) {
    const [x, y] = kink(k);
    dot(ctx, x, y, 2.4, ink(0.85 * fade));
  }

  // --- Policy -------------------------------------------------------------------------
  glow(ctx, palette.css('strong'), 8);
  box(ctx, px, py, size * 0.85, size * 0.85, { fill: palette.css('deep', 0.9), stroke: palette.css('accent'), width: 2 });
  noGlow(ctx);

  // --- Check gate: a diamond that gets a tick once the trace arrives ----------------
  const checked = ease(span(u, 0.36, 0.46)) * fade;
  const half = size * 0.4;
  const diamond = [[gx, gy - half], [gx + half, gy], [gx, gy + half], [gx - half, gy]];
  polygon(ctx, diamond, palette.css('deep', 0.9));
  polyline(ctx, diamond, palette.alt.css('accent', 0.5 + 0.5 * checked), 1.8, true);
  if (checked > 0.05) {
    ctx.globalAlpha = checked;
    check(ctx, gx, gy, half * 0.8, ink(0.95), 2.2);
    ctx.globalAlpha = 1;
  }

  // --- Judge: two bars ------------------------------------------------------------------
  arrow(ctx, gx + fx * half * 1.15, gy + fy * half * 1.15, jx - fx * size * 0.55, jy - fy * size * 0.55, palette.css('dim', 0.9), { head: 5 });
  packet(ctx, gx + fx * half * 1.15, gy + fy * half * 1.15, jx - fx * size * 0.55, jy - fy * size * 0.55, span(u, 0.46, 0.58), ink(0.95));
  const judged = ease(span(u, 0.58, 0.72)) * fade;
  box(ctx, jx, jy, size * 0.95, size * 0.85, { fill: palette.css('deep', 0.9), stroke: palette.css('accent'), width: 2 });
  const barWidth = size * 0.66;
  const barHeight = Math.max(3, size * 0.11);
  bar(ctx, jx - barWidth / 2, jy - size * 0.2, barWidth, barHeight, 0.85 * judged, ink(0.9)); // justified
  bar(ctx, jx - barWidth / 2, jy + size * 0.09, barWidth, barHeight, simple * judged, palette.alt.css('accent')); // simple

  // --- Reward: back to the policy -----------------------------------------------------
  const lift = flow.horizontal ? size * 0.46 : 0; // start and end above the boxes when the flow is horizontal
  const side = flow.horizontal ? 0 : size * 0.5; // ... or beside them when it is vertical
  // The path runs judge -> policy; a positive bend bows it up (horizontal flow) or to the right (vertical flow).
  const bend = flow.horizontal ? h * 0.3 : w * 0.26;
  arrow(ctx, jx + side, jy - lift, px + side, py - lift, palette.css('accent', 0.7), { bend, head: 6, width: 1.6 });
  packet(ctx, jx + side, jy - lift, px + side, py - lift, ease(span(u, 0.74, 0.94)), palette.css('accent'), {
    bend,
    radius: lerp(2.6, 5.6, simple), // a simpler solution earns a bigger reward
  });

  // Names of the parts.
  const names = [['policy', px, py], ['check', gx, gy], ['judge', jx, jy]];
  for (const [name, x, y] of names) {
    if (flow.horizontal) label(ctx, name, x, y + size * 0.72, ink(0.6), 8.5);
    else label(ctx, name, x - size * 0.62, y, ink(0.6), 8.5, 'right');
  }
}
