// src/robots/fleet.js — the fleet of flying AI robots.
//
// Global context: the robots live in the WebGL scene behind the page, so they
// fly in the gaps around and between the platforms. Each robot pairs a body
// plan (src/robots/morphologies) with a behaviour (src/robots/behaviours.js).
// This module builds the roster, flies every robot toward its behaviour's
// target, points its eye at the visitor's pointer, lets a click send it into
// a barrel roll, and draws the probe's scan beam onto the platform in view.
//
// Local explanation of the steering, per robot and frame:
//   1. the behaviour gives a target position;
//   2. the robot moves a fraction of the way there (exponential smoothing, so
//      the result does not depend on the frame rate);
//   3. its smoothed velocity gives the direction it faces; when it is nearly
//      hovering it turns to face the camera instead.
//   With time stopped (reduced motion or the pause control) robots are simply
//   parked at their targets.
import * as THREE from 'three';
import { paletteFor } from '../core/color.js';
import { stationAngle } from '../scene/cameraPath.js';
import { GRIP } from '../scene/sitePlan.js';
import { BEHAVIOURS, probeStation, screenToWorld } from './behaviours.js';
import { createCrew } from './crew.js';
import { build as jellyfish } from './morphologies/jellyfish.js';
import { build as manta } from './morphologies/manta.js';
import { build as serpent } from './morphologies/serpent.js';
import { build as gyro } from './morphologies/gyro.js';
import { build as dragonfly } from './morphologies/dragonfly.js';
import { build as squid } from './morphologies/squid.js';
import { build as monocopter } from './morphologies/monocopter.js';
import { build as tensegrity } from './morphologies/tensegrity.js';
import { build as crane } from './morphologies/crane.js';
import { build as brittleStar } from './morphologies/brittleStar.js';
import { build as blimp } from './morphologies/blimp.js';
import { build as cubeSwarm } from './morphologies/cubeSwarm.js';

/** The twelve body plans by name. */
export const MORPHOLOGIES = {
  jellyfish,
  manta,
  serpent,
  gyro,
  dragonfly,
  squid,
  monocopter,
  tensegrity,
  crane,
  brittleStar,
  blimp,
  cubeSwarm,
};

/**
 * What the members of the flock share (see flock() in behaviours.js): the
 * stretch of ring they roam and how far apart they fly. The same `phase` puts
 * them on one path; each member adds its own `slot` in the V.
 */
const FLOCK = { ahead: 0.42, sway: 0.2, swaySpeed: 0.11, weave: 0.23, reach: 12, height: 7, rise: 5, spacing: 5, phase: 2 };

/**
 * What the welders share (see weld() in behaviours.js): they hover `reach`
 * from the beam, `tilt` radians above straight outward (the side the camera
 * flies on), swing around the pipe by `swing`, and stay `dwell` seconds at a
 * joint when they choose their joints themselves.
 */
const WELDER = { reach: 5.5, tilt: 0.9, swing: 0.4, swingSpeed: 0.8, dwell: 9 };

/**
 * The roster, in priority order: a device that can afford N robots gets the
 * first N. The first twelve are the twelve different body plans; the last two
 * are two more origami cranes in other colours, the wingmen of the first
 * crane: together the three fly as a flock. `scale` makes far-away robots
 * bigger so they still read; `follow` is how quickly a robot closes on its
 * target (1/s).
 *
 * The robots are the collider's builders, and the first six show it on every
 * device: the blimp carries the last magnets from the depot into the ring's
 * open slots (`carry`; `level` keeps it upright under its load), the brittle
 * star welds them in (`weld`), and the jellyfish hauls a magnet along beside
 * the visitor (`cargo`). Further down, the squid welds joints of the finished
 * ring ahead of the camera (`weld` with `roam`).
 *
 * The order also keeps to a budget. A robot costs one draw call per part, and
 * the six of the low tier are all that the weakest devices draw. The sixth
 * place therefore goes to the cube swarm, the cheapest body (one instanced
 * mesh for all its cubes), so that builders and construction site together
 * cost no more draw calls than the six robots did before they built anything
 * (a test in tests/robots.test.js holds every tier to that).
 */
