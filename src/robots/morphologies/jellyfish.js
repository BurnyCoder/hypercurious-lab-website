// src/robots/morphologies/jellyfish.js — jellyfish drone.
//
// Global context: one of the twelve robot body plans flown by
// src/robots/fleet.js. Every body plan exports build(palette) and returns
// { group, core, radius, update(t, dt) }, faces +Z and is about 2 units big.
//
// Local explanation: a see-through bell that pulses (squash and stretch), a
// glowing rim, the shared brain core inside, and eight cable tentacles that
// trail behind and undulate. The tentacles are one LineSegments object whose
// vertices are rewritten every frame.
import * as THREE from 'three';
import { createMaterials, createCore, createThreads } from '../parts.js';

// Upper half of a sphere: the dome. (radius, width segs, height segs, phi start, phi length, theta start, theta length)
// Source: https://threejs.org/docs/#api/en/geometries/SphereGeometry
const BELL = new THREE.SphereGeometry(1.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const RIM = new THREE.TorusGeometry(1.3, 0.06, 6, 32);
const TENTACLES = 8;
const SEGMENTS = 10;

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  // The jellyfish is modelled with its axis on +Y (dome up), then tipped
  // forward so the dome leads along +Z.
  const body = new THREE.Group();
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const bell = new THREE.Mesh(BELL, materials.membrane);
  const rim = new THREE.Mesh(RIM, materials.glow);
  rim.rotation.x = Math.PI / 2; // torus lies in XY by default; lay it flat under the dome
  const core = createCore(materials, 0.5);
  core.group.position.y = 0.5;
  const tentacles = createThreads(TENTACLES, SEGMENTS, materials.line);
  body.add(bell, rim, core.group, tentacles.object);

  return {
    group,
    core,
    radius: 1.7,
    update(t) {
      // Swim stroke: the bell flattens and widens, then snaps narrow and tall.
      const stroke = Math.sin(t * 2.4);
      bell.scale.set(1 + 0.12 * stroke, 1 - 0.16 * stroke, 1 + 0.12 * stroke);
      rim.scale.set(1 + 0.12 * stroke, 1 + 0.12 * stroke, 1);
      core.update(t);

      // Tentacles hang from the rim and carry a wave travelling down their length.
      for (let k = 0; k < TENTACLES; k += 1) {
        const around = (k / TENTACLES) * Math.PI * 2;
        for (let j = 0; j <= SEGMENTS; j += 1) {
          const down = j / SEGMENTS; // 0 at the rim, 1 at the tip
          const reach = (1.2 + 0.12 * stroke) * (1 - 0.35 * down); // tips gather inward
          const wave = Math.sin(t * 2.2 - j * 0.7 + k) * 0.32 * down;
          tentacles.set(
            k,
            j,
            Math.cos(around) * reach + Math.cos(around + 1.6) * wave,
            -down * 2.9,
            Math.sin(around) * reach + Math.sin(around + 1.6) * wave,
          );
        }
      }
      tentacles.commit();
    },
  };
}
