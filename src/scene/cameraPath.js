// src/scene/cameraPath.js — where the camera is for a given flight progress.
//
// Global context: the collider ring encircles the whole galaxy. The page has
// N platforms and the ring has N evenly spaced stations, so scrolling the page
// from the first platform to the last flies the camera exactly once around the
// galaxy (minus one station). The ring-map in the HUD shows the same lap.
//
//   progress 0      wide establishing shot of galaxy + ring (behind the hero)
//   progress 0..1   dive down to station 1 on the ring
//   progress 1..N   fly along the ring, station k at progress k
//   progress N..N+1 climb to a top-down view of the whole machine (footer)
//
// Local explanation: everything is pure math on plain arrays, so it is unit
// tested without WebGL. Coordinates: the galaxy lies in the XZ plane, +Y is up.

/** Radius of the galaxy disc, in world units. */
export const GALAXY_RADIUS = 100;
/** Radius of the collider ring: just outside the galaxy. */
export const RING_RADIUS = 120;
/** Number of stations on the ring = number of platforms on the page. */
export const STATIONS = 20;
/** Ring angle of station 1. Chosen so the dive from the wide shot is short and direct. */
export const START_ANGLE = Math.PI / 2 - 0.35;

/** How far outside the ring the camera flies, and how far above the plane. */
const LAP_OFFSET = 19;
const LAP_HEIGHT = 11;
/** How far ahead along the ring the camera looks (radians). */
const LOOK_AHEAD = 0.46;

/** Ring angle (radians) of station k; k is 1-based and may be fractional. */
export function stationAngle(k, stations = STATIONS) {
  return START_ANGLE + ((k - 1) * 2 * Math.PI) / stations;
}

/** Point on a circle of `radius` in the galactic plane at height `y`. */
export function ringPoint(angle, radius = RING_RADIUS, y = 0) {
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

/** Unit tangent of the ring at `angle`, pointing in the direction of increasing angle. */
export function ringTangent(angle) {
  return [-Math.sin(angle), 0, Math.cos(angle)];
}

/** Linear interpolation between two 3-vectors. */
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Hermite ease in/out on 0..1. Source: https://en.wikipedia.org/wiki/Smoothstep */
const smoothstep = (t) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/**
 * Camera pose while flying along the ring at `angle`: just outside and above
 * the beam pipe, looking ahead along it and a little inward so the galaxy
 * glows on one side of the frame.
 */
function lapPose(angle) {
  // A slow vertical weave keeps the flight from feeling like a rail.
  const height = LAP_HEIGHT + 3 * Math.sin(angle * 3);
  const position = ringPoint(angle, RING_RADIUS + LAP_OFFSET, height);
  const ahead = ringPoint(angle + LOOK_AHEAD, RING_RADIUS - 6, 0);
  const target = mix3(ahead, [0, 0, 0], 0.14); // lean the gaze toward the galactic centre
  return { position, target };
}

/**
 * The wide establishing shot. On tall, narrow screens the camera backs away so
 * the whole ring still fits across the width.
 * @param {number} aspect - viewport width / height
 */
function widePose(aspect) {
  const back = Math.max(1, 1.25 / aspect) ** 0.9; // 1 on landscape screens, larger on portrait
  return { position: [0, 132 * back, 196 * back], target: [0, -10, 0] };
}

/** The closing shot: almost straight down onto the galaxy and its ring. */
function finalePose(aspect) {
  const back = Math.max(1, 1.25 / aspect) ** 0.9;
  return { position: [0, 330 * back, 70 * back], target: [0, 0, 0] };
}

/**
 * Camera pose for a flight progress value.
 * @param {number} progress - 0..stations + 1 (see file header)
 * @param {object} [options]
 * @param {number} [options.aspect=16/9] - viewport width / height
 * @param {number} [options.stations=STATIONS]
 * @returns {{position:number[], target:number[]}}
 */
export function cameraPose(progress, { aspect = 16 / 9, stations = STATIONS } = {}) {
  if (progress <= 1) {
    // Dive: blend from the wide shot to station 1.
    const t = smoothstep(progress);
    const from = widePose(aspect);
    const to = lapPose(stationAngle(1, stations));
    return { position: mix3(from.position, to.position, t), target: mix3(from.target, to.target, t) };
  }
  if (progress <= stations) {
    // Lap: one station per platform.
    return lapPose(stationAngle(progress, stations));
  }
  // Climb: blend from the last station to the top-down finale.
  const t = smoothstep(progress - stations);
  const from = lapPose(stationAngle(stations, stations));
  const to = finalePose(aspect);
  return { position: mix3(from.position, to.position, t), target: mix3(from.target, to.target, t) };
}
