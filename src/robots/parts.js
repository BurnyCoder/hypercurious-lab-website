// src/robots/parts.js — parts shared by every robot body plan.
//
// Global context: the fleet (src/robots/fleet.js) flies a dozen very different
// robots through the WebGL scene. What makes them read as one species is what
// they share: the same materials, tinted from the site palette, and the same
// glowing "brain" core with a single eye. Those live here.
//
// Local explanation: every body plan is built facing +Z (its forward
// direction) at roughly unit scale; the fleet scales and steers it.
// Materials: https://threejs.org/docs/#api/en/materials/MeshStandardMaterial
//            https://threejs.org/docs/#api/en/materials/MeshBasicMaterial
import * as THREE from 'three';

/** THREE.Color from one level of a palette made by paletteFor() in src/core/color.js. */
export function colorOf(palette, level) {
  // palette.linear() returns linear-sRGB, which is three.js's working colour space.
  return new THREE.Color().setRGB(...palette.linear(level));
}

/**
 * The materials a robot is made of.
 * @param {object} palette - from paletteFor(hue)
 */
export function createMaterials(palette) {
  // Glow colours are dimmed a little: at full strength the bloom pass turns
  // small bright parts into featureless blobs.
  const accent = colorOf(palette, 'accent').multiplyScalar(0.72);
  const strong = colorOf(palette, 'strong').multiplyScalar(0.85);
  const dim = colorOf(palette, 'dim');
  const deep = colorOf(palette, 'deep');
  return {
    /**
     * Lit hull, tinted toward the robot's colour. It also glows a little by
     * itself (emissive), so a robot stays readable against dark space even
     * where the scene's lights do not reach it.
     */
    hull: new THREE.MeshStandardMaterial({
      color: deep.clone().lerp(new THREE.Color('#c4ccec'), 0.55),
      metalness: 0.35,
      roughness: 0.45,
      emissive: dim,
      emissiveIntensity: 0.45,
    }),
    /** Faceted, paper-like surface: for folded and crystal shapes. */
    facet: new THREE.MeshStandardMaterial({
      color: accent.clone().lerp(new THREE.Color('#ffffff'), 0.2),
      metalness: 0.1,
      roughness: 0.7,
      flatShading: true,
      side: THREE.DoubleSide,
      emissive: dim,
      emissiveIntensity: 0.18,
    }),
    /** Unlit glow (picked up by bloom). */
    glow: new THREE.MeshBasicMaterial({ color: accent }),
    glowStrong: new THREE.MeshBasicMaterial({ color: strong }),
    glowDim: new THREE.MeshBasicMaterial({ color: dim }),
    /** See-through glowing membrane: bells, wings, blur discs. */
    membrane: new THREE.MeshBasicMaterial({
      color: strong,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      // One pass: three.js draws a see-through double-sided material twice per
      // frame (back faces, then front) and looks its shader program up again each
      // time. Added light gives the same sum in any order, so once is enough.
      // Source: https://threejs.org/docs/#api/en/materials/Material.forceSinglePass
      forceSinglePass: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    /** Glowing threads: tentacles, cables. */
    line: new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 }),
    colors: { accent, strong, dim, deep },
  };
}

// Geometries shared by all cores (module-level, built once).
const BRAIN_CAGE = new THREE.IcosahedronGeometry(1, 1);
const BRAIN_GLOW = new THREE.IcosahedronGeometry(0.6, 2);
const EYE_BALL = new THREE.SphereGeometry(0.42, 16, 12);
const EYE_PUPIL = new THREE.SphereGeometry(0.2, 12, 8);
// Off-white, kept below the bloom threshold so the pupil stays visible.
const WHITE = new THREE.MeshBasicMaterial({ color: '#aebbd0' });
const PUPIL = new THREE.MeshBasicMaterial({ color: '#080414' });

/**
 * The glowing brain with one eye that every robot carries.
 * The eye sits on a pivot at the centre of the brain, so turning the pivot
 * slides the eyeball over the brain's surface toward whatever it looks at.
 * @param {object} materials - from createMaterials()
 * @param {number} [radius=0.5] - radius of the brain cage
 * @returns {{group: THREE.Group, eye: THREE.Group, update:(t:number)=>void}}
 */
export function createCore(materials, radius = 0.5) {
  const group = new THREE.Group();
  group.scale.setScalar(radius);

  // Wireframe cage around a pulsing inner light: the "brain".
  const cage = new THREE.Mesh(BRAIN_CAGE, new THREE.MeshBasicMaterial({ color: materials.colors.accent, wireframe: true }));
  const light = new THREE.Mesh(BRAIN_GLOW, materials.glowStrong);

  // Eye pivot: +Z of the pivot is the gaze direction.
  const eye = new THREE.Group();
  const ball = new THREE.Mesh(EYE_BALL, WHITE);
  ball.position.z = 0.78;
  const pupil = new THREE.Mesh(EYE_PUPIL, PUPIL);
  pupil.position.z = 1.05;
  eye.add(ball, pupil);

  group.add(cage, light, eye);
  return {
    group,
    eye,
    /** Pulse the inner light and turn the cage slowly. */
    update(t) {
      light.scale.setScalar(1 + 0.14 * Math.sin(t * 3.1));
      cage.rotation.y = t * 0.6;
      cage.rotation.x = t * 0.37;
    },
  };
}

/**
 * A set of glowing threads (tentacles, arms, cables) drawn as one LineSegments
 * object: a single draw call however many threads there are.
 * @param {number} threads - number of threads
 * @param {number} segments - line segments per thread
 * @param {THREE.Material} material
 * @returns {{object: THREE.LineSegments, set:(thread:number, point:number, x:number, y:number, z:number)=>void, commit:()=>void}}
 *   set() writes point `point` (0..segments) of a thread; commit() uploads.
 */
export function createThreads(threads, segments, material) {
  // Each segment needs its own two vertices (LineSegments does not share them).
  const positions = new Float32Array(threads * segments * 2 * 3);
  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attribute);
  const object = new THREE.LineSegments(geometry, material);
  object.frustumCulled = false; // vertices move every frame; skip stale bounds
  return {
    object,
    set(thread, point, x, y, z) {
      const base = thread * segments * 2;
      // Point p ends segment p-1 and starts segment p. Written element by
      // element: this runs hundreds of times per frame, so no temporary arrays.
      if (point > 0) {
        const o = (base + (point - 1) * 2 + 1) * 3;
        positions[o] = x;
        positions[o + 1] = y;
        positions[o + 2] = z;
      }
      if (point < segments) {
        const o = (base + point * 2) * 3;
        positions[o] = x;
        positions[o + 1] = y;
        positions[o + 2] = z;
      }
    },
    commit() {
      attribute.needsUpdate = true;
    },
  };
}
