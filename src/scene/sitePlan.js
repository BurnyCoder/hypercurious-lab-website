// src/scene/sitePlan.js — the collider's magnet slots, and the plan of its construction site.
//
// Global context: the artwork shows AI robots building the collider. Most of
// the ring is finished; on one stretch the last magnets are still missing, and
// robots fit them in while the visitor watches: a carrier fetches a magnet from
// a depot beside the ring and lowers it into the next open slot, a welder then
// welds its joints. This file is the plan they all follow. The scene draws from
// it (src/scene/construction.js, src/scene/collider.js) and the robots fly by
// it (src/robots/behaviours.js), so what is drawn and where the robots are
// cannot drift apart.
//
// Local explanation: everything here is a pure function of animation time on
// plain arrays, like src/scene/cameraPath.js, so it is tested without WebGL.
// No magnet is ever taken out again: time only moves the site forward, and a
// stopped clock (pause, reduced motion) leaves a still picture of work in
// progress. A reload starts the site again.
//
// What is taken from a real machine: the Large Hadron Collider is a ring of
// magnets, most of which bend the beam while others focus it.
// Source: https://home.cern/science/accelerators/large-hadron-collider
// How the robots carry the magnets in and weld them is imagined for the artwork.
import { RING_RADIUS, STATIONS, stationAngle } from './cameraPath.js';

const TAU = Math.PI * 2;

/** Number of magnet slots around the ring. */
export const MAGNETS = 168;
/**
 * A magnet's measures in world units: its tube, and the collars (rings of
 * radius `collarRadius`, `collarTube` thick) at `collarAt` either way along it.
 */
export const MAGNET = { length: 3.3, radius: 1.5, collarAt: 1.65, collarRadius: 1.62, collarTube: 0.13 };
/**
 * How far from the beam a weld is seen: the seam just outside the collars of
 * the two magnets that meet at a joint. A little clear of them, or the glow of
 * the weld would be drawn inside the collars and hidden.
 */
export const SEAM = MAGNET.collarRadius + MAGNET.collarTube + 0.07;
/** Ring angle (radians) of magnet slot `slot`; slots count from 0 and may be fractional. */
export const magnetAngle = (slot) => (slot / MAGNETS) * TAU;
/** The magnet slot (fractional, 0..MAGNETS) at ring angle `angle`. */
export const slotOfAngle = (angle) => ((((angle / TAU) * MAGNETS) % MAGNETS) + MAGNETS) % MAGNETS;

/** Stations (1-based platform numbers) that have a detector: four, a quarter turn apart. */
export const DETECTOR_STATIONS = [1, 6, 11, 16];
/** Half the length of a detector along the beam, in magnet slots (its end caps sit 4.9 units from its middle). */
const DETECTOR_HALF_SLOTS = (4.9 / (TAU * RING_RADIUS)) * MAGNETS;

/**
 * The slots that are still open when the page loads, in the order they are
 * filled. They lie on the stretch between the last station and the first: the
 * lap never flies through it, and it faces the camera in the opening shot, from
 * the last platform and in the closing shot.
 */
export const SITE_SLOTS = [25, 26, 27, 28, 29, 30];

/** Seconds of animation time one magnet takes, from the depot to its last weld. */
export const CYCLE = 75;
/** Where a cycle's stages end, as fractions of it: the magnet is flown over, lowered in, and welded. */
const DELIVERED = 0.42;
const LOWERED = 0.55;
/** The clock starts here, so the first magnet is just about to be lowered when the page opens. */
const HEAD_START = CYCLE * DELIVERED;

/** How far above its slot a magnet hovers before it is lowered, and how high the carrier's flight arcs. */
const HOVER = 8;
const ARC = 5;
/**
 * How far below a hook the middle of a hanging magnet is: its radius, and room
 * for the two slings that run from the hook to the magnet's ends.
 */
export const GRIP = MAGNET.radius + 1.2;
/** The depot: a rack of spare magnets inside the ring, beside the site. */
export const DEPOT = { angle: magnetAngle(27.5), radius: 104, height: 7 };
/** Spacing of the rack's places along the ring and across it. */
const RACK = { along: 4.3, across: 3.9, columns: 3 };

/** Smooth ease in and out on 0..1. Source: https://en.wikipedia.org/wiki/Smoothstep */
const ease = (x) => x * x * (3 - 2 * x);
/** The fractional part of a number. */
const fract = (x) => x - Math.floor(x);

