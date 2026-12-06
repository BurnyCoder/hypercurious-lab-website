// src/robots/morphologies/brittleStar.js — brittle-star spinner.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a brittle star is a sea animal with a small disc and five
// thin, jointed arms. This robot stands on edge like a wheel and cartwheels
// forward; each arm is a chain of five segments whose joints curl in a
// travelling wave. All 25 segments are one InstancedMesh, with each segment's
// transform recomputed every frame by walking along the arm (forward
// kinematics: each joint adds its bend to the direction of the next segment).
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const ARMS = 5;
const JOINTS = 5;
const SEGMENT_LENGTH = 0.46;
const DISC_RADIUS = 0.55;
const DISC = new THREE.CylinderGeometry(DISC_RADIUS, DISC_RADIUS, 0.22, 10);
// A segment: a bar along its local X axis.
const SEGMENT = new THREE.BoxGeometry(SEGMENT_LENGTH, 0.14, 0.18);
const TIP = new THREE.SphereGeometry(0.1, 8, 6);

const dummy = new THREE.Object3D();

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  // The star is modelled flat in the XZ plane (disc axis = +Y), then stood on
  // edge so that it rolls along +Z like a wheel.
  const wheel = new THREE.Group();
  wheel.rotation.z = Math.PI / 2;
  const spin = new THREE.Group(); // turns about the disc's axis
  wheel.add(spin);

  const disc = new THREE.Mesh(DISC, materials.hull);
  const segments = new THREE.InstancedMesh(SEGMENT, materials.facet, ARMS * JOINTS);
  const tips = new THREE.InstancedMesh(TIP, materials.glowStrong, ARMS);
  segments.frustumCulled = false; // instances move every frame
  tips.frustumCulled = false;
  spin.add(disc, segments, tips);

  const core = createCore(materials, 0.42);
  group.add(wheel, core.group);

  return {
    group,
    core,
    radius: 2.4,
    update(t) {
      spin.rotation.y = t * 2.4; // the cartwheel

      for (let k = 0; k < ARMS; k += 1) {
        let heading = (k / ARMS) * Math.PI * 2; // direction of the arm in the disc plane
        let x = Math.cos(heading) * DISC_RADIUS; // where the arm leaves the disc
        let z = Math.sin(heading) * DISC_RADIUS;
        for (let j = 0; j < JOINTS; j += 1) {
          // Each joint bends a little; the bend travels outward along the arm.
          heading += Math.sin(t * 3 - j * 0.9 + k * 1.3) * 0.42;
          const dx = Math.cos(heading) * SEGMENT_LENGTH;
          const dz = Math.sin(heading) * SEGMENT_LENGTH;
          dummy.position.set(x + dx / 2, 0, z + dz / 2); // middle of this segment
          // Rotating about Y by -heading turns local +X to (cos heading, 0, sin heading).
          dummy.rotation.set(0, -heading, 0);
          dummy.scale.setScalar(1 - j * 0.11); // arms taper
          dummy.updateMatrix();
          segments.setMatrixAt(k * JOINTS + j, dummy.matrix);
          x += dx;
          z += dz;
        }
        tips.setMatrixAt(k, dummy.matrix.makeTranslation(x, 0, z));
      }
      segments.instanceMatrix.needsUpdate = true;
      tips.instanceMatrix.needsUpdate = true;
      core.update(t);
    },
  };
}
