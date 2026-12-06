// src/scene/glyphs.js — drifting maths-glyph "asteroids".
//
// Global context: pure whimsy for a lab that studies the science of AI: the
// space around the collider is littered with slowly tumbling mathematical
// symbols instead of rocks.
//
// Local explanation: all glyphs are one THREE.Points object (one draw call).
// The symbols are drawn once into a 4x4 grid on a canvas (a texture atlas);
// each point picks its cell, and the fragment shader rotates the point's
// square around its centre to make the symbol tumble.
// Point sprites with gl_PointCoord: https://threejs.org/docs/#api/en/materials/PointsMaterial
// Canvas as texture: https://threejs.org/docs/#api/en/textures/CanvasTexture
import * as THREE from 'three';
import { RING_RADIUS } from './cameraPath.js';
import { oklchToLinearRgb } from '../core/color.js';
import { mulberry32 } from './galaxy.js';

/** Sixteen symbols, laid out row by row in the atlas. */
export const GLYPHS = ['∑', '∂', 'λ', 'π', '∇', '∞', '∫', 'ψ', 'θ', 'ε', 'Δ', 'ℏ', 'σ', 'φ', '∀', '∃'];
const GRID = 4; // the atlas is GRID x GRID cells
const CELL = 64; // pixels per cell

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSize;     // device pixels at distance 1
  uniform float uMaxSize;
  attribute float aCell;   // which atlas cell, 0..15
  attribute float aSpin;   // tumbling speed in rad/s (signed)
  attribute float aScale;  // relative size
  varying vec3 vColor;
  varying float vCell;
  varying float vAngle;
  varying float vFade;

  void main() {
    // A slow bob so the field is never quite still.
    vec3 p = position;
    p.y += sin(uTime * 0.25 + position.x * 0.05) * 1.5;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    float size = uSize * aScale / -view.z;
    gl_PointSize = min(size, uMaxSize);
    // Glyphs too small to read fade out instead of becoming noise.
    vFade = smoothstep(5.0, 12.0, size);
    vColor = color;
    vCell = aCell;
    vAngle = uTime * aSpin;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec3 vColor;
  varying float vCell;
  varying float vAngle;
  varying float vFade;

  void main() {
    // Rotate the point's square about its centre.
    vec2 c = gl_PointCoord - 0.5;
    float s = sin(vAngle);
    float k = cos(vAngle);
    vec2 r = vec2(c.x * k - c.y * s, c.x * s + c.y * k) * 1.42 + 0.5; // 1.42: keep corners inside while turning
    if (r.x < 0.0 || r.x > 1.0 || r.y < 0.0 || r.y > 1.0) discard;
    // Cell (column, row) -> texture coordinates. Row 0 is the top of the canvas,
    // which is v = 1 in a texture uploaded with the default flipY.
    float column = mod(vCell, ${GRID}.0);
    float row = floor(vCell / ${GRID}.0);
    vec2 uv = vec2((column + r.x) / ${GRID}.0, 1.0 - (row + r.y) / ${GRID}.0);
    float alpha = texture2D(uAtlas, uv).a * vFade * 0.6;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Draw the 16 symbols into a canvas, white on transparent. */
function createAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = GRID * CELL;
  canvas.height = GRID * CELL;
  const ctx = canvas.getContext('2d');
  ctx.font = `bold ${CELL * 0.72}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  GLYPHS.forEach((glyph, i) => {
    ctx.fillText(glyph, ((i % GRID) + 0.5) * CELL, (Math.floor(i / GRID) + 0.54) * CELL);
  });
  return new THREE.CanvasTexture(canvas);
}

/**
 * @param {object} options
 * @param {number} options.count - number of glyphs (quality tier)
 * @param {number} options.pixelRatio
 * @returns {null | {object: THREE.Points, update:(time:number)=>void, setPixelRatio:(r:number)=>void}}
 *   null where there is no DOM to draw the atlas on (unit tests in Node)
 */
export function createGlyphs({ count, pixelRatio }) {
  if (typeof document === 'undefined') return null;
  const random = mulberry32(2718);

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cells = new Float32Array(count);
  const spins = new Float32Array(count);
  const scales = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    // Scatter in a wide band around the ring, so glyphs drift past during the lap.
    const angle = random() * Math.PI * 2;
    const radius = RING_RADIUS + (random() * 2 - 1) * 34;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = (random() * 2 - 1) * 20;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    colors.set(oklchToLinearRgb(0.86, 0.12, random() * 360), i * 3);
    cells[i] = Math.floor(random() * GLYPHS.length);
    spins[i] = (random() * 2 - 1) * 0.5;
    scales[i] = 0.6 + random() * 0.9;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aCell', new THREE.BufferAttribute(cells, 1));
  geometry.setAttribute('aSpin', new THREE.BufferAttribute(spins, 1));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 900 * pixelRatio },
      uMaxSize: { value: 90 * pixelRatio },
      uAtlas: { value: createAtlas() },
    },
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });

  const object = new THREE.Points(geometry, material);
  return {
    object,
    update(time) {
      material.uniforms.uTime.value = time;
      object.rotation.y = time * 0.004; // the whole field drifts slowly round the galaxy
    },
    setPixelRatio(ratio) {
      material.uniforms.uSize.value = 900 * ratio;
      material.uniforms.uMaxSize.value = 90 * ratio;
    },
  };
}
