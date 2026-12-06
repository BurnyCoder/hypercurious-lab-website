// src/robots/morphologies/serpent.js — segmented serpent.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a head (the brain core, with two antennae) followed by a
// chain of faceted segments, each wearing a glowing ring. The chain follows a
// travelling sine wave, so the body slithers. Segments and rings are two
// InstancedMesh objects: two draw calls for the whole body.
// Source: https://threejs.org/docs/#api/en/objects/InstancedMesh
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const SEGMENTS = 16;
const SEGMENT = new THREE.IcosahedronGeometry(0.4, 0);
const RING = new THREE.TorusGeometry(0.5, 0.045, 5, 14);
const ANTENNA = new THREE.ConeGeometry(0.05, 0.7, 5);

// Reusable helpers for placing instances (no allocation per frame).
const dummy = new THREE.Object3D();
const next = new THREE.Vector3();

/** Position of chain point i at time t (i = 0 is just behind the head). */
function chainPoint(target, i, t) {
  const grow = Math.min(1, (i + 1) / 4); // the wave starts small at the neck
  return target.set(
    Math.sin(t * 3.2 - i * 0.55) * 0.55 * grow,
    Math.cos(t * 2.1 - i * 0.4) * 0.28 * grow,
    -0.65 - i * 0.58,
  );
}

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  const core = createCore(materials, 0.55);
  const antennae = [-1, 1].map((side) => {
    const antenna = new THREE.Mesh(ANTENNA, materials.glow);
    antenna.position.set(side * 0.3, 0.45, 0.25);
    antenna.rotation.set(0.5, 0, -side * 0.45); // swept up and outward
    return antenna;
  });

  const segments = new THREE.InstancedMesh(SEGMENT, materials.facet, SEGMENTS);
  const rings = new THREE.InstancedMesh(RING, materials.glowStrong, SEGMENTS);
  // Instances move every frame, so the bounding sphere would go stale.
  segments.frustumCulled = false;
  rings.frustumCulled = false;

  group.add(core.group, ...antennae, segments, rings);

  return {
    group,
    core,
    radius: 2,
    update(t) {
      for (let i = 0; i < SEGMENTS; i += 1) {
        chainPoint(dummy.position, i, t);
        // Turn each segment to face the next one, so rings sit across the body.
        dummy.lookAt(chainPoint(next, i + 1, t));
        const taper = 1 - (i / SEGMENTS) * 0.72; // thinner toward the tail
        dummy.scale.setScalar(taper);
        dummy.updateMatrix();
        segments.setMatrixAt(i, dummy.matrix);
        rings.setMatrixAt(i, dummy.matrix);
      }
      segments.instanceMatrix.needsUpdate = true;
      rings.instanceMatrix.needsUpdate = true;
      core.update(t);
    },
  };
}
