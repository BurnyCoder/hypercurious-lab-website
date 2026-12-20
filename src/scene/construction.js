// src/scene/construction.js — the construction site: the last stretch of the ring, being built.
//
// Global context: the artwork imagines AI robots building a collider around a
// galaxy. This module draws what they build with. On one stretch of the ring a
// few magnet slots are still open (src/scene/sitePlan.js says which, and when
// each is filled). Here are the magnets that go into them: waiting in a rack
// beside the ring, hanging from the carrier robot's claw, or in their slots;
// the scaffold hoops that mark an open slot; the slings a load hangs from; the
// welders' torches and their sparks; and the magnet one robot hauls along
// beside the visitor.
//
// The robots themselves are flown by src/robots/fleet.js. Each frame the fleet
// writes where its claw, its hauled loads and its torches are into `crew` (see
// createConstruction), and this module draws from that. Without a fleet the
// site still fills on schedule: the magnet in flight follows the plan's own
// path, and nothing is welded or hauled.
//
// Local explanation:
//   - Magnets and hoops are copies of one mesh each (THREE.InstancedMesh).
//     Source: https://threejs.org/docs/#api/en/objects/InstancedMesh
//   - Rack, slings and torch beams are one THREE.LineSegments object: one draw
//     call. A segment that is not needed has both ends at the same point.
//   - Sparks are a fixed pool of points. Throwing a spark overwrites one pool
//     entry; its flight is computed in the vertex shader from the time it was
//     thrown, so sparks cost no work per frame, and a stopped clock leaves them
//     hanging in the air (the technique of src/scene/collisions.js).
import * as THREE from 'three';
import { RING_RADIUS, ringTangent } from './cameraPath.js';
import { mulberry32 } from './galaxy.js';
import { createMagnetSet } from './magnets.js';
import { DEPOT, GRIP, MAGNET, SITE_SLOTS, carriedPoint, depotPlace, magnetAngle, siteState, slotCentre } from './sitePlan.js';

/** How many hauled magnets and lit torches can be drawn at once (the roster has one hauler and two welders). */
const MAX_HAULS = 1;
const MAX_TORCHES = 2;
/** Loads that hang from slings: the site's magnet in flight, then the hauled ones. */
const LOADS = 1 + MAX_HAULS;
/** The first part of a delivery, as a fraction of it, in which the claw takes hold of the magnet in the rack. */
const GRAB = 0.08;

/** Scaffold hoops per open slot, and how far from the slot's middle they stand along the beam. */
const HOOPS = [-1, 1];
/** A hoop: three quarters of a thin ring, open at the top so a magnet can be lowered in. */
const HOOP = new THREE.TorusGeometry(2.15, 0.05, 4, 20, Math.PI * 1.5).rotateZ(Math.PI * 0.75);

/** Sparks: size of the pool, sparks and flashes thrown per second by one torch. */
const SPARKS = 96;
const SPARK_RATE = 40;
const FLASH_RATE = 14;
/**
 * How large a spark is drawn, in CSS pixels: at distance 1, at most, and at
 * least (so the welding still twinkles in the wide shots from far away).
 */
const SPARK_SIZE = { near: 1000, max: 90, min: 2.5 };

/** Colours of the lines, in three.js's working colour space. */
const RACK_COLOR = new THREE.Color('#a8741f');
const SLING_COLOR = new THREE.Color('#9fb4d8');
const TORCH_COLOR = new THREE.Color('#bfe9ff');

