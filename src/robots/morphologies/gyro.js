// src/robots/morphologies/gyro.js — armillary gyro-bot.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }). The
// fleet uses this one as the probe that visits and scans the platform in view.
//
// Local explanation: three rings nested like a gimbal (each ring is a child of
// the one outside it and turns on a different axis), with a bead riding each
// ring, around a large eye. It looks like an armillary sphere or a gyroscope.
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const RING_RADII = [1.7, 1.35, 1.0];
const RINGS = RING_RADII.map((radius) => new THREE.TorusGeometry(radius, 0.07, 8, 48));
const BEAD = new THREE.SphereGeometry(0.15, 10, 8);

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();
  const ringMaterials = [materials.glow, materials.glowStrong, materials.glowDim];

  // Build the gimbal from the outside in: each ring is parented to the previous one.
  const rings = [];
  let parent = group;
  RINGS.forEach((geometry, i) => {
    const ring = new THREE.Mesh(geometry, ringMaterials[i]);
    const bead = new THREE.Mesh(BEAD, materials.hull);
    bead.position.x = RING_RADII[i]; // sits on the ring
    ring.add(bead);
    parent.add(ring);
    rings.push(ring);
    parent = ring;
  });

  const core = createCore(materials, 0.62);
  group.add(core.group);

  return {
    group,
    core,
    radius: 1.8,
    update(t) {
      // Each ring turns about a different axis at a different rate.
      rings[0].rotation.x = t * 0.9;
      rings[1].rotation.y = t * 1.3;
      rings[2].rotation.x = t * 1.7;
      core.update(t);
    },
  };
}
