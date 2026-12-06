// src/robots/morphologies/manta.js — manta glider.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a flat body with two wing membranes. Each wing is a small
// grid of vertices; every frame the vertices are lifted by a sine wave that
// travels from the root to the tip, which gives the slow rolling flap of a
// manta ray. A whip tail trails behind.
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const BODY = new THREE.SphereGeometry(0.7, 16, 10);
const TAIL = new THREE.CylinderGeometry(0.02, 0.06, 2.4, 5);
const TIP = new THREE.SphereGeometry(0.09, 8, 6);
const HORN = new THREE.ConeGeometry(0.1, 0.5, 6);
/** Wing size: span (root to tip) and chord (front to back) at the root. */
const SPAN = 2.3;
const CHORD = 1.6;

/**
 * One wing as a flat grid in the XZ plane, root on the body, tip at x = side * SPAN.
 * @param {1|-1} side - +1 right wing, -1 left wing
 */
function createWing(side, material) {
  // PlaneGeometry is in XY; 6 columns along the span, 1 row along the chord.
  // Source: https://threejs.org/docs/#api/en/geometries/PlaneGeometry
  const geometry = new THREE.PlaneGeometry(SPAN, CHORD, 6, 1);
  geometry.rotateX(-Math.PI / 2); // lay it flat
  geometry.translate((side * SPAN) / 2, 0, 0); // root at x = 0
  const position = geometry.getAttribute('position');
  position.setUsage(THREE.DynamicDrawUsage);
  // Shape the rectangle into a swept, tapering wing.
  for (let i = 0; i < position.count; i += 1) {
    const out = Math.abs(position.getX(i)) / SPAN; // 0 root .. 1 tip
    position.setZ(i, position.getZ(i) * (1 - 0.82 * out) - out * 0.75);
  }
  const rest = Float32Array.from(position.array); // unflapped shape
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false; // vertices move every frame
  return {
    mesh,
    flap(t) {
      for (let i = 0; i < position.count; i += 1) {
        const out = Math.abs(rest[i * 3]) / SPAN;
        // The wave reaches the tip later than the root, and is larger there.
        position.setY(i, Math.sin(t * 2.3 - out * 1.5) * 0.75 * out ** 1.3);
      }
      position.needsUpdate = true;
    },
  };
}

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  const body = new THREE.Mesh(BODY, materials.hull);
  body.scale.set(0.95, 0.32, 1.5); // flattened and stretched along the travel direction

  const wings = [createWing(1, materials.membrane), createWing(-1, materials.membrane)];

  const tail = new THREE.Mesh(TAIL, materials.glowDim);
  tail.rotation.x = Math.PI / 2; // cylinder axis from +Y to the travel axis
  tail.position.z = -2.1;
  const tailTip = new THREE.Mesh(TIP, materials.glowStrong);
  tailTip.position.z = -3.3;

  // Two forward-pointing horns, like a manta's cephalic fins.
  const horns = [-1, 1].map((side) => {
    const horn = new THREE.Mesh(HORN, materials.glow);
    horn.rotation.x = Math.PI / 2; // point along +Z
    horn.position.set(side * 0.35, 0, 1.15);
    return horn;
  });

  const core = createCore(materials, 0.34);
  core.group.position.set(0, 0.22, 0.45);

  group.add(body, wings[0].mesh, wings[1].mesh, tail, tailTip, ...horns, core.group);

  return {
    group,
    core,
    radius: 2.2,
    update(t) {
      wings[0].flap(t);
      wings[1].flap(t);
      // The body rises as the wings push down.
      body.position.y = Math.sin(t * 2.3 + 2.2) * 0.07;
      tail.rotation.z = Math.sin(t * 1.4) * 0.12;
      core.update(t);
    },
  };
}
