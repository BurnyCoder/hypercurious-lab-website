// src/robots/morphologies/blimp.js — blimp with a dangling claw.
//
// Global context: one of the twelve robot body plans (see jellyfish.js for the
// shared contract: build(palette) -> { group, core, radius, update }).
//
// Local explanation: a slow airship: an ellipsoid envelope with glowing ribs,
// three tail fins, a propeller and a gondola where the brain core rides as the
// pilot. A cable hangs below with a three-pronged claw that carries a maths
// glyph as cargo; cable and cargo swing like a pendulum. The glyph is drawn
// once into a small canvas and shown as a sprite (an image that always faces
// the camera). Source: https://threejs.org/docs/#api/en/objects/Sprite
//
// Parts that share a material and never move against each other are one mesh:
// their geometries are moved into place once and merged, because every mesh
// is a draw call per frame, and the blimp is in the fleet of every quality
// tier since it carries the collider's magnets (see ROSTER in fleet.js).
// Source: https://threejs.org/docs/#examples/en/utils/BufferGeometryUtils.mergeGeometries
//         https://threejs.org/docs/#api/en/core/BufferGeometry.translate
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMaterials, createCore } from '../parts.js';

/** Envelope half-sizes: radius across, and half-length along the travel direction. */
const ACROSS = 0.8;
const ALONG = 1.9;
/** A third of a turn: fins and claw prongs come in threes. */
const THIRD = (Math.PI * 2) / 3;
const THREE_TIMES = [0, 1, 2];

// The hull: the ellipsoid envelope, and the gondola under it.
const HULL = mergeGeometries([new THREE.SphereGeometry(1, 20, 14).scale(ACROSS, ACROSS, ALONG), new THREE.BoxGeometry(0.55, 0.32, 1).translate(0, -0.95, 0)]);
// Ribs: hoops around the envelope, each sized to the ellipsoid at its place along it.
const RIBS = mergeGeometries(
  [-0.5, 0, 0.5].map((along) => {
    const size = ACROSS * Math.sqrt(1 - along * along) * 1.01;
    return new THREE.TorusGeometry(1, 0.035, 5, 28).scale(size, size, size).translate(0, 0, along * ALONG);
  }),
);
// Three tail fins, a third of a turn apart about the long axis.
const FINS = mergeGeometries(THREE_TIMES.map((i) => new THREE.BoxGeometry(0.05, 0.7, 0.7).translate(0, 0.55, -1.55).rotateZ(i * THIRD)));
// The propeller: two blades at a right angle.
const BLADE = new THREE.BoxGeometry(0.9, 0.08, 0.03);
const BLADES = mergeGeometries([BLADE, BLADE.clone().rotateZ(Math.PI / 2)]);
const CABLE = new THREE.CylinderGeometry(0.015, 0.015, 1.5, 4).translate(0, -0.75, 0); // hangs from y = 0
// The claw at the cable's end: three prongs, splayed outward around the load.
const CLAW = mergeGeometries(THREE_TIMES.map((i) => new THREE.ConeGeometry(0.05, 0.4, 4).rotateZ(0.5).translate(0.2, -0.15, 0).rotateY(i * THIRD).translate(0, -1.5, 0)));
const CRYSTAL = new THREE.OctahedronGeometry(0.3);
/** Cargo glyphs; each blimp picks one from its hue. */
const GLYPHS = ['∑', '∂', 'λ', 'π', '∇', '∞', '∫', 'ψ'];

/**
 * The cargo: a maths glyph on a sprite. Without a DOM (unit tests in Node)
 * there is no canvas to draw on, so a glowing crystal is used instead.
 */
function createCargo(palette, materials) {
  if (typeof document === 'undefined') return new THREE.Mesh(CRYSTAL, materials.glowStrong);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 104px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = palette.css('strong');
  ctx.shadowBlur = 14; // soft glow around the glyph
  ctx.fillStyle = palette.css('accent');
  ctx.fillText(GLYPHS[Math.round(palette.hue / 18) % GLYPHS.length], 64, 68);
  // Source: https://threejs.org/docs/#api/en/textures/CanvasTexture
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // the canvas holds sRGB colours
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.setScalar(0.95);
  return sprite;
}

export function build(palette) {
  const materials = createMaterials(palette);
  const group = new THREE.Group();

  const hull = new THREE.Mesh(HULL, materials.hull);
  const ribs = new THREE.Mesh(RIBS, materials.glow);
  const fins = new THREE.Mesh(FINS, materials.glowDim);
  const propeller = new THREE.Mesh(BLADES, materials.glow);
  propeller.position.z = -ALONG - 0.05;
  const core = createCore(materials, 0.32);
  core.group.position.set(0, -0.95, 0.62); // the pilot, at the front of the gondola

  // The pendulum: cable, claw and cargo, hanging from under the gondola.
  const pendulum = new THREE.Group();
  pendulum.position.y = -1.1;
  const cable = new THREE.Mesh(CABLE, materials.glowDim);
  const claw = new THREE.Mesh(CLAW, materials.glow);
  const cargo = createCargo(palette, materials);
  cargo.position.y = -2.05;
  // The hook: the point between the tips of the prongs, where a heavier load is slung from.
  const hook = new THREE.Object3D();
  hook.position.y = -1.85;
  pendulum.add(cable, claw, cargo, hook);

  group.add(hull, ribs, fins, propeller, core.group, pendulum);

  return {
    group,
    core,
    radius: 2.2,
    /** The glyph in the claw; the fleet hides it on a blimp that carries magnets instead. */
    cargo,
    /** Where a load hangs from, and how far that is below the robot's middle when the cable hangs straight. */
    hook,
    hookDrop: -pendulum.position.y - hook.position.y,
    update(t) {
      propeller.rotation.z = t * 9;
      // Two swings at slightly different rates trace a slow figure, like a real hanging load.
      pendulum.rotation.x = Math.sin(t * 1.3) * 0.22;
      pendulum.rotation.z = Math.cos(t * 1.1) * 0.16;
      group.rotation.x = Math.sin(t * 0.5) * 0.05; // gentle pitching
      core.update(t);
    },
  };
}