/**
 * The state of the site at a time.
 * @param {number} time - animation time in seconds
 * @param {object} [out] - written into and returned
 * @returns {{index:number, stage:'deliver'|'lower'|'weld'|'done', progress:number, placed:number, since:number}}
 *   `index`: which of SITE_SLOTS is being worked on (their number once all are
 *   in); `progress`: 0..1 through the stage; `placed`: how many magnets are in
 *   their slots; `since`: seconds since the last magnet's last weld (0 before).
 */
export function siteState(time, out = {}) {
  const clock = Math.max(0, time) + HEAD_START;
  const index = Math.floor(clock / CYCLE);
  out.since = 0;
  if (index >= SITE_SLOTS.length) {
    out.index = SITE_SLOTS.length;
    out.stage = 'done';
    out.progress = 1;
    out.placed = SITE_SLOTS.length;
    out.since = clock - SITE_SLOTS.length * CYCLE;
    return out;
  }
  const part = clock / CYCLE - index; // 0..1 through this magnet's cycle
  out.index = index;
  if (part < DELIVERED) {
    out.stage = 'deliver';
    out.progress = part / DELIVERED;
  } else if (part < LOWERED) {
    out.stage = 'lower';
    out.progress = (part - DELIVERED) / (LOWERED - DELIVERED);
  } else {
    out.stage = 'weld';
    out.progress = (part - LOWERED) / (1 - LOWERED);
  }
  // A magnet counts as placed once it has been lowered all the way.
  out.placed = index + (out.stage === 'weld' ? 1 : 0);
  return out;
}

/** The middle of magnet slot `slot` (may be fractional): a point on the beam pipe. */
export function slotCentre(out, slot) {
  const angle = magnetAngle(slot);
  out[0] = Math.cos(angle) * RING_RADIUS;
  out[1] = 0;
  out[2] = Math.sin(angle) * RING_RADIUS;
  return out;
}

/** Where spare magnet `index` (an index into SITE_SLOTS) waits in the depot's rack. */
export function depotPlace(out, index) {
  const along = ((index % RACK.columns) - (RACK.columns - 1) / 2) * RACK.along; // along the ring
  const radius = DEPOT.radius + (0.5 - Math.floor(index / RACK.columns)) * RACK.across; // the first row is nearer the ring
  const cos = Math.cos(DEPOT.angle);
  const sin = Math.sin(DEPOT.angle);
  out[0] = cos * radius - sin * along;
  out[1] = DEPOT.height;
  out[2] = sin * radius + cos * along;
  return out;
}

/** Scratch values for carriedPoint() (nothing is allocated per frame). */
const state = {};
const from = [0, 0, 0];
const to = [0, 0, 0];

/** Fly from `from` to `to` along an arc: straight up first, level in the middle, straight down at the end. */
function arc(out, progress) {
  const along = ease(progress);
  for (let i = 0; i < 3; i += 1) out[i] = from[i] + (to[i] - from[i]) * along;
  out[1] += Math.sin(progress * Math.PI) * ARC;
  return out;
}

/**
 * Where the carrier holds its load at a time: the middle of the magnet it is
 * carrying, or of the grip where a magnet would hang while it flies empty.
 *   deliver  from the magnet's place in the rack to a point above its slot
 *   lower    straight down into the slot
 *   weld     back to the rack, onto the next magnet (above the rack after the last)
 *   done     resting above the rack
 */
export function carriedPoint(out, time) {
  const { index, stage, progress, since } = siteState(time, state);
  if (stage === 'done') {
    depotPlace(out, 1); // the middle of the first row
    out[1] += ARC + 0.4 * Math.min(1, since / 5) * Math.sin(since * 0.7); // a slow bob that sets in gently
    return out;
  }
  slotCentre(to, SITE_SLOTS[index]);
  if (stage === 'lower') {
    out[0] = to[0];
    out[1] = HOVER * (1 - ease(progress));
    out[2] = to[2];
    return out;
  }
  if (stage === 'deliver') {
    depotPlace(from, index);
    to[1] = HOVER;
    return arc(out, progress);
  }
  // weld: the magnet stays; the carrier flies back in the first 70 % of the stage and waits.
  from[0] = to[0];
  from[1] = 0;
  from[2] = to[2];
  if (index + 1 < SITE_SLOTS.length) depotPlace(to, index + 1);
  else {
    depotPlace(to, 1);
    to[1] += ARC;
  }
  return arc(out, Math.min(1, progress / 0.7));
}

