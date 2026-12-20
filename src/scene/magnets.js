// src/scene/magnets.js — how one of the collider's magnets is drawn.
//
// Global context: the ring is a chain of identical magnets around the beam
// pipe (src/scene/collider.js). The same magnet is also drawn away from the
// ring: on the construction site, where robots fit the last ones in, and slung
// under a robot that hauls one along (both src/scene/construction.js). This
// file holds what they share, so a magnet looks the same wherever it is.
//
// Local explanation: a magnet is a dark tube with a glowing collar at each
// end. Many of them are drawn with THREE.InstancedMesh: one geometry, one draw
// call, one transform per copy.
// Source: https://threejs.org/docs/#api/en/objects/InstancedMesh
import * as THREE from 'three';
import { ringPoint, ringTangent } from './cameraPath.js';
import { MAGNET, magnetAngle } from './sitePlan.js';

// Tube: an open-ended cylinder whose axis is its local Y.
const TUBE = new THREE.CylinderGeometry(MAGNET.radius, MAGNET.radius, MAGNET.length, 12, 1, true);
// Collar: a small torus whose axis is its local Z.
const COLLAR = new THREE.TorusGeometry(MAGNET.collarRadius, MAGNET.collarTube, 5, 16);
// One material each for every magnet in the scene; the colour comes per copy.
const TUBE_MATERIAL = new THREE.MeshStandardMaterial({ metalness: 0.55, roughness: 0.38, side: THREE.DoubleSide });
const COLLAR_MATERIAL = new THREE.MeshBasicMaterial(); // unlit glow

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const ONE = new THREE.Vector3(1, 1, 1);
/** A transform that draws nothing: every point of the copy collapses into one. */
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
// Scratch objects (nothing is allocated while placing).
const matrix = new THREE.Matrix4();
const quaternion = new THREE.Quaternion();
const point = new THREE.Vector3();
const middle = new THREE.Vector3();
const along = new THREE.Vector3();
const color = new THREE.Color();

/**
 * A set of `count` magnets that can each be put anywhere.
 * @param {number} count
 * @returns {object} the set: its `group` to add to a scene, and the methods below
 */
export function createMagnetSet(count) {
  const tubes = new THREE.InstancedMesh(TUBE, TUBE_MATERIAL, count);
  const collars = new THREE.InstancedMesh(COLLAR, COLLAR_MATERIAL, count * 2);
  const group = new THREE.Group();
  group.add(tubes, collars);

  /** Put one collar of a magnet `offset` world units from the magnet's middle, along its axis. */
  const placeCollar = (collar, position, axis, offset) => {
    point.copy(position).addScaledVector(axis, offset);
    collars.setMatrixAt(collar, matrix.compose(point, quaternion, ONE));
  };

  const set = {
    group,
    tubes,
    collars,
    /**
     * Put magnet `index` at `position` with its long axis along `axis`.
     * @param {number} index
     * @param {THREE.Vector3} position - its middle
     * @param {THREE.Vector3} axis - unit vector along the beam
     */
    place(index, position, axis) {
      // The rotation that carries the tube's own axis onto `axis`.
      // Source: https://threejs.org/docs/#api/en/math/Quaternion.setFromUnitVectors
      quaternion.setFromUnitVectors(Y_AXIS, axis);
      tubes.setMatrixAt(index, matrix.compose(position, quaternion, ONE));
      quaternion.setFromUnitVectors(Z_AXIS, axis);
      placeCollar(index * 2, position, axis, -MAGNET.collarAt);
      placeCollar(index * 2 + 1, position, axis, MAGNET.collarAt);
    },
    /** Put magnet `index` into ring slot `slot`, around the beam pipe. */
    placeInSlot(index, slot) {
      const angle = magnetAngle(slot);
      set.place(index, middle.fromArray(ringPoint(angle)), along.fromArray(ringTangent(angle)));
    },
    /** Take magnet `index` out of the picture. */
    hide(index) {
      tubes.setMatrixAt(index, NOWHERE);
      collars.setMatrixAt(index * 2, NOWHERE);
      collars.setMatrixAt(index * 2 + 1, NOWHERE);
    },
    /**
     * Colour magnet `index` the way the ring colours its slot `slot`: mostly
     * blue bending magnets, every fourth an orange focusing magnet.
     */
    colour(index, slot) {
      const focusing = slot % 4 === 0;
      tubes.setColorAt(index, color.set(focusing ? '#b4541f' : '#27308f'));
      color.set(focusing ? '#ffb347' : '#59e8ff');
      collars.setColorAt(index * 2, color);
      collars.setColorAt(index * 2 + 1, color);
    },
    /** Tell three.js that places or colours were rewritten. */
    commit() {
      tubes.instanceMatrix.needsUpdate = true;
      collars.instanceMatrix.needsUpdate = true;
      if (tubes.instanceColor) tubes.instanceColor.needsUpdate = true;
      if (collars.instanceColor) collars.instanceColor.needsUpdate = true;
    },
  };
  return set;
}