export const ROSTER = [
  { body: 'gyro', behaviour: 'probe', scale: 0.9, follow: 2.4, params: { side: 1, x: 0.86, y: 0.1, depth: 17 } },
  { body: 'jellyfish', behaviour: 'escort', scale: 1, follow: 1.6, cargo: true, params: { side: -1, x: 0.86, y: 0.35, depth: 20 } },
  { body: 'blimp', behaviour: 'carry', scale: 1.9, follow: 1.2, level: true, params: {} },
  { body: 'brittleStar', behaviour: 'weld', scale: 1.4, follow: 2.2, params: { ...WELDER } },
  { body: 'serpent', behaviour: 'patrol', scale: 1.5, follow: 2.2, params: { ahead: 0.3, sway: 0.16, swaySpeed: 0.19, wind: 0.8, spread: 5.5 } },
  { body: 'cubeSwarm', behaviour: 'escort', scale: 1.5, follow: 1.3, params: { side: 1, x: 0.62, y: 0.62, depth: 44 } },
  { body: 'squid', behaviour: 'weld', scale: 1.5, follow: 2.2, params: { ...WELDER, roam: true, ahead: 0.14, span: 6 } },
  { body: 'dragonfly', behaviour: 'surf', scale: 1.4, follow: 5, params: { lap: 0.12, direction: 1, height: 3.2 } },
  { body: 'manta', behaviour: 'orbit', scale: 3, follow: 1.5, params: { radius: 62, speed: 0.07, height: 16 } },
  { body: 'crane', behaviour: 'flock', scale: 1.5, follow: 2, params: { ...FLOCK, slot: 0 } },
  { body: 'monocopter', behaviour: 'escort', scale: 0.9, follow: 1.4, params: { side: 1, x: 0.84, y: -0.45, depth: 22 } },
  { body: 'tensegrity', behaviour: 'orbit', scale: 3, follow: 1.5, params: { radius: 44, speed: 0.09, height: 12 } },
  { body: 'crane', behaviour: 'flock', scale: 1.5, follow: 2, params: { ...FLOCK, slot: 1 } },
  { body: 'crane', behaviour: 'flock', scale: 1.5, follow: 2, params: { ...FLOCK, slot: 2 } },
];

const UP = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Vector3();
/** Seconds one barrel roll takes, and how many turns it makes. */
const ROLL_SECONDS = 1.1;
const ROLL_TURNS = 2;

// Scratch objects reused every frame (no per-frame allocation).
const target = [0, 0, 0];
const scratch = [0, 0, 0];
const targetVector = new THREE.Vector3();
const previous = new THREE.Vector3();
const instant = new THREE.Vector3();
const facing = new THREE.Vector3();
const toCamera = new THREE.Vector3();
const lookPoint = new THREE.Vector3();
const lookMatrix = new THREE.Matrix4();
const lookQuaternion = new THREE.Quaternion();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const forward = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

/** Smooth ease in and out, 0..1. */
const ease = (x) => x * x * (3 - 2 * x);

/**
 * @param {object} [options]
 * @param {number} [options.count=ROSTER.length] - how many robots fly (quality tier)
 * @param {number} [options.stations=20] - stations on the ring (for the patrol behaviour)
 * @returns {object} the fleet API
 */