/**
 * A point at a joint of the ring: `reach` world units from the beam, in the
 * direction `tilt` radians above straight outward. `joint` is a (fractional)
 * slot; the joint between slots s and s + 1 is at s + 0.5.
 */
export function jointPoint(out, joint, tilt, reach) {
  const angle = magnetAngle(joint);
  const radius = RING_RADIUS + Math.cos(tilt) * reach;
  out[0] = Math.cos(angle) * radius;
  out[1] = Math.sin(tilt) * reach;
  out[2] = Math.sin(angle) * radius;
  return out;
}

/** True if slot `slot` (whole, any sign) is one of the site's and has no magnet yet when `placed` are in. */
function isOpen(slot, placed) {
  const index = SITE_SLOTS.indexOf(((slot % MAGNETS) + MAGNETS) % MAGNETS);
  return index >= placed; // -1 (not a site slot) is never >= placed
}

/** True if the joint lies inside a detector, where a robot has no room to work. */
function inDetector(joint, stations) {
  return DETECTOR_STATIONS.some((station) => {
    const away = Math.abs(slotOfAngle(stationAngle(station, stations)) - slotOfAngle(magnetAngle(joint)));
    return Math.min(away, MAGNETS - away) < DETECTOR_HALF_SLOTS + 1; // + 1: room for the robot itself
  });
}

/**
 * Can a welder work on this joint? Not inside a detector, and not where a
 * magnet on either side of the joint is still missing.
 * @param {number} joint - a slot plus one half
 * @param {number} placed - magnets already in the site's slots
 * @param {number} [stations=STATIONS]
 */
export function weldable(joint, placed, stations = STATIONS) {
  return !isOpen(Math.floor(joint), placed) && !isOpen(Math.ceil(joint), placed) && !inDetector(joint, stations);
}

/** A whole number scrambled into another, for a hop pattern that does not look regular. */
const scramble = (n) => Math.abs(Math.floor(Math.sin(n * 12.9898) * 43758.5453));

/**
 * What a welder is doing at a time: which joint it is at, and whether its torch is lit.
 *
 * The site's welder follows the timetable: while a magnet is being welded it
 * does the joint at one end, then the one at the other; while the next magnet
 * is on its way it waits one joint back, out of the way of the magnet coming
 * down, with the torch out; when the ring is closed it goes over the site's
 * joints again, one after another.
 *
 * A roaming welder (`params.roam`) maintains the finished ring: it hops between
 * joints on the stretch ahead of the camera, staying `dwell` seconds at each,
 * and lights its torch once it has had time to get there.
 * @param {object} task - written into and returned: { joint, on }
 * @param {number} time - animation time in seconds
 * @param {object} params - { roam?, ahead, span, dwell, phase }
 * @param {{ringAngle:number}} view - see src/robots/behaviours.js
 */
export function weldTask(task, time, params, view) {
  const { index, stage, progress, placed, since } = siteState(time, state);
  if (params.roam) {
    const visit = time / params.dwell + params.phase;
    // The first joint of its stretch, then a hop of up to `span` joints further on.
    let joint = Math.ceil(slotOfAngle(view.ringAngle + params.ahead)) + (scramble(Math.floor(visit)) % params.span) + 0.5;
    // Never at an open slot or inside a detector: move on to the next joint that can be welded.
    for (let tries = 0; tries < MAGNETS && !weldable(joint, placed); tries += 1) joint += 1;
    task.joint = joint % MAGNETS;
    task.on = fract(visit) > 0.3;
    return task;
  }
  const slot = SITE_SLOTS[Math.min(index, SITE_SLOTS.length - 1)];
  if (stage === 'weld') {
    task.joint = slot + (progress < 0.5 ? -0.5 : 0.5);
    task.on = true;
  } else if (stage === 'done') {
    const visit = since / params.dwell;
    task.joint = SITE_SLOTS[0] - 0.5 + (Math.floor(visit) % (SITE_SLOTS.length + 1));
    task.on = fract(visit) > 0.3;
  } else {
    task.joint = slot - 1.5;
    task.on = false;
  }
  return task;
}
