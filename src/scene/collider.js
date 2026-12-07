// src/scene/collider.js — the galaxy-sized particle collider ring.
//
// Global context: a storage ring that runs all the way around the galaxy, in
// the galactic plane. Loosely modelled on how a real synchrotron is laid out:
// a beam pipe threaded through a chain of bending magnets, with a few large
// barrel detectors wrapped around the points where the two beams cross.
// (Layout reference: https://home.cern/science/accelerators/large-hadron-collider )
//
// Local explanation: the ring has hundreds of identical magnets, so they are
// drawn with THREE.InstancedMesh: one geometry, one draw call, one transform
// per copy. Source: https://threejs.org/docs/#api/en/objects/InstancedMesh
import * as THREE from 'three';
import { RING_RADIUS, ringPoint, ringTangent, stationAngle } from './cameraPath.js';
import { oklchToLinearRgb } from '../core/color.js';

/** Number of magnets around the ring. */
const MAGNETS = 168;
/** Stations (1-based platform numbers) that have a detector: four, a quarter turn apart. */
export const DETECTOR_STATIONS = [1, 6, 11, 16];
/** Detector hues in degrees (cyan, magenta, amber, violet): one per interaction point. */
const DETECTOR_HUES = [200, 345, 85, 295];

/** World-up axis and reusable temporaries (avoid allocating in loops). */
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const tmpMatrix = new THREE.Matrix4();
const tmpPosition = new THREE.Vector3();
const tmpQuaternion = new THREE.Quaternion();
const tmpScale = new THREE.Vector3(1, 1, 1);
const tmpTangent = new THREE.Vector3();
const tmpColor = new THREE.Color();

/**
 * The transform of something sitting on the ring at `angle`, with `axis` (its
 * local long axis) turned to point along the beam.
 * @param {number} angle - ring angle in radians
 * @param {THREE.Vector3} axis - the object's local axis that should follow the beam
 * @param {number} [along=0] - offset along the beam direction, in world units
 */
function ringMatrix(angle, axis, along = 0) {
  tmpTangent.fromArray(ringTangent(angle));
  tmpPosition.fromArray(ringPoint(angle)).addScaledVector(tmpTangent, along);
  // Rotation that carries `axis` onto the ring's tangent at this angle.
  tmpQuaternion.setFromUnitVectors(axis, tmpTangent);
  return tmpMatrix.compose(tmpPosition, tmpQuaternion, tmpScale);
}

/** The beam pipe: a thin bright torus, plus a wide faint one as its glow. */
function createBeamPipe() {
  const group = new THREE.Group();
  // TorusGeometry lies in the XY plane; rotate it into the galactic (XZ) plane.
  // Source: https://threejs.org/docs/#api/en/geometries/TorusGeometry
  const pipe = new THREE.Mesh(
    new THREE.TorusGeometry(RING_RADIUS, 0.26, 6, 512),
    new THREE.MeshBasicMaterial({ color: '#8ff6ff' }), // unlit: it is a light source
  );
  pipe.rotation.x = Math.PI / 2;
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(RING_RADIUS, 1.25, 8, 256),
    new THREE.MeshBasicMaterial({
      color: '#3fd8ff',
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.rotation.x = Math.PI / 2;
  group.add(pipe, halo);
  return group;
}

/** The chain of magnets: dark tubes with a glowing collar at each end. */
function createMagnets() {
  const group = new THREE.Group();

  // Tube: an open-ended cylinder whose axis (local Y) follows the beam.
  const tubes = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1.5, 1.5, 3.3, 12, 1, true),
    new THREE.MeshStandardMaterial({ metalness: 0.55, roughness: 0.38, side: THREE.DoubleSide }),
    MAGNETS,
  );
  // Collar: a small torus (axis = local Z) at each end of every tube.
  const collars = new THREE.InstancedMesh(
    new THREE.TorusGeometry(1.62, 0.13, 5, 16),
    new THREE.MeshBasicMaterial(), // unlit glow; colour comes per instance
    MAGNETS * 2,
  );

  for (let i = 0; i < MAGNETS; i += 1) {
    const angle = (i / MAGNETS) * Math.PI * 2;
    tubes.setMatrixAt(i, ringMatrix(angle, Y_AXIS));
    // Mostly blue bending magnets; every fourth is an orange focusing magnet.
    const focusing = i % 4 === 0;
    tubes.setColorAt(i, tmpColor.set(focusing ? '#b4541f' : '#27308f'));
    for (const end of [-1, 1]) {
      const index = i * 2 + (end + 1) / 2;
      collars.setMatrixAt(index, ringMatrix(angle, Z_AXIS, end * 1.65));
      collars.setColorAt(index, tmpColor.set(focusing ? '#ffb347' : '#59e8ff'));
    }
  }
  // Tell three.js the per-instance buffers were filled.
  tubes.instanceMatrix.needsUpdate = true;
  tubes.instanceColor.needsUpdate = true;
  collars.instanceMatrix.needsUpdate = true;
  collars.instanceColor.needsUpdate = true;

  group.add(tubes, collars);
  return group;
}

