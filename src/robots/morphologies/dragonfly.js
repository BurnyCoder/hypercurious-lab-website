// src/robots/morphologies/dragonfly.js — dragonfly ornithopter.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a head (the brain core), a thorax, a long tapering
// abdomen with glowing bands and four narrow wings. The wings flutter quickly;
// the fore and hind pairs beat out of phase, as in a real dragonfly.
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const THORAX = new THREE.SphereGeometry(0.4, 12, 10);
// Tapered cylinder: (top radius, bottom radius, height, sides); axis is +Y.
const ABDOMEN = new THREE.CylinderGeometry(0.16, 0.05, 2.6, 8);
const BAND = new THREE.TorusGeometry(0.17, 0.035, 5, 12);
const TAIL_LIGHT = new THREE.SphereGeometry(0.1, 8, 6);
/** A wing: a narrow strip in the XZ plane with its root at x = 0. */
const WING = new THREE.PlaneGeometry(1.9, 0.42).rotateX(-Math.PI / 2).translate(0.95, 0, 0);
const BANDS = 5;

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  const core = createCore(materials, 0.38);
  core.group.position.z = 0.85;

  const thorax = new THREE.Mesh(THORAX, materials.hull);
  thorax.position.z = 0.3;

  const abdomen = new THREE.Mesh(ABDOMEN, materials.hull);
  abdomen.rotation.x = Math.PI / 2; // +Y (thick end) toward +Z, thin end trails behind
  abdomen.position.z = -1.2;

  // Glowing bands spaced along the abdomen, shrinking with it.
  const bands = new THREE.InstancedMesh(BAND, materials.glowStrong, BANDS);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < BANDS; i += 1) {
    dummy.position.set(0, 0, -0.3 - i * 0.48);
    dummy.scale.setScalar(1 - i * 0.14);
    dummy.updateMatrix();
    bands.setMatrixAt(i, dummy.matrix);
  }
  const tailLight = new THREE.Mesh(TAIL_LIGHT, materials.glow);
  tailLight.position.z = -2.55;

  // Four wings: [side, z position, phase]. Left wings are mirrored with a negative X scale.
  const wings = [
    [1, 0.5, 0],
    [-1, 0.5, 0],
    [1, 0.1, Math.PI / 2],
    [-1, 0.1, Math.PI / 2],
  ].map(([side, z, phase]) => {
    const wing = new THREE.Mesh(WING, materials.membrane);
    wing.position.set(side * 0.2, 0.28, z);
    wing.scale.x = side;
    return { wing, side, phase };
  });

  group.add(core.group, thorax, abdomen, bands, tailLight, ...wings.map((w) => w.wing));

  return {
    group,
    core,
    radius: 1.9,
    update(t) {
      for (const { wing, side, phase } of wings) {
        // 38 rad/s is about six wing beats per second: a fast flutter.
        wing.rotation.z = side * (0.15 + Math.sin(t * 38 + phase) * 0.55);
      }
      // The abdomen bobs gently, like a hovering insect balancing.
      abdomen.rotation.z = Math.sin(t * 1.7) * 0.05;
      core.update(t);
    },
  };
}