export function createFleet({ count = ROSTER.length, stations = 20 } = {}) {
  const object = new THREE.Group();

  // --- Build every robot on the roster (cheap), show only `count` of them ------
  const robots = ROSTER.map((entry, index) => {
    // Hues stepped by the golden angle so neighbours on the roster differ clearly.
    const palette = paletteFor((190 + index * 137.5) % 360);
    const model = MORPHOLOGIES[entry.body](palette);
    // holder: positioned and turned by the steering. roll: spins for barrel rolls.
    const holder = new THREE.Group();
    const roll = new THREE.Group();
    roll.add(model.group);
    holder.add(roll);
    holder.scale.setScalar(entry.scale);
    holder.visible = index < count;
    object.add(holder);
    // A robot that carries magnets hovers so that its hook, plus the slings, ends on the magnet's middle;
    // the glyph it would otherwise hold in its claw is put away.
    const carrying = entry.behaviour === 'carry' ? { drop: model.hookDrop * entry.scale + GRIP } : null;
    if (carrying) model.cargo.visible = false;
    return {
      ...entry,
      index,
      model,
      holder,
      roll,
      behaviour: BEHAVIOURS[entry.behaviour],
      behaviourName: entry.behaviour,
      // A different phase per robot, so none of them move in step.
      params: { phase: index * 2.4, ...entry.params, ...carrying },
      clock: index * 7.3, // offset added to time for this robot's own animation
      velocity: new THREE.Vector3(),
      rolling: 0, // 0 = not rolling, otherwise progress 0..1
      placed: false, // becomes true once the robot has a position
      /** Radius used for picking with the pointer, in world units. */
      get reach() {
        return model.radius * entry.scale * 1.25;
      },
    };
  });

  // --- The probe's scan beam: one glowing triangle from the probe to the platform
  const scanGeometry = new THREE.BufferGeometry();
  const scanPositions = new THREE.BufferAttribute(new Float32Array(9), 3).setUsage(THREE.DynamicDrawUsage);
  scanGeometry.setAttribute('position', scanPositions);
  const probeRobot = robots.find((robot) => robot.behaviourName === 'probe');
  const scan = new THREE.Mesh(
    scanGeometry,
    new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(...paletteFor(190).linear('strong')),
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      forceSinglePass: true, // additive light: one pass gives the same picture (see createMaterials in parts.js)
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false, // light, not an object: never hidden behind the ring
    }),
  );
  scan.frustumCulled = false; // rewritten every frame
  scan.visible = false;
  object.add(scan);

  /** Camera description handed to the behaviours (see behaviours.js). */
  const view = {
    position: [0, 0, 0],
    right: [1, 0, 0],
    up: [0, 1, 0],
    forward: [0, 0, -1],
    tanHalfFov: 0.5,
    aspect: 1,
    ringAngle: 0,
    focus: null,
  };
  let focus = null; // platform box in NDC, set by the page each frame
  let visibleCount = count;
  /** Reports the builders' claw, loads and torches to the construction site (src/robots/crew.js). */
  const crew = createCrew(robots);

  /** Refresh `view` from the camera and the flight progress. */
  function readView(camera, progress) {
    // The camera's axes in world space, from its orientation.
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion); // cameras look down -Z
    camera.position.toArray(view.position);
    right.toArray(view.right);
    up.toArray(view.up);
    forward.toArray(view.forward);
    view.tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    view.aspect = camera.aspect;
    // Patrols keep to the stretch of ring the camera is flying past.
    view.ringAngle = stationAngle(Math.min(stations, Math.max(1, progress)), stations);
    view.focus = focus;
  }

  /** Draw the scan beam from the probe to a band sweeping over the platform's near edge. */
  function updateScan(time, moving) {
    const probe = probeRobot;
    if (!probe || !probe.holder.visible || !focus) {
      scan.visible = false;
      return;
    }
    const station = probeStation(focus, time);
    // Only scan once the probe has arrived beside the platform.
    screenToWorld(scratch, view, station.x, station.y, probe.params.depth);
    const arrived = probe.holder.position.distanceToSquared(targetVector.fromArray(scratch)) < 9;
    scan.visible = arrived;
    if (!arrived) return;

    // A thin band on the platform's edge, sweeping to and fro (still when paused).
    const sweep = moving ? Math.sin(time * 2.6) : 0;
    const top = Math.min(focus.top, 0.9);
    const bottom = Math.max(focus.bottom, -0.9);
    probe.holder.position.toArray(scanPositions.array, 0); // apex: the probe
    if (station.above) {
      // Hovering above the platform: the band slides along its top edge.
      const bandX = ((focus.left + focus.right) / 2) * (1 - Math.abs(sweep)) + (sweep > 0 ? focus.right : focus.left) * Math.abs(sweep) * 0.8;
      screenToWorld(scratch, view, bandX - 0.12, top, probe.params.depth);
      scanPositions.array.set(scratch, 3);
      screenToWorld(scratch, view, bandX + 0.12, top, probe.params.depth);
      scanPositions.array.set(scratch, 6);
    } else {
      // Hovering beside the platform: the band slides up and down its near edge.
      const bandY = (top + bottom) / 2 + (sweep * (top - bottom)) / 2;
      const inset = station.edgeX + (station.x > station.edgeX ? -0.02 : 0.02); // just inside the edge
      screenToWorld(scratch, view, inset, bandY + 0.07, probe.params.depth);
      scanPositions.array.set(scratch, 3);
      screenToWorld(scratch, view, inset, bandY - 0.07, probe.params.depth);
      scanPositions.array.set(scratch, 6);
    }
    scanPositions.needsUpdate = true;
    scan.material.opacity = 0.22 + 0.1 * Math.sin(time * 9); // flicker
  }

  return {
    object,
    robots,
    /** Number of robots currently flying. */
    get count() {
      return visibleCount;
    },
    /** Change how many robots fly (when the quality tier changes). */
    setCount(next) {
      visibleCount = Math.min(next, robots.length);
      robots.forEach((robot, index) => {
        robot.holder.visible = index < visibleCount;
      });
    },
    /**
     * Tell the fleet where the platform in view is on screen.
     * @param {null | {left:number,right:number,top:number,bottom:number}} box - in NDC (-1..1, +y up)
     */
    setFocus(box) {
      focus = box;
    },
    /**
     * Which robot, if any, is under a screen point.
     * @param {number} x - NDC x
     * @param {number} y - NDC y
     * @param {THREE.Camera} camera
     * @returns {number} roster index, or -1
     */
    pick(x, y, camera) {
      // Source: https://threejs.org/docs/#api/en/core/Raycaster.setFromCamera
      raycaster.setFromCamera(ndc.set(x, y), camera);
      let best = -1;
      let bestDistance = Infinity;
      robots.forEach((robot, index) => {
        if (!robot.holder.visible || !robot.placed) return;
        // Treat each robot as a sphere: is the ray within its reach?
        if (raycaster.ray.distanceSqToPoint(robot.holder.position) > robot.reach ** 2) return;
        const distance = raycaster.ray.origin.distanceToSquared(robot.holder.position);
        if (distance < bestDistance) {
          best = index;
          bestDistance = distance;
        }
      });
      return best;
    },
    /** Send a robot into a barrel roll (ignored if it is already rolling). */
    barrelRoll(index) {
      const robot = robots[index];
      if (robot && robot.rolling === 0) robot.rolling = 1e-6;
    },
    /**
     * Advance the fleet one frame.
     * @param {number} dt - animation seconds since the last frame (0 while paused)
     * @param {number} time - animation time in seconds
     * @param {object} frame - { camera, progress, pointer: {x, y} in NDC }
     */
    update(dt, time, frame) {
      const { camera, progress, pointer } = frame;
      readView(camera, progress);
      const moving = dt > 0;

      // The point the eyes look at: on the pointer's ray, a short way in front
      // of the camera, so robots look toward the visitor and follow the pointer.
      screenToWorld(scratch, view, pointer.x, pointer.y, 6);
      lookPoint.fromArray(scratch);

      for (const robot of robots) {
        if (!robot.holder.visible) continue;
        const { holder } = robot;
        robot.behaviour(target, time, robot.params, view);
        targetVector.fromArray(target);

        if (!moving || !robot.placed) {
          // Parked (or first frame): sit exactly on the target.
          holder.position.copy(targetVector);
          robot.velocity.set(0, 0, 0);
          if (!robot.placed) {
            // Start facing the visitor; a robot that stays level looks at the camera's place at its own height.
            toCamera.copy(camera.position);
            if (robot.level) toCamera.y = holder.position.y;
            holder.lookAt(toCamera);
          }
          robot.placed = true;
        } else {
          previous.copy(holder.position);
          // Exponential smoothing: the same curve at any frame rate.
          holder.position.lerp(targetVector, 1 - Math.exp(-robot.follow * dt));
          instant.copy(holder.position).sub(previous).divideScalar(dt);
          robot.velocity.lerp(instant, 1 - Math.exp(-6 * dt));

          // Face the direction of travel; when slow, turn toward the camera.
          const speed = robot.velocity.length();
          const travelling = Math.min(1, speed / (3 * robot.scale));
          toCamera.copy(camera.position).sub(holder.position).normalize();
          facing.copy(robot.velocity).normalize().multiplyScalar(travelling).addScaledVector(toCamera, 1 - travelling);
          if (robot.level) facing.y = 0; // it turns, but never pitches: its load hangs straight down
          if (facing.lengthSq() > 1e-6) {
            // Matrix4.lookAt(eye, target, up) builds a rotation whose +Z points
            // from target to eye, so passing `facing` as the eye aims +Z along it.
            // Source: https://threejs.org/docs/#api/en/math/Matrix4.lookAt
            lookQuaternion.setFromRotationMatrix(lookMatrix.lookAt(facing, ZERO, UP));
            holder.quaternion.slerp(lookQuaternion, 1 - Math.exp(-4 * dt));
          }
        }

        // Barrel roll about the robot's own forward axis.
        if (robot.rolling > 0 && moving) {
          robot.rolling += dt / ROLL_SECONDS;
          if (robot.rolling >= 1) robot.rolling = 0;
          robot.roll.rotation.z = ease(robot.rolling) * Math.PI * 2 * ROLL_TURNS;
        }

        robot.model.update(time + robot.clock, dt);
        // Turn the eye toward the look point (Object3D.lookAt aims +Z at it).
        robot.model.core.eye.lookAt(lookPoint);
      }

      updateScan(time, moving);
      // Tell the construction site where the builders are (the scene puts its `crew` on the frame).
      if (frame.crew) crew.report(frame.crew, time, view);
    },
  };
}
