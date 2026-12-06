// src/robots/morphologies/tensegrity.js — tensegrity polyhedron.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a tensegrity structure holds rigid rods apart with
// cables; no two rods touch. The classic six-strut version is built here: its
// 12 rod ends are the corners of a Jessen-like icosahedron, three pairs of
// parallel rods along X, Y and Z, joined by 24 cables. Robots of this kind
// move by changing cable lengths, which makes them squash and roll; here the
// frame tumbles and squashes around a floating brain.
// (Background: NASA's SUPERball tensegrity robot,
//  https://www.nasa.gov/image-article/super-ball-bot/ )
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const SIZE = 1.5;
/** Half the gap between two parallel rods, as a fraction of the half rod length. */
const GAP = 0.5;

/**
 * The six rods, each as a pair of end points. Rods along X sit at y = +-GAP,
 * rods along Y at z = +-GAP, rods along Z at x = +-GAP (cyclic pattern).
 */
function createRods() {
  const rods = [];
  for (const s of [-1, 1]) {
    rods.push([new THREE.Vector3(-1, s * GAP, 0), new THREE.Vector3(1, s * GAP, 0)]);
    rods.push([new THREE.Vector3(0, -1, s * GAP), new THREE.Vector3(0, 1, s * GAP)]);
    rods.push([new THREE.Vector3(s * GAP, 0, -1), new THREE.Vector3(s * GAP, 0, 1)]);
  }
  for (const rod of rods) rod.forEach((end) => end.multiplyScalar(SIZE));
  return rods;
}
const RODS = createRods();
const ENDS = RODS.flat();
/** Every end connects by cable to its four nearest ends that are not on its own rod. */
const CABLE_LENGTH = Math.hypot(1 - GAP, GAP, 1) * SIZE;

/** Static line geometry holding the 24 cables. */
function createCableGeometry() {
  const points = [];
  for (let a = 0; a < ENDS.length; a += 1) {
    for (let b = a + 1; b < ENDS.length; b += 1) {
      if (Math.abs(ENDS[a].distanceTo(ENDS[b]) - CABLE_LENGTH) < 1e-6) points.push(ENDS[a], ENDS[b]);
    }
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}
const CABLES = createCableGeometry();
const ROD = new THREE.CylinderGeometry(0.06, 0.06, 1, 6); // unit length, scaled per rod
const NODE = new THREE.SphereGeometry(0.11, 8, 6);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();
  const frame = new THREE.Group(); // the part that tumbles and squashes

  // Rods: one instanced cylinder, each stretched and turned to span its two ends.
  const rods = new THREE.InstancedMesh(ROD, materials.hull, RODS.length);
  const dummy = new THREE.Object3D();
  RODS.forEach(([from, to], i) => {
    dummy.position.copy(from).add(to).multiplyScalar(0.5); // midpoint
    const along = to.clone().sub(from);
    dummy.scale.set(1, along.length(), 1);
    dummy.quaternion.setFromUnitVectors(Y_AXIS, along.normalize());
    dummy.updateMatrix();
    rods.setMatrixAt(i, dummy.matrix);
  });

  // Glowing joints at the 12 rod ends.
  const nodes = new THREE.InstancedMesh(NODE, materials.glowStrong, ENDS.length);
  ENDS.forEach((end, i) => nodes.setMatrixAt(i, dummy.matrix.makeTranslation(end.x, end.y, end.z)));

  const cables = new THREE.LineSegments(CABLES, materials.line);
  frame.add(rods, nodes, cables);

  const core = createCore(materials, 0.45);
  group.add(frame, core.group);

  return {
    group,
    core,
    radius: 1.9,
    /** Number of cables, exposed for the tests (a six-strut tensegrity has 24). */
    cableCount: CABLES.getAttribute('position').count / 2,
    update(t) {
      frame.rotation.x = t * 0.7;
      frame.rotation.y = t * 0.45;
      // Squash along one axis while bulging on the other two.
      const squash = Math.sin(t * 1.7);
      frame.scale.set(1 + 0.16 * squash, 1 - 0.24 * squash, 1 + 0.16 * squash);
      core.update(t);
    },
  };
}
