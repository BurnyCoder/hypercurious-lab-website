// src/robots/morphologies/crane.js — origami crane.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a paper crane made of a few flat-shaded facets: a diamond
// body, a neck with a folded beak, a raised tail and two triangular wings that
// hinge at the body. Glowing lines along the creases (EdgesGeometry) give the
// folded-paper look.
// Source: https://threejs.org/docs/#api/en/geometries/EdgesGeometry
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const BODY = new THREE.OctahedronGeometry(0.6);
const NECK = new THREE.ConeGeometry(0.14, 1.5, 4);
const BEAK = new THREE.ConeGeometry(0.09, 0.5, 4);
const TAIL = new THREE.ConeGeometry(0.17, 1.4, 4);

/** A wing: one triangle, hinge edge along Z at x = 0, tip out at x = side * 2.1. */
function createWingGeometry(side) {
  return new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0.55),
    new THREE.Vector3(0, 0, -0.55),
    new THREE.Vector3(side * 2.1, 0, -0.3),
  ]);
}
const WINGS = { 1: createWingGeometry(1), '-1': createWingGeometry(-1) };
for (const geometry of Object.values(WINGS)) geometry.computeVertexNormals();

/** A paper part: the facet mesh plus glowing lines on its creases. */
function paper(geometry, materials) {
  const mesh = new THREE.Mesh(geometry, materials.facet);
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), materials.line));
  return mesh;
}

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  const body = paper(BODY, materials);
  body.scale.set(0.55, 0.5, 1.5); // stretch the octahedron into a long diamond

  // A cone's axis is +Y; rotating about X by an angle tips it toward +Z.
  const neck = paper(NECK, materials);
  neck.rotation.x = 0.75; // up and forward
  neck.position.set(0, 0.5, 0.95);
  const beak = paper(BEAK, materials);
  beak.rotation.x = 2.0; // forward and down from the top of the neck
  beak.position.set(0, 0.98, 1.66);
  const tail = paper(TAIL, materials);
  tail.rotation.x = -0.9; // up and back
  tail.position.set(0, 0.42, -1.05);

  const wings = [1, -1].map((side) => {
    const wing = paper(WINGS[side], materials);
    wing.position.set(side * 0.12, 0.18, 0);
    return { wing, side };
  });

  const core = createCore(materials, 0.3);
  core.group.position.set(0, 0.5, 0.1);

  group.add(body, neck, beak, tail, wings[0].wing, wings[1].wing, core.group);

  return {
    group,
    core,
    radius: 2.1,
    update(t) {
      // Wings fold up and down about their hinge; the body rises on the down-stroke.
      const stroke = Math.sin(t * 2.6);
      for (const { wing, side } of wings) wing.rotation.z = side * (0.25 + stroke * 0.6);
      group.position.y = -stroke * 0.08;
      core.update(t);
    },
  };
}
