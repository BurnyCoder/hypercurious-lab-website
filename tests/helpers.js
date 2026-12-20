// tests/helpers.js — checks shared by more than one test file.
import * as THREE from 'three';

/** True if every transform in the object tree, and every vertex that is rewritten while it runs, is a finite number. */
export function allFinite(object) {
  let finite = true;
  object.updateMatrixWorld(true);
  object.traverse((child) => {
    if (!child.matrixWorld.elements.every(Number.isFinite)) finite = false;
    // Geometry that is rewritten every frame must stay finite too.
    const position = child.geometry?.getAttribute?.('position');
    if (position && position.usage === THREE.DynamicDrawUsage && !position.array.every(Number.isFinite)) finite = false;
    if (child.isInstancedMesh && !child.instanceMatrix.array.every(Number.isFinite)) finite = false;
  });
  return finite;
}

/**
 * Where the copies of an instanced mesh are: the position of each by its
 * index, and nothing for a copy that is hidden. A copy is hidden by a
 * transform that squashes it to no size, so its first axis has no length.
 * @param {THREE.InstancedMesh} mesh
 * @returns {(THREE.Vector3|undefined)[]}
 */
export function copyPositions(mesh) {
  const matrix = new THREE.Matrix4();
  return Array.from({ length: mesh.count }, (_, index) => {
    mesh.getMatrixAt(index, matrix);
    const [x, y, z] = matrix.elements; // the first column: the copy's own X axis
    // Source: https://threejs.org/docs/#api/en/math/Vector3.setFromMatrixPosition
    return x || y || z ? new THREE.Vector3().setFromMatrixPosition(matrix) : undefined;
  });
}

/**
 * How many draw calls an object tree costs per frame: three.js issues one for
 * every visible mesh, line set, point set and sprite, and an instanced mesh
 * counts once however many copies it holds.
 * Source: https://threejs.org/docs/#api/en/objects/InstancedMesh
 *         https://threejs.org/docs/#api/en/core/Object3D.traverseVisible
 */
export function drawCalls(root) {
  let count = 0;
  root.traverseVisible((part) => {
    if (part.isMesh || part.isLine || part.isPoints || part.isSprite) count += 1;
  });
  return count;
}

/** Where the magnets of a set (src/scene/magnets.js) are: the middle of each, nothing for a hidden one. */
export const magnetPositions = (set) => copyPositions(set.tubes);

/** The first animation time, in steps of 0.05 s, at which `test(time)` holds. */
export function firstTime(test) {
  for (let time = 0; time < 2000; time += 0.05) if (test(time)) return time;
  throw new Error('firstTime: the condition never held');
}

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
