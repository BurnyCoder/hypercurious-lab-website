// src/robots/morphologies/monocopter.js — maple-seed monocopter.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a maple seed (samara) has one wing and a heavy seed, and
// falls by spinning. This robot is the same idea: a seed pod with a single
// blade, the whole rotor autorotating about the vertical axis. A faint ring
// shows the path swept by the blade tip, like motion blur. The eye does not
// spin with the rotor, so it can keep looking at things.
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const BLADE_LENGTH = 2.6;
const POD = new THREE.SphereGeometry(0.45, 12, 10);
const TIP_LIGHT = new THREE.SphereGeometry(0.11, 8, 6);
const EDGE = new THREE.BoxGeometry(BLADE_LENGTH, 0.05, 0.06).translate(BLADE_LENGTH / 2, 0, 0);
// The ring swept by the blade tip, lying flat. (inner radius, outer radius, segments)
const SWEEP = new THREE.RingGeometry(BLADE_LENGTH - 0.3, BLADE_LENGTH + 0.03, 48).rotateX(-Math.PI / 2);

/** The blade: a flat strip, narrow at the root and broad toward the tip like a samara wing. */
function createBladeGeometry() {
  const geometry = new THREE.PlaneGeometry(BLADE_LENGTH, 0.8, 6, 1);
  geometry.rotateX(-Math.PI / 2); // lay flat (XZ plane)
  geometry.translate(BLADE_LENGTH / 2, 0, 0); // root at x = 0
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const out = position.getX(i) / BLADE_LENGTH; // 0 root .. 1 tip
    const width = 0.3 + 0.7 * Math.sin(out * Math.PI * 0.8); // widest at ~60% span
    // Keep the leading edge (z = +0.4) straight; only the trailing edge bulges.
    position.setZ(i, 0.4 - (0.4 - position.getZ(i)) * width);
  }
  geometry.computeVertexNormals();
  return geometry;
}
const BLADE = createBladeGeometry();

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  // Everything that spins.
  const rotor = new THREE.Group();
  const pod = new THREE.Mesh(POD, materials.hull);
  const blade = new THREE.Mesh(BLADE, materials.facet);
  const edge = new THREE.Mesh(EDGE, materials.glow); // glowing leading edge
  edge.position.z = 0.4;
  const tipLight = new THREE.Mesh(TIP_LIGHT, materials.glowStrong);
  tipLight.position.set(BLADE_LENGTH, 0, 0.2);
  // The blade assembly is tilted up a little (the "coning angle" of a rotor).
  const arm = new THREE.Group();
  arm.rotation.z = 0.16;
  arm.add(blade, edge, tipLight);
  rotor.add(pod, arm);

  const sweep = new THREE.Mesh(SWEEP, materials.membrane);
  sweep.position.y = 0.4; // height of the tilted blade's tip

  const core = createCore(materials, 0.5);
  core.group.position.y = -0.1;

  group.add(rotor, sweep, core.group);

  return {
    group,
    core,
    radius: 2.3,
    update(t) {
      rotor.rotation.y = t * 7; // about one turn per second
      // The whole craft wobbles slowly, like a spinning top precessing.
      group.rotation.x = Math.sin(t * 0.9) * 0.14;
      group.rotation.z = Math.cos(t * 0.7) * 0.14;
      core.update(t);
    },
  };
}
