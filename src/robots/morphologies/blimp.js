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
import * as THREE from 'three';
import { createMaterials, createCore } from '../parts.js';

const ENVELOPE = new THREE.SphereGeometry(1, 20, 14);
const RIB = new THREE.TorusGeometry(1, 0.035, 5, 28);
const FIN = new THREE.BoxGeometry(0.05, 0.7, 0.7);
const GONDOLA = new THREE.BoxGeometry(0.55, 0.32, 1);
const PROP = new THREE.BoxGeometry(0.9, 0.08, 0.03);
const CABLE = new THREE.CylinderGeometry(0.015, 0.015, 1.5, 4).translate(0, -0.75, 0); // hangs from y = 0
const PRONG = new THREE.ConeGeometry(0.05, 0.4, 4);
const CRYSTAL = new THREE.OctahedronGeometry(0.3);
/** Envelope half-sizes: radius across, and half-length along the travel direction. */
const ACROSS = 0.8;
const ALONG = 1.9;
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

  const envelope = new THREE.Mesh(ENVELOPE, materials.hull);
  envelope.scale.set(ACROSS, ACROSS, ALONG);

  // Ribs: hoops around the envelope, each sized to the ellipsoid at its position.
  const ribs = [-0.5, 0, 0.5].map((along) => {
    const rib = new THREE.Mesh(RIB, materials.glow);
    rib.position.z = along * ALONG;
    rib.scale.setScalar(ACROSS * Math.sqrt(1 - along * along) * 1.01);
    return rib;
  });

  // Three tail fins, 120 degrees apart, each turned about the long axis.
  const fins = [0, 1, 2].map((i) => {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / 3) * Math.PI * 2;
    const fin = new THREE.Mesh(FIN, materials.glowDim);
    fin.position.set(0, 0.55, -1.55);
    pivot.add(fin);
    return pivot;
  });

  const propeller = new THREE.Group();
  propeller.position.z = -ALONG - 0.05;
  const bladeA = new THREE.Mesh(PROP, materials.glow);
  const bladeB = new THREE.Mesh(PROP, materials.glow);
  bladeB.rotation.z = Math.PI / 2;
  propeller.add(bladeA, bladeB);

  const gondola = new THREE.Mesh(GONDOLA, materials.hull);
  gondola.position.y = -0.95;
  const core = createCore(materials, 0.32);
  core.group.position.set(0, -0.95, 0.62); // the pilot, at the front of the gondola

  // The pendulum: cable, claw and cargo, hanging from under the gondola.
  const pendulum = new THREE.Group();
  pendulum.position.y = -1.1;
  const cable = new THREE.Mesh(CABLE, materials.glowDim);
  const prongs = [0, 1, 2].map((i) => {
    const pivot = new THREE.Group();
    pivot.position.y = -1.5;
    pivot.rotation.y = (i / 3) * Math.PI * 2;
    const prong = new THREE.Mesh(PRONG, materials.glow);
    prong.position.set(0.2, -0.15, 0);
    prong.rotation.z = 0.5; // splayed outward around the cargo
    pivot.add(prong);
    return pivot;
  });
  const cargo = createCargo(palette, materials);
  cargo.position.y = -2.05;
  // The hook: the point between the tips of the prongs, where a heavier load is slung from.
  const hook = new THREE.Object3D();
  hook.position.y = -1.85;
  pendulum.add(cable, ...prongs, cargo, hook);

  group.add(envelope, ...ribs, ...fins, propeller, gondola, core.group, pendulum);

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