/**
 * One barrel detector: a cage of glowing ribs and bars around the beam, glassy
 * tracker shells inside, and end-cap rings. Its local Z axis is the beam axis.
 * @param {number} hue - colour in degrees
 * @returns {{object: THREE.Group, cage: THREE.Group}} `cage` spins slowly
 */
function createDetector(hue) {
  // Same lightness and chroma for every detector, so the four differ only in hue.
  // Dimmed: the camera flies right past these, and at full strength the bloom
  // pass would turn a nearby cage into a white-out.
  const color = new THREE.Color().setRGB(...oklchToLinearRgb(0.82, 0.17, hue)).multiplyScalar(0.6);
  const object = new THREE.Group();
  const cage = new THREE.Group(); // the part that rotates around the beam
  const glow = new THREE.MeshBasicMaterial({ color });

  // Ribs: five hoops spaced along the beam.
  const ribs = new THREE.InstancedMesh(new THREE.TorusGeometry(7, 0.2, 6, 48), glow, 5);
  for (let i = 0; i < 5; i += 1) {
    ribs.setMatrixAt(i, tmpMatrix.makeTranslation(0, 0, (i - 2) * 2.3));
  }
  // Bars: twelve struts running the length of the barrel.
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 9.6), glow, 12);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    bars.setMatrixAt(i, tmpMatrix.makeTranslation(Math.cos(a) * 7, Math.sin(a) * 7, 0));
  }
  cage.add(ribs, bars);

  // Tracker shells: three nested glass cylinders (axis rotated from Y to Z).
  for (const [radius, opacity] of [
    [2.1, 0.2],
    [3.5, 0.13],
    [5, 0.08],
  ]) {
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 7.5, 32, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        // One pass: three.js draws a see-through double-sided material twice per
        // frame (back faces, then front) and looks its shader program up again each
        // time. Added light gives the same sum in any order, so once is enough.
        // Source: https://threejs.org/docs/#api/en/materials/Material.forceSinglePass
        forceSinglePass: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    shell.rotation.x = Math.PI / 2;
    object.add(shell);
  }

  // End caps: a flat ring at each end. RingGeometry already faces local Z.
  // Source: https://threejs.org/docs/#api/en/geometries/RingGeometry
  for (const end of [-1, 1]) {
    const cap = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 7, 48, 1),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        forceSinglePass: true, // as for the shells above
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    cap.position.z = end * 4.9;
    object.add(cap);
  }

  object.add(cage);
  return { object, cage };
}

/**
 * Build the whole collider.
 * @param {object} [options]
 * @param {number} [options.stations] - stations on the ring (for detector placement)
 * @returns {{object: THREE.Group, detectors: {angle:number, hue:number}[], update:(time:number)=>void}}
 */
export function createCollider({ stations } = {}) {
  const object = new THREE.Group();
  object.add(createBeamPipe(), createMagnets());

  const cages = [];
  const detectors = DETECTOR_STATIONS.map((station, i) => {
    const angle = stationAngle(station, stations);
    const hue = DETECTOR_HUES[i % DETECTOR_HUES.length];
    const detector = createDetector(hue);
    // Place the detector on the ring with its local Z along the beam.
    detector.object.applyMatrix4(ringMatrix(angle, Z_AXIS));
    object.add(detector.object);
    cages.push(detector.cage);
    return { angle, hue };
  });

  return {
    object,
    detectors,
    /** Spin each detector's cage slowly around the beam, alternating direction. */
    update(time) {
      cages.forEach((cage, i) => {
        cage.rotation.z = time * 0.25 * (i % 2 ? -1 : 1);
      });
    },
  };
}
