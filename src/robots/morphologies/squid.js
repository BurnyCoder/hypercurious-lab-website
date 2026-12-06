// src/robots/morphologies/squid.js — squid thruster-bot.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a cone-shaped mantle with two fins leads; the brain core
// sits behind it; eight arms stream out behind. It moves by jet pulses: on
// each pulse the mantle squeezes, a jet flare lights up and the arms snap
// together, then they drift apart again while it coasts.
import * as THREE from 'three';
import { createMaterials, createCore, createThreads } from '../parts.js';

// Cone with its tip turned from +Y to +Z (the travel direction).
const MANTLE = new THREE.ConeGeometry(0.62, 2.3, 12).rotateX(Math.PI / 2);
const FIN = new THREE.ConeGeometry(0.5, 0.9, 3).rotateX(Math.PI / 2);
const FLARE = new THREE.ConeGeometry(0.3, 1.1, 10).rotateX(-Math.PI / 2); // tip trails behind
const ARMS = 8;
const SEGMENTS = 9;
/** Jet pulses per second. */
const PULSE_RATE = 0.8;

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  const mantle = new THREE.Mesh(MANTLE, materials.hull);
  mantle.position.z = 0.75;

  const fins = [-1, 1].map((side) => {
    const fin = new THREE.Mesh(FIN, materials.membrane);
    fin.scale.set(1, 0.08, 1); // flatten the 3-sided cone into a blade
    fin.position.set(side * 0.45, 0, 1.25);
    fin.rotation.z = side * 0.25;
    return fin;
  });

  const core = createCore(materials, 0.46);
  core.group.position.z = -0.55;

  const flare = new THREE.Mesh(FLARE, materials.glowStrong);
  flare.position.z = -1.5;

  const arms = createThreads(ARMS, SEGMENTS, materials.line);
  group.add(mantle, ...fins, core.group, flare, arms.object);

  return {
    group,
    core,
    radius: 2,
    update(t) {
      // Position in the pulse cycle, 0..1; the thrust is a short bump at its start.
      const cycle = (t * PULSE_RATE) % 1;
      const thrust = cycle < 0.3 ? Math.sin((cycle / 0.3) * Math.PI) : 0;

      mantle.scale.set(1 - 0.16 * thrust, 1 - 0.16 * thrust, 1 + 0.08 * thrust);
      flare.scale.setScalar(0.05 + thrust); // nearly invisible while coasting
      const spread = 0.2 + 0.75 * (1 - thrust); // arms fan out when coasting

      for (let k = 0; k < ARMS; k += 1) {
        const around = (k / ARMS) * Math.PI * 2;
        for (let j = 0; j <= SEGMENTS; j += 1) {
          const back = j / SEGMENTS; // 0 at the body, 1 at the tip
          const reach = 0.28 + spread * Math.sin(back * Math.PI * 0.6) * 0.9;
          const wave = Math.sin(t * 3 - j * 0.8 + k * 0.9) * 0.14 * back;
          arms.set(
            k,
            j,
            Math.cos(around) * (reach + wave),
            Math.sin(around) * (reach + wave),
            -0.95 - back * 2.6,
          );
        }
      }
      arms.commit();
      core.update(t);
    },
  };
}
