// tests/helpers.js — checks shared by more than one test file.
import * as THREE from 'three';

/**
 * Objects whose material three.js would draw twice per frame although once
 * gives the same picture.
 *
 * Global context: three.js draws a see-through, double-sided material in two
 * passes (back faces, then front faces) so the faces blend in a sensible
 * order, and to do so it flags the material as changed twice per frame, which
 * costs a shader-program lookup each time. With additive blending and no depth
 * writing the order of the faces cannot change the result (addition is
 * commutative), so the second pass buys nothing; `forceSinglePass` turns it off.
 * Source: WebGLRenderer.renderObject in three (src/renderers/WebGLRenderer.js)
 *         https://threejs.org/docs/#api/en/materials/Material.forceSinglePass
 * @param {THREE.Object3D} root
 * @returns {string[]} one entry per offending object
 */
export function drawnTwiceForNothing(root) {
  const found = [];
  root.traverse((object) => {
    for (const material of [].concat(object.material ?? [])) {
      const twoPasses = material.transparent && material.side === THREE.DoubleSide && !material.forceSinglePass;
      const orderCannotMatter = material.blending === THREE.AdditiveBlending && material.depthWrite === false;
      if (twoPasses && orderCannotMatter) found.push(`${object.type} with ${material.type}`);
    }
  });
  return found;
}
