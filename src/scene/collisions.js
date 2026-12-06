// src/scene/collisions.js — collision events: sprays of curved particle tracks.
//
// Global context: where the beams meet, particles fly out. In a real detector
// a magnetic field along the beam bends charged particles, so their tracks are
// helices: circles when seen along the beam, the tighter the slower the
// particle. Event displays of such tracks are the iconic image of a collider,
// and this module draws stylised ones.
// (Background: "particles with high momentum travel in almost straight lines,
//  whereas those with very low momentum move forward in tight spirals",
//  https://home.cern/science/experiments/how-detector-works )
//
// Local explanation:
//   - A fixed pool of events is preallocated as one THREE.LineSegments object
//     (tracks) and one THREE.Points object (the flash). Spawning an event
//     overwrites one pool slot; nothing is allocated at run time.
//   - Each vertex stores its event's birth time and how far along its track it
//     is. The vertex shader reveals the track from the vertex outwards and
//     then fades it, so the animation costs no CPU work per frame.
//   - Track shape: a circular arc in the plane across the beam plus a steady
//     drift along the beam, i.e. a helix.
import * as THREE from 'three';
import { ringPoint, ringTangent } from './cameraPath.js';
import { oklchToLinearRgb } from '../core/color.js';
import { mulberry32 } from './galaxy.js';

/** How many events can be visible at once. */
const POOL = 8;
/** Line segments per track. */
const SEGMENTS = 22;
/** Seconds for a track to grow to full length, and total lifetime of an event. */
const GROW = 0.5;
const LIFE = 2.6;

const TRACK_VERTEX = /* glsl */ `
  uniform float uTime;
  attribute float aBirth;  // time the event started (negative = slot unused)
  attribute float aAlong;  // 0 at the collision point, 1 at the end of the track
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float age = uTime - aBirth;
    // Reveal: the track's head moves outward from the collision point.
    float revealed = step(aAlong, age / ${GROW.toFixed(2)});
    // Fade out over the second half of the event's life.
    float fade = 1.0 - smoothstep(${(LIFE * 0.35).toFixed(2)}, ${LIFE.toFixed(2)}, age);
    // Unused slots (and events not yet born) are fully transparent.
    float alive = step(0.0, age) * step(0.0, aBirth);
    vAlpha = revealed * fade * alive * (0.45 + 0.55 * (1.0 - aAlong));
    vColor = color;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRACK_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    gl_FragColor = vec4(vColor, vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const FLASH_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSize;     // device pixels at distance 1
  uniform float uMaxSize;
  attribute float aBirth;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float age = uTime - aBirth;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    // The flash swells quickly and fades within 0.7 s.
    float life = clamp(age / 0.7, 0.0, 1.0);
    gl_PointSize = min(uSize * (0.25 + life * 1.6) / -view.z, uMaxSize);
    vAlpha = (1.0 - life) * (1.0 - life) * step(0.0, age) * step(0.0, aBirth);
    vColor = color;
  }
`;

