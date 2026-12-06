// src/scene/beams.js — the two counter-rotating particle beams inside the ring.
//
// Global context: a collider stores two beams travelling in opposite
// directions and brings them together at the detectors. Here each beam is a
// train of bright "bunches" with fading tails, racing around the ring.
//
// Local explanation: all bunches of both beams are one THREE.Points object.
// Nothing is moved on the CPU: each vertex knows its phase around the ring,
// its position in the bunch's tail and its direction, and the vertex shader
// computes where it is from a single time uniform.
// Technique: vertex-shader animation of points, as in the three.js
// "custom attributes points" example.
// Source: https://threejs.org/examples/#webgl_custom_attributes_points
import * as THREE from 'three';
import { RING_RADIUS } from './cameraPath.js';

/** Bunches per beam, and points per bunch (head + tail). */
const BUNCHES = 44;
const TAIL_POINTS = 16;
/** Laps of the ring per second. One lap takes about half a minute. */
export const BEAM_SPEED = 0.032;

const BEAM_VERTEX = /* glsl */ `
  uniform float uTime;      // animation seconds
  uniform float uSize;      // head size in device pixels at distance 1
  uniform float uMinSize;   // smallest point drawn
  uniform float uMaxSize;   // largest point drawn
  uniform float uRadius;    // ring radius
  uniform float uSpeed;     // laps per second
  uniform vec3 uColorA;     // colour of the beam going one way
  uniform vec3 uColorB;     // colour of the beam going the other way
  attribute float aPhase;   // where on the ring this bunch starts, 0..1
  attribute float aTail;    // 0 = head of the bunch, 1 = end of its tail
  attribute float aDir;     // +1 or -1: direction of travel
  attribute float aJitter;  // -1..1: small fixed offset so bunches are not a perfect line
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Angle around the ring: the head advances with time, tail points trail behind it.
    float lap = aPhase + aDir * (uTime * uSpeed - aTail * 0.0035);
    float angle = lap * 6.28318530718;
    // The two beams sit side by side in the pipe.
    float radius = uRadius + aDir * 0.1 + aJitter * 0.04;
    vec3 world = vec3(cos(angle) * radius, aJitter * 0.05, sin(angle) * radius);

    vec4 view = viewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * view;

    // Tail points shrink and fade toward the end of the tail.
    float size = uSize * (1.0 - aTail * 0.7) / -view.z;
    gl_PointSize = clamp(size, uMinSize, uMaxSize);
    vAlpha = (1.0 - aTail) * (1.0 - aTail) * clamp(size / uMinSize, 0.35, 1.0);
    vColor = aDir > 0.0 ? uColorA : uColorB;
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float strength = pow(max(0.0, 1.0 - d * 2.0), 1.8);
    // A white-hot centre on a coloured glow.
    vec3 color = mix(vColor, vec3(1.0), strength * strength * 0.7);
    gl_FragColor = vec4(color, strength * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * @param {object} options
 * @param {number} options.pixelRatio - renderer pixel ratio
 * @returns {{object: THREE.Points, update:(dt:number, time:number)=>void, setPixelRatio:(r:number)=>void}}
 */
export function createBeams({ pixelRatio }) {
  const count = 2 * BUNCHES * TAIL_POINTS; // two beams
  const phase = new Float32Array(count);
  const tail = new Float32Array(count);
  const dir = new Float32Array(count);
  const jitter = new Float32Array(count);

  let i = 0;
  for (const direction of [1, -1]) {
    for (let b = 0; b < BUNCHES; b += 1) {
      // Bunches are evenly spaced, with the two beams offset by half a gap.
      const start = (b + (direction > 0 ? 0 : 0.5)) / BUNCHES;
      // A fixed pseudo-random offset per bunch (golden-ratio sequence, no RNG needed).
      const wobble = ((b * 0.618034) % 1) * 2 - 1;
      for (let t = 0; t < TAIL_POINTS; t += 1) {
        phase[i] = start;
        tail[i] = t / (TAIL_POINTS - 1);
        dir[i] = direction;
        jitter[i] = wobble;
        i += 1;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  // three.js needs a `position` attribute to know the vertex count; the real
  // positions are computed in the vertex shader.
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geometry.setAttribute('aTail', new THREE.BufferAttribute(tail, 1));
  geometry.setAttribute('aDir', new THREE.BufferAttribute(dir, 1));
  geometry.setAttribute('aJitter', new THREE.BufferAttribute(jitter, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: BEAM_VERTEX,
    fragmentShader: BEAM_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 560 * pixelRatio },
      uMinSize: { value: 2.5 * pixelRatio },
      uMaxSize: { value: 46 * pixelRatio },
      uRadius: { value: RING_RADIUS },
      uSpeed: { value: BEAM_SPEED },
      uColorA: { value: new THREE.Color('#6ff3ff') }, // cyan beam
      uColorB: { value: new THREE.Color('#ff6fd8') }, // magenta beam
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    // The beams run inside the opaque magnet tubes. Skipping the depth test lets
    // their glow shine through the hardware, as if the pipe were white-hot.
    // Source: https://threejs.org/docs/#api/en/materials/Material.depthTest
    depthTest: false,
  });

  const object = new THREE.Points(geometry, material);
  object.frustumCulled = false; // positions live in the shader, so CPU culling would be wrong
  object.renderOrder = 2; // draw after the ring so the additive glow lands on top of it

  return {
    object,
    update(dt, time) {
      material.uniforms.uTime.value = time;
    },
    setPixelRatio(ratio) {
      material.uniforms.uSize.value = 560 * ratio;
      material.uniforms.uMinSize.value = 2.5 * ratio;
      material.uniforms.uMaxSize.value = 46 * ratio;
    },
  };
}
