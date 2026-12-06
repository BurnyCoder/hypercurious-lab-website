// src/sketches/deep-work-eye.js — backdrop for "Deep work monitor: Jarvis Waifu Supervisor".
//
// Global context: one of the 20 backdrop sketches (see kit.js for the shared
// contract: draw(ctx, t, w, h, palette) paints one frame, schematic only).
//
// What it shows, as a loop: a screen frame and a webcam frame are captured ->
// a vision "eye" looks at them -> a verdict badge appears (on task / off task,
// alternating) together with a speech waveform; a shield below bounces away
// little blocked windows.
import { TAU, cycle, span, ease, bump, stages, box, line, dot, ring, arrow, packet, check, cross, ink, glow, noGlow } from './kit.js';

export function draw(ctx, t, w, h, palette) {
  const period = 7;
  const u = cycle(t, period);
  const onTask = Math.floor(t / period) % 2 === 0; // verdict alternates each loop
  const flow = stages(w, h, 3);
  const [ax, ay] = flow.at(0);
  const [bx, by] = flow.at(1);
  const [cx, cy] = flow.at(2);
  const size = flow.size;
  // Unit vector along the flow, and across it.
  const dx = flow.horizontal ? 1 : 0;
  const dy = flow.horizontal ? 0 : 1;

  // 1. Captured frames: a screen (with lines of content) and a webcam (a face).
  const frameW = size * 0.62;
  const frameH = size * 0.42;
  const apart = size * 0.3;
  const screen = [ax - dy * apart * 1.25, ay - dx * apart];
  const cam = [ax + dy * apart * 1.25, ay + dx * apart];
  const flash = bump(u, 0, 0.12); // shutter flash at the start of each loop
  box(ctx, screen[0], screen[1], frameW, frameH, { fill: ink(0.05 + 0.25 * flash), stroke: palette.css('accent', 0.9), radius: 4 });
  for (let i = -1; i <= 1; i += 1) line(ctx, screen[0] - frameW * 0.34, screen[1] + i * frameH * 0.24, screen[0] + frameW * (0.3 - Math.abs(i) * 0.12), screen[1] + i * frameH * 0.24, ink(0.6), 1.5);
  box(ctx, cam[0], cam[1], frameW, frameH, { fill: ink(0.05 + 0.25 * flash), stroke: palette.css('accent', 0.9), radius: 4 });
  dot(ctx, cam[0], cam[1] - frameH * 0.08, frameH * 0.17, ink(0.7)); // head
  ring(ctx, cam[0], cam[1] + frameH * 0.42, frameH * 0.3, ink(0.7), 1.5, Math.PI * 1.15, Math.PI * 1.85); // shoulders

  // 2. The eye: an almond outline with an iris that scans to and fro.
  const eyeW = size * 0.5;
  const eyeH = size * 0.26;
  const looking = span(u, 0.15, 0.55);
  ctx.strokeStyle = palette.css('accent');
  ctx.lineWidth = 2;
  glow(ctx, palette.css('strong'), 10);
  ctx.beginPath();
  ctx.moveTo(bx - eyeW, by);
  ctx.quadraticCurveTo(bx, by - eyeH * 2, bx + eyeW, by); // upper lid
  ctx.quadraticCurveTo(bx, by + eyeH * 2, bx - eyeW, by); // lower lid
  ctx.stroke();
  noGlow(ctx);
  const irisX = bx + Math.sin(looking * TAU * 1.5) * eyeW * 0.38;
  dot(ctx, irisX, by, eyeH * 0.62, palette.css('strong', 0.9));
  dot(ctx, irisX, by, eyeH * 0.28, '#06040f');

  // Frames -> eye -> verdict.
  const reach = size * 0.56;
  arrow(ctx, ax + dx * reach, ay + dy * reach, bx - dx * (eyeW + 8) - 0, by - dy * (eyeH + 12), palette.css('dim', 0.9), { head: 5 });
  arrow(ctx, bx + dx * (eyeW + 8), by + dy * (eyeH + 12), cx - dx * reach * 0.8, cy - dy * reach * 0.8, palette.css('dim', 0.9), { head: 5 });
  packet(ctx, ax + dx * reach, ay + dy * reach, bx - dx * (eyeW + 8), by - dy * (eyeH + 12), span(u, 0.06, 0.2), palette.css('accent'));
  packet(ctx, bx + dx * (eyeW + 8), by + dy * (eyeH + 12), cx - dx * reach * 0.8, cy - dy * reach * 0.8, span(u, 0.52, 0.64), palette.css('accent'));

  // 3. Verdict badge and speech waveform.
  const shown = ease(span(u, 0.62, 0.7)) * (1 - ease(span(u, 0.95, 1)));
  const verdictColor = onTask ? palette.css('accent') : palette.alt.css('accent');
  const badge = [cx - dy * size * 0.3, cy - dx * size * 0.22];
  glow(ctx, verdictColor, 12 * shown);
  dot(ctx, badge[0], badge[1], size * 0.17 * shown, verdictColor);
  noGlow(ctx);
  if (shown > 0.6) {
    if (onTask) check(ctx, badge[0], badge[1], size * 0.16, '#06040f', 2.4);
    else cross(ctx, badge[0], badge[1], size * 0.15, '#06040f', 2.4);
  }
  // Speech: bars whose heights ripple while the voice is "speaking".
  const voice = [cx + dy * size * 0.3, cy + dx * size * 0.24];
  for (let i = -4; i <= 4; i += 1) {
    const height = (0.15 + 0.85 * Math.abs(Math.sin(t * 7 + i * 0.9))) * size * 0.16 * shown + 1.5;
    line(ctx, voice[0] + i * size * 0.045, voice[1] - height, voice[0] + i * size * 0.045, voice[1] + height, verdictColor, 2);
  }

  // Shield: blocked windows fly in and bounce off. Placed in a free corner.
  const shield = flow.horizontal ? [bx, h * 0.9] : [w * 0.84, by + size * 0.75];
  const s = size * 0.13;
  ctx.strokeStyle = palette.alt.css('accent', 0.9);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(shield[0], shield[1] - s);
  ctx.lineTo(shield[0] + s, shield[1] - s * 0.6);
  ctx.quadraticCurveTo(shield[0] + s, shield[1] + s * 0.7, shield[0], shield[1] + s * 1.2);
  ctx.quadraticCurveTo(shield[0] - s, shield[1] + s * 0.7, shield[0] - s, shield[1] - s * 0.6);
  ctx.closePath();
  ctx.stroke();
  for (let i = 0; i < 2; i += 1) {
    // Each window approaches, touches the shield, and bounces back out.
    const beat = cycle(t + i * 1.6, 3.2);
    const distance = s * (1.6 + 3.2 * Math.abs(beat * 2 - 1));
    const side = i ? 1 : -1;
    box(ctx, shield[0] + side * distance, shield[1] - s * 0.1 + Math.sin(beat * TAU) * 3, s * 0.7, s * 0.55, { stroke: ink(0.6), radius: 2, width: 1.2 });
  }
}
