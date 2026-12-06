// src/robots/morphologies/cubeSwarm.js — reconfiguring cube swarm.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: 27 small cubes that act as one robot. Every few seconds
// they fly from one formation to the next (a 3x3x3 block, a ring, a helix, a
// sphere shell, three crossed bars), each cube leaving a little later than the
// one before so the change ripples through the swarm. The cubes are one
// InstancedMesh with a per-cube colour.
// (Inspired by modular self-reconfiguring robots such as MIT's M-Blocks,
//  https://news.mit.edu/2019/self-transforming-robot-blocks-jump-spin-flip-identify-each-other-1030 )
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const CUBES = 27;
const CUBE = new THREE.BoxGeometry(0.3, 0.3, 0.3);
/** Seconds each formation lasts, including the flight to the next one. */
const PERIOD = 4.2;
/** Fraction of the period spent flying to the next formation. */
const MOVE = 0.4;

/** The formations: each a list of 27 positions. */
function createFormations() {
  const block = [];
  for (let x = -1; x <= 1; x += 1) for (let y = -1; y <= 1; y += 1) for (let z = -1; z <= 1; z += 1) block.push(new THREE.Vector3(x, y, z).multiplyScalar(0.62));

  const ring = [];
  const helix = [];
  const shell = [];
  const bars = [];
  for (let i = 0; i < CUBES; i += 1) {
    const u = i / CUBES;
    ring.push(new THREE.Vector3(Math.cos(u * Math.PI * 2) * 1.7, Math.sin(u * Math.PI * 2) * 1.7, 0));
    helix.push(new THREE.Vector3(Math.cos(u * Math.PI * 5) * 0.75, Math.sin(u * Math.PI * 5) * 0.75, (u - 0.5) * 3.6));
    // Fibonacci lattice: evenly spread points on a sphere (equal steps in
    // height, golden-ratio steps in longitude).
    // Source: A. González, "Measurement of areas on a sphere using Fibonacci
    // and latitude-longitude lattices", https://arxiv.org/abs/0912.4540
    const polar = Math.acos(1 - (2 * (i + 0.5)) / CUBES);
    const azimuth = Math.PI * (1 + Math.sqrt(5)) * i;
    shell.push(new THREE.Vector3().setFromSphericalCoords(1.6, polar, azimuth));
    // Three bars of nine cubes along X, Y and Z.
    const along = ((i % 9) - 4) * 0.42;
    bars.push(new THREE.Vector3(i < 9 ? along : 0, i >= 9 && i < 18 ? along : 0, i >= 18 ? along : 0));
  }
  return [block, ring, helix, shell, bars];
}
const FORMATIONS = createFormations();

const dummy = new THREE.Object3D();
/** Smooth ease in and out, 0..1. */
const ease = (x) => x * x * (3 - 2 * x);

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();
  const swarm = new THREE.Group(); // turns slowly as a whole

  // White base colour: the per-instance colour then shows unchanged.
  const cubes = new THREE.InstancedMesh(CUBE, new THREE.MeshBasicMaterial({ color: '#ffffff' }), CUBES);
  cubes.frustumCulled = false; // instances move every frame
  const tints = [materials.colors.accent, materials.colors.strong, new THREE.Color('#f4fbff')];
  for (let i = 0; i < CUBES; i += 1) cubes.setColorAt(i, tints[i % tints.length]);
  swarm.add(cubes);

  const core = createCore(materials, 0.42);
  group.add(swarm, core.group);

  return {
    group,
    core,
    radius: 1.9,
    update(t) {
      const cycle = t / PERIOD;
      const index = Math.floor(cycle);
      const within = cycle - index; // 0..1 inside this period
      const from = FORMATIONS[((index % FORMATIONS.length) + FORMATIONS.length) % FORMATIONS.length];
      const to = FORMATIONS[(((index + 1) % FORMATIONS.length) + FORMATIONS.length) % FORMATIONS.length];
      // 0 while holding the formation, rising to 1 over the last MOVE of the period.
      const moving = Math.max(0, (within - (1 - MOVE)) / MOVE);

      for (let i = 0; i < CUBES; i += 1) {
        // Stagger: cube i starts later than cube i-1, but all arrive by the end.
        const own = ease(Math.min(1, Math.max(0, moving * 1.6 - (i / CUBES) * 0.6)));
        dummy.position.lerpVectors(from[i], to[i], own);
        dummy.rotation.set(t * 0.8 + i, t * 0.6 + i * 2, 0); // each cube tumbles
        dummy.updateMatrix();
        cubes.setMatrixAt(i, dummy.matrix);
      }
      cubes.instanceMatrix.needsUpdate = true;
      swarm.rotation.y = t * 0.3;
      core.update(t);
    },
  };
}
