// src/robots/behaviours.js — where each robot wants to be.
//
// Global context: a behaviour answers one question: "at time t, where is this
// robot's target position?". The fleet (src/robots/fleet.js) then flies the
// robot toward that target with a soft lag, which is what makes the motion
// look alive. Behaviours are pure functions of time, their own parameters and
// a description of the camera, so they can be unit-tested without a browser.
//
// Local explanation: every behaviour writes its answer into `out` (an [x, y, z]
// array) instead of returning a new array, so nothing is allocated per frame.
//
// The `view` object describes the camera for the current frame:
//   { position, right, up, forward: [x, y, z] unit vectors and position,
//     tanHalfFov: tan(vertical field of view / 2), aspect: width / height,
//     ringAngle: ring angle (radians) the camera is flying past,
//     focus: null | { left, right, top, bottom } of the platform in view, in
//            normalised device coordinates (-1..1, +y up) }
import { RING_RADIUS } from '../scene/cameraPath.js';
import { BEAM_SPEED } from '../scene/beams.js';

const TAU = Math.PI * 2;

/**
 * World position of a point given in screen terms: normalised device
 * coordinates (x, y in -1..1) at a distance `depth` in front of the camera.
 * This is the inverse of a perspective projection for a known depth.
 */
export function screenToWorld(out, view, ndcX, ndcY, depth) {
  const across = ndcX * depth * view.tanHalfFov * view.aspect; // offset along the camera's right axis
  const upward = ndcY * depth * view.tanHalfFov; // offset along the camera's up axis
  for (let i = 0; i < 3; i += 1) {
    out[i] = view.position[i] + view.forward[i] * depth + view.right[i] * across + view.up[i] * upward;
  }
  return out;
}

/**
 * Patrol: corkscrew around the collider ring a little ahead of the camera,
 * wandering back and forth along it.
 * @param {object} p - { ahead, sway, swaySpeed, wind, spread, phase }
 */
export function patrol(out, t, p, view) {
  const angle = view.ringAngle + p.ahead + Math.sin(t * p.swaySpeed + p.phase) * p.sway;
  const around = t * p.wind + p.phase; // position on the circle around the pipe
  const radius = RING_RADIUS + Math.cos(around) * p.spread;
  out[0] = Math.cos(angle) * radius;
  out[1] = Math.sin(around) * p.spread;
  out[2] = Math.sin(angle) * radius;
  return out;
}

/**
 * Surf: ride just above one beam, keeping pace with its bunches.
 * @param {object} p - { lap (0..1 starting point), direction (+1/-1), height }
 */
export function surf(out, t, p) {
  const angle = (p.lap + p.direction * t * BEAM_SPEED) * TAU;
  out[0] = Math.cos(angle) * RING_RADIUS;
  out[1] = p.height + Math.sin(t * 2.3 + p.lap * 9) * 0.5; // skims up and down
  out[2] = Math.sin(angle) * RING_RADIUS;
  return out;
}

/**
 * Orbit: circle the galaxy above its disc.
 * @param {object} p - { radius, speed (rad/s), height, phase }
 */
export function orbit(out, t, p) {
  const angle = p.phase + t * p.speed;
  out[0] = Math.cos(angle) * p.radius;
  out[1] = p.height + Math.sin(t * 0.3 + p.phase) * 4;
  out[2] = Math.sin(angle) * p.radius;
  return out;
}

/**
 * Escort: hover in the visitor's view, off to one side, drifting slowly.
 * @param {object} p - { side (+1 right / -1 left), x, y (resting NDC position), depth, phase }
 */
export function escort(out, t, p, view) {
  const ndcX = p.side * (p.x + 0.09 * Math.sin(t * 0.21 + p.phase));
  const ndcY = p.y + 0.22 * Math.sin(t * 0.17 + p.phase * 1.7);
  const depth = p.depth * (1 + 0.12 * Math.sin(t * 0.13 + p.phase * 2.3));
  return screenToWorld(out, view, ndcX, ndcY, depth);
}

/**
 * Where the probe should hover to inspect the platform in view: beside it,
 * in whichever side margin is wider, gliding up and down its height. With no
 * margin to speak of (a phone), it hovers just above the platform instead.
 * @param {{left:number,right:number,top:number,bottom:number}} focus - platform box in NDC
 * @param {number} t - seconds
 * @returns {{x:number, y:number, edgeX:number, above:boolean}} NDC hover point, the
 *   platform edge it faces, and whether it hovers above rather than beside
 */
export function probeStation(focus, t) {
  const leftMargin = focus.left + 1;
  const rightMargin = 1 - focus.right;
  const useLeft = leftMargin >= rightMargin;
  const margin = Math.max(leftMargin, rightMargin);
  const edgeX = useLeft ? focus.left : focus.right;
  const top = Math.min(focus.top, 0.8);
  const bottom = Math.max(focus.bottom, -0.8);
  if (margin < 0.16) {
    // No room beside the platform: sit above its top edge.
    return { x: 0.55 * Math.sin(t * 0.4), y: Math.min(0.86, focus.top + 0.14), edgeX, above: true };
  }
  const middle = (top + bottom) / 2;
  const half = Math.max(0, (top - bottom) / 2 - 0.1);
  return {
    x: edgeX + (useLeft ? -1 : 1) * margin * 0.55, // a little past the middle of the margin
    y: middle + Math.sin(t * 0.55) * half,
    edgeX,
    above: false,
  };
}

/**
 * Probe: inspect the platform in view if there is one, otherwise escort.
 * @param {object} p - escort parameters plus { depth }
 */
export function probe(out, t, p, view) {
  if (!view.focus) return escort(out, t, p, view);
  const station = probeStation(view.focus, t);
  return screenToWorld(out, view, station.x, station.y, p.depth);
}

/** Behaviours by name, as used in the fleet roster. */
export const BEHAVIOURS = { patrol, surf, orbit, escort, probe };