const SPARK_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSize;     // device pixels at distance 1
  uniform float uMaxSize;
  uniform float uMinSize;
  attribute vec3 aVelocity; // world units per second when thrown
  attribute float aBirth;   // time the spark was thrown (negative = entry unused)
  attribute float aLife;    // seconds it lives
  attribute float aSize;    // 1 for a spark, more for the flash at the weld
  varying float vHeat;

  void main() {
    float age = uTime - aBirth;
    float life = clamp(age / aLife, 0.0, 1.0);
    // It slows down evenly until it stops at the end of its life:
    // speed v0 * (1 - t / life), so the way flown is v0 * (t - t * t / (2 * life)).
    float flown = min(age, aLife);
    vec3 place = position + aVelocity * (flown - 0.5 * flown * flown / aLife);
    vec4 view = modelViewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp(uSize * aSize * (1.0 - 0.6 * life) / -view.z, uMinSize, uMaxSize);
    vHeat = (1.0 - life) * step(0.0, age) * step(0.0, aBirth) * step(age, aLife);
    // Unused entries, sparks not thrown yet and burnt-out ones are moved off the
    // screen, so they are not drawn at all (not even as see-through points).
    if (vHeat <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const SPARK_FRAGMENT = /* glsl */ `
  varying float vHeat;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float strength = pow(max(0.0, 1.0 - d * 2.0), 2.0);
    // White-hot when thrown, cooling to orange.
    vec3 glow = mix(vec3(1.0, 0.42, 0.1), vec3(1.0, 0.95, 0.82), vHeat);
    gl_FragColor = vec4(glow, strength * vHeat);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Smooth ease in and out on 0..1. Source: https://en.wikipedia.org/wiki/Smoothstep */
const ease = (x) => x * x * (3 - 2 * x);

// Scratch objects (nothing is allocated per frame).
const UP = new THREE.Vector3(0, 1, 0);
const scratch = [0, 0, 0];
const state = {};
const place = new THREE.Vector3();
const hang = new THREE.Vector3();
const middle = new THREE.Vector3();
const axis = new THREE.Vector3();
const radial = new THREE.Vector3();
const normal = new THREE.Vector3();
const across = new THREE.Vector3();
const matrix = new THREE.Matrix4();
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
/** Both ends of a line segment that is not needed are put here, so it has no length. */
const UNUSED = new THREE.Vector3();

/**
 * @param {object} options
 * @param {number} options.pixelRatio
 * @returns {object} `object` to add to the scene; `crew`, which the robot fleet
 *   fills in each frame: { hook: null | Vector3 (the carrier's claw),
 *   hauls: Vector3[] (hooks of robots hauling a magnet along),
 *   torches: {on:boolean, from:Vector3, to:Vector3}[] (a welder and the point
 *   it welds) }; `update(dt, time)`; `setPixelRatio(ratio)`; and for the tests
 *   `magnets` (see src/scene/magnets.js), `scaffold` and `sparks`.
 */
export function createConstruction({ pixelRatio }) {
  const object = new THREE.Group();
  const crew = { hook: null, hauls: [], torches: [] };

  // --- Magnets: the site's own, then those hauled along -------------------------
  const magnets = createMagnetSet(SITE_SLOTS.length + MAX_HAULS);
  // They move, so the bounds three.js computed for the first frame would go stale.
  magnets.tubes.frustumCulled = false;
  magnets.collars.frustumCulled = false;
  SITE_SLOTS.forEach((slot, index) => magnets.colour(index, slot));
  for (let haul = 0; haul < MAX_HAULS; haul += 1) magnets.colour(SITE_SLOTS.length + haul, 1); // a blue bending magnet
  object.add(magnets.group);
  /** Each site magnet lies along the beam at its own slot, wherever it is: in the rack, in flight or in place. */
  const axes = SITE_SLOTS.map((slot) => new THREE.Vector3().fromArray(ringTangent(magnetAngle(slot))));

  // --- Scaffold: hoops around the bare pipe at every open slot ---------------------
  const scaffold = new THREE.InstancedMesh(HOOP, new THREE.MeshBasicMaterial({ color: RACK_COLOR }), SITE_SLOTS.length * HOOPS.length);
  object.add(scaffold);
  let scaffoldFor = -1; // the site index the hoops were last laid out for

  /** Show the hoops of the slots that are not finished, hide the others. */
  function layOutScaffold(index) {
    if (index === scaffoldFor) return;
    scaffoldFor = index;
    SITE_SLOTS.forEach((slot, i) => {
      const angle = magnetAngle(slot);
      // The hoop's own axes: across the beam (outward, up) and along it.
      radial.set(Math.cos(angle), 0, Math.sin(angle));
      axis.fromArray(ringTangent(angle));
      HOOPS.forEach((end, k) => {
        place.fromArray(slotCentre(scratch, slot)).addScaledVector(axis, end);
        // Source: https://threejs.org/docs/#api/en/math/Matrix4.makeBasis
        scaffold.setMatrixAt(i * HOOPS.length + k, i < index ? NOWHERE : matrix.makeBasis(radial, UP, axis).setPosition(place));
      });
    });
    scaffold.instanceMatrix.needsUpdate = true;
  }

  // --- Lines: the depot's rack (fixed), then slings and torch beams (rewritten) --
  /** The rack: three rails along the ring and four bars across, under the spare magnets, and a post at each corner. */
  const rack = [];
  {
    const cos = Math.cos(DEPOT.angle);
    const sin = Math.sin(DEPOT.angle);
    const floor = DEPOT.height - MAGNET.radius - 0.3;
    /** A point of the rack: `along` the ring and `out` from the depot's middle, at height `y`. */
    const at = (along, out, y = floor) => [cos * (DEPOT.radius + out) - sin * along, y, sin * (DEPOT.radius + out) + cos * along];
    const [length, width] = [7.2, 4.2];
    for (const out of [-width, 0, width]) rack.push(at(-length, out), at(length, out));
    for (const along of [-length, -length / 3, length / 3, length]) rack.push(at(along, -width), at(along, width));
    for (const along of [-length, length]) for (const out of [-width, width]) rack.push(at(along, out), at(along, out, floor + 2.4));
  }
  const slingStart = rack.length; // first vertex of the slings
  const torchStart = slingStart + LOADS * 4; // two slings of two vertices per load
  const lineCount = torchStart + MAX_TORCHES * 2;
  const linePositions = new Float32Array(lineCount * 3);
  const lineColors = new Float32Array(lineCount * 3);
  rack.forEach((vertex, i) => linePositions.set(vertex, i * 3));
  for (let i = 0; i < lineCount; i += 1) (i < slingStart ? RACK_COLOR : i < torchStart ? SLING_COLOR : TORCH_COLOR).toArray(lineColors, i * 3);
  const lineGeometry = new THREE.BufferGeometry();
  // Source: https://threejs.org/docs/#api/en/core/BufferAttribute.usage
  const linePositionAttribute = new THREE.BufferAttribute(linePositions, 3).setUsage(THREE.DynamicDrawUsage);
  const lineColorAttribute = new THREE.BufferAttribute(lineColors, 3).setUsage(THREE.DynamicDrawUsage);
  lineGeometry.setAttribute('position', linePositionAttribute);
  lineGeometry.setAttribute('color', lineColorAttribute);
  const lines = new THREE.LineSegments(lineGeometry, new THREE.LineBasicMaterial({ vertexColors: true }));
  lines.frustumCulled = false; // slings and beams move with the robots
  object.add(lines);

  /** Write one line segment, from `a` to `b` (Vector3), at vertex `vertex`. */
  function setSegment(vertex, a, b) {
    a.toArray(linePositions, vertex * 3);
    b.toArray(linePositions, vertex * 3 + 3);
  }

  /**
   * Put a hanging magnet and its slings: magnet `index` of the set with its
   * middle at `middle`, lying along `along`, slung from `hook` (null: no slings).
   */
  function hangLoad(load, index, at, along, hook) {
    magnets.place(index, at, along);
    for (const end of [-1, 1]) {
      // From the hook to the top of the magnet at each of its ends.
      place.copy(at).addScaledVector(along, end * MAGNET.collarAt);
      place.y += MAGNET.radius;
      setSegment(slingStart + load * 4 + (end + 1), hook ?? place, place);
    }
  }
  /** Take a load's slings away (its magnet is placed or hidden by the caller). */
  function dropLoad(load) {
    for (const end of [0, 2]) setSegment(slingStart + load * 4 + end, UNUSED, UNUSED);
  }

  // --- Sparks ------------------------------------------------------------------------
  const random = mulberry32(271);
  const sparkOrigins = new Float32Array(SPARKS * 3);
  const sparkVelocities = new Float32Array(SPARKS * 3);
  const sparkBirths = new Float32Array(SPARKS).fill(-1); // -1 marks an unused entry
  const sparkLives = new Float32Array(SPARKS).fill(1);
  const sparkSizes = new Float32Array(SPARKS).fill(1);
  const sparkGeometry = new THREE.BufferGeometry();
  const sparkAttributes = [
    ['position', sparkOrigins, 3],
    ['aVelocity', sparkVelocities, 3],
    ['aBirth', sparkBirths, 1],
    ['aLife', sparkLives, 1],
    ['aSize', sparkSizes, 1],
  ].map(([name, array, size]) => {
    const attribute = new THREE.BufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage);
    sparkGeometry.setAttribute(name, attribute);
    return attribute;
  });
  const sparkMaterial = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERTEX,
    fragmentShader: SPARK_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: SPARK_SIZE.near * pixelRatio },
      uMaxSize: { value: SPARK_SIZE.max * pixelRatio },
      uMinSize: { value: SPARK_SIZE.min * pixelRatio },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
  sparks.frustumCulled = false; // thrown wherever a welder is
  object.add(sparks);
  let nextSpark = 0; // round-robin over the pool
  let sparksThrown = false; // true until the rewritten pool entries are handed to three.js
  /** Sparks and flashes each torch still owes: what the time since its last one amounts to. */
  const owed = Array.from({ length: MAX_TORCHES }, () => ({ sparks: 0, flashes: 0 }));

  /**
   * Throw one spark from `origin`, away from the pipe along `normal`.
   * @param {boolean} flash - a short, large glow that stays at the weld instead of flying
   */
  function throwSpark(origin, time, flash) {
    const spark = nextSpark;
    nextSpark = (nextSpark + 1) % SPARKS;
    sparksThrown = true;
    origin.toArray(sparkOrigins, spark * 3);
    if (flash) place.set(0, 0, 0);
    else {
      // Away from the surface, fanned out along the beam and around it.
      place
        .copy(normal)
        .multiplyScalar(1.5 + random() * 3.5)
        .addScaledVector(axis, (random() - 0.5) * 5)
        .addScaledVector(across, (random() - 0.5) * 5);
    }
    place.toArray(sparkVelocities, spark * 3);
    sparkBirths[spark] = time;
    sparkLives[spark] = flash ? 0.12 : 0.35 + random() * 0.5;
    sparkSizes[spark] = flash ? 4 : 1;
  }

  /** Draw a welder's beam and throw the sparks that the time since the last frame amounts to. */
  function weld(index, torch, dt, time) {
    const vertex = torchStart + index * 2;
    if (!torch?.on) {
      setSegment(vertex, UNUSED, UNUSED); // no beam
      return;
    }
    setSegment(vertex, torch.from, torch.to);
    // The arc flickers; a function of time, so it stands still when time does.
    const flicker = 0.55 + 0.45 * Math.sin(time * 37 + index * 2);
    for (const end of [0, 1]) TORCH_COLOR.toArray(lineColors, (vertex + end) * 3);
    for (let i = vertex * 3; i < (vertex + 2) * 3; i += 1) lineColors[i] *= flicker;
    if (dt <= 0) return; // time is stopped: nothing new is thrown

    // The frame the sparks fly in: away from the pipe, along the beam, and across both.
    const angle = Math.atan2(torch.to.z, torch.to.x);
    normal.set(torch.to.x - Math.cos(angle) * RING_RADIUS, torch.to.y, torch.to.z - Math.sin(angle) * RING_RADIUS);
    if (normal.lengthSq() < 1e-9) normal.copy(UP);
    normal.normalize();
    axis.fromArray(ringTangent(angle));
    across.crossVectors(normal, axis);
    const due = owed[index];
    due.sparks += dt * SPARK_RATE;
    due.flashes += dt * FLASH_RATE;
    for (; due.sparks >= 1; due.sparks -= 1) throwSpark(torch.to, time, false);
    for (; due.flashes >= 1; due.flashes -= 1) throwSpark(torch.to, time, true);
  }

  return {
    object,
    crew,
    magnets,
    scaffold,
    sparks,
    /**
     * Advance and lay out the site for one frame. Call after the fleet has
     * written this frame's `crew`.
     * @param {number} dt - animation seconds since the last frame (0 while paused)
     * @param {number} time - animation time in seconds
     */
    update(dt, time) {
      const { index, stage, progress, placed } = siteState(time, state);

      // --- The site's magnets: in place, in flight, or waiting in the rack --------
      dropLoad(0);
      SITE_SLOTS.forEach((slot, i) => {
        if (i < placed) magnets.placeInSlot(i, slot);
        else if (i > index) magnets.place(i, place.fromArray(depotPlace(scratch, i)), axes[i]);
        else {
          // In flight: it hangs from the carrier's claw, or follows the plan's path when no carrier flies.
          if (crew.hook) hang.copy(crew.hook).setY(crew.hook.y - GRIP);
          else hang.fromArray(carriedPoint(scratch, time));
          if (stage === 'deliver') {
            // Picked up out of the rack, then carried.
            middle.fromArray(depotPlace(scratch, i)).lerp(hang, ease(Math.min(1, progress / GRAB)));
          } else {
            // Lowered: handed over from the claw to the slot, so it ends exactly in place.
            middle.copy(hang).lerp(place.fromArray(slotCentre(scratch, slot)), ease(progress));
          }
          hangLoad(0, i, middle, axes[i], crew.hook);
        }
      });

      // --- Magnets that robots haul along beside the visitor -----------------------
      for (let haul = 0; haul < MAX_HAULS; haul += 1) {
        const hook = crew.hauls[haul];
        if (!hook) {
          magnets.hide(SITE_SLOTS.length + haul);
          dropLoad(1 + haul);
          continue;
        }
        // It lies along the beam of the stretch of ring it is carried past.
        axis.fromArray(ringTangent(Math.atan2(hook.z, hook.x)));
        hangLoad(1 + haul, SITE_SLOTS.length + haul, hang.copy(hook).setY(hook.y - GRIP), axis, hook);
      }
      magnets.commit();
      layOutScaffold(index);

      // --- Torches and sparks -----------------------------------------------------------
      for (let i = 0; i < MAX_TORCHES; i += 1) weld(i, crew.torches[i], dt, time);
      if (sparksThrown) for (const attribute of sparkAttributes) attribute.needsUpdate = true;
      sparksThrown = false;
      linePositionAttribute.needsUpdate = true;
      lineColorAttribute.needsUpdate = true;
      sparkMaterial.uniforms.uTime.value = time;
    },
    /** Keep the sparks the same size on screen when the quality tier changes the pixel ratio. */
    setPixelRatio(ratio) {
      sparkMaterial.uniforms.uSize.value = SPARK_SIZE.near * ratio;
      sparkMaterial.uniforms.uMaxSize.value = SPARK_SIZE.max * ratio;
      sparkMaterial.uniforms.uMinSize.value = SPARK_SIZE.min * ratio;
    },
  };
}