const FLASH_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float strength = pow(max(0.0, 1.0 - d * 2.0), 2.0);
    gl_FragColor = vec4(mix(vColor, vec3(1.0), strength * 0.8), strength * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * @param {object} options
 * @param {number} options.tracks - tracks per event (quality tier)
 * @param {number} options.pixelRatio
 * @returns {{object: THREE.Group, spawn:(angle:number, hue:number, time:number)=>void,
 *            update:(dt:number, time:number)=>void, setPixelRatio:(r:number)=>void, count:number}}
 */
export function createCollisions({ tracks, pixelRatio }) {
  const random = mulberry32(113);
  const verticesPerEvent = tracks * SEGMENTS * 2; // two vertices per line segment
  const total = POOL * verticesPerEvent;

  // --- Tracks ------------------------------------------------------------------
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const births = new Float32Array(total).fill(-1); // -1 marks an unused slot
  const along = new Float32Array(total);
  // `aAlong` never changes: segment s of a track spans s/SEGMENTS .. (s+1)/SEGMENTS.
  for (let v = 0; v < total; v += 1) {
    const withinTrack = v % (SEGMENTS * 2);
    along[v] = (Math.floor(withinTrack / 2) + (withinTrack % 2)) / SEGMENTS;
  }

  const trackGeometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(positions, 3);
  const colorAttribute = new THREE.BufferAttribute(colors, 3);
  const birthAttribute = new THREE.BufferAttribute(births, 1);
  // These buffers are rewritten whenever an event spawns.
  // Source: https://threejs.org/docs/#api/en/core/BufferAttribute.usage
  for (const attribute of [positionAttribute, colorAttribute, birthAttribute]) attribute.setUsage(THREE.DynamicDrawUsage);
  trackGeometry.setAttribute('position', positionAttribute);
  trackGeometry.setAttribute('color', colorAttribute);
  trackGeometry.setAttribute('aBirth', birthAttribute);
  trackGeometry.setAttribute('aAlong', new THREE.BufferAttribute(along, 1));

  const trackMaterial = new THREE.ShaderMaterial({
    vertexShader: TRACK_VERTEX,
    fragmentShader: TRACK_FRAGMENT,
    uniforms: { uTime: { value: 0 } },
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trackLines = new THREE.LineSegments(trackGeometry, trackMaterial);
  trackLines.frustumCulled = false; // slots are scattered around a galaxy-sized ring

  // --- Flashes -----------------------------------------------------------------
  const flashPositions = new Float32Array(POOL * 3);
  const flashColors = new Float32Array(POOL * 3);
  const flashBirths = new Float32Array(POOL).fill(-1);
  const flashGeometry = new THREE.BufferGeometry();
  const flashPositionAttribute = new THREE.BufferAttribute(flashPositions, 3).setUsage(THREE.DynamicDrawUsage);
  const flashColorAttribute = new THREE.BufferAttribute(flashColors, 3).setUsage(THREE.DynamicDrawUsage);
  const flashBirthAttribute = new THREE.BufferAttribute(flashBirths, 1).setUsage(THREE.DynamicDrawUsage);
  flashGeometry.setAttribute('position', flashPositionAttribute);
  flashGeometry.setAttribute('color', flashColorAttribute);
  flashGeometry.setAttribute('aBirth', flashBirthAttribute);
  const flashMaterial = new THREE.ShaderMaterial({
    vertexShader: FLASH_VERTEX,
    fragmentShader: FLASH_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 2600 * pixelRatio },
      uMaxSize: { value: 220 * pixelRatio },
    },
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flashes = new THREE.Points(flashGeometry, flashMaterial);
  flashes.frustumCulled = false;

  const object = new THREE.Group();
  object.add(trackLines, flashes);

  let nextSlot = 0; // round-robin over the pool
  let count = 0; // events spawned so far (shown in the HUD)

  /**
   * Fire a collision on the ring.
   * @param {number} angle - ring angle of the collision point (radians)
   * @param {number} hue - colour of the event in degrees
   * @param {number} time - current animation time (seconds)
   */
  function spawn(angle, hue, time) {
    const slot = nextSlot;
    nextSlot = (nextSlot + 1) % POOL;
    count += 1;

    // Local frame at the collision point: beam direction, outward radial, up.
    const origin = ringPoint(angle);
    const beam = ringTangent(angle);
    const radial = [Math.cos(angle), 0, Math.sin(angle)];

    // Three related colours for variety, plus a contrasting one for rare long tracks.
    const palette = [
      oklchToLinearRgb(0.86, 0.13, hue),
      oklchToLinearRgb(0.78, 0.19, hue),
      oklchToLinearRgb(0.9, 0.1, hue + 40),
      oklchToLinearRgb(0.85, 0.17, hue + 180),
    ];

    let v = slot * verticesPerEvent; // first vertex of this slot
    for (let track = 0; track < tracks; track += 1) {
      const straight = random() < 0.14; // a few stiff, long "muon-like" tracks
      const bendRadius = straight ? 80 + random() * 80 : 1.6 + random() ** 2 * 26;
      const charge = random() < 0.5 ? 1 : -1; // bends one way or the other
      const length = straight ? 13 + random() * 7 : 4 + random() * 9;
      const direction = random() * Math.PI * 2; // initial heading across the beam
      const drift = (random() * 2 - 1) * 0.75; // motion along the beam per unit of arc
      const color = straight ? palette[3] : palette[Math.floor(random() * 3)];
      const cosD = Math.cos(direction);
      const sinD = Math.sin(direction);

      /** World position at arc length s along this track. */
      const pointAt = (s) => {
        // Circular arc of radius bendRadius starting at the origin, heading +x.
        const x = bendRadius * Math.sin(s / bendRadius);
        const y = charge * bendRadius * (1 - Math.cos(s / bendRadius));
        // Rotate the arc to the track's initial heading in the (radial, up) plane.
        const e1 = x * cosD - y * sinD; // along the radial axis
        const e2 = x * sinD + y * cosD; // along the up axis
        const e3 = drift * s; // along the beam
        return [
          origin[0] + radial[0] * e1 + beam[0] * e3,
          origin[1] + e2,
          origin[2] + radial[2] * e1 + beam[2] * e3,
        ];
      };

      let previous = pointAt(0);
      for (let s = 1; s <= SEGMENTS; s += 1) {
        const current = pointAt((s / SEGMENTS) * length);
        for (const point of [previous, current]) {
          positions.set(point, v * 3);
          colors.set(color, v * 3);
          births[v] = time;
          v += 1;
        }
        previous = current;
      }
    }

    // Upload only this slot's part of each buffer.
    // Source: https://threejs.org/docs/#api/en/core/BufferAttribute.addUpdateRange
    const start = slot * verticesPerEvent;
    positionAttribute.addUpdateRange(start * 3, verticesPerEvent * 3);
    colorAttribute.addUpdateRange(start * 3, verticesPerEvent * 3);
    birthAttribute.addUpdateRange(start, verticesPerEvent);
    positionAttribute.needsUpdate = true;
    colorAttribute.needsUpdate = true;
    birthAttribute.needsUpdate = true;

    // The flash at the collision point.
    flashPositions.set(origin, slot * 3);
    flashColors.set(palette[1], slot * 3);
    flashBirths[slot] = time;
    flashPositionAttribute.needsUpdate = true;
    flashColorAttribute.needsUpdate = true;
    flashBirthAttribute.needsUpdate = true;
  }

  return {
    object,
    spawn,
    update(dt, time) {
      trackMaterial.uniforms.uTime.value = time;
      flashMaterial.uniforms.uTime.value = time;
    },
    setPixelRatio(ratio) {
      flashMaterial.uniforms.uSize.value = 2600 * ratio;
      flashMaterial.uniforms.uMaxSize.value = 220 * ratio;
    },
    /** Number of collisions fired so far. */
    get count() {
      return count;
    },
  };
}
