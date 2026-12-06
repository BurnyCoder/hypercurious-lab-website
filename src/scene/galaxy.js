// src/scene/galaxy.js — the spiral galaxy, the distant stars and the nebula glow.
//
// Global context: the galaxy is the thing the collider encircles. It is drawn
// as one THREE.Points cloud (one draw call) whose particles are placed along
// spiral arms on the CPU once and then rotated on the GPU every frame.
//
// Technique: "galaxy generator" / "animated galaxy" from Bruno Simon's
// Three.js Journey (particles on branches with power-law scatter; rotation and
// size attenuation in the vertex shader; a soft disc in the fragment shader).
// Source: https://threejs-journey.com/lessons/animated-galaxy
// three.js API used: https://threejs.org/docs/#api/en/objects/Points
//                    https://threejs.org/docs/#api/en/materials/ShaderMaterial
import * as THREE from 'three';
import { GALAXY_RADIUS } from './cameraPath.js';

/** Number of spiral arms. */
const BRANCHES = 4;
/** How tightly the arms wind: radians of twist per world unit of radius. */
const SPIN = 0.045;
/** Fraction of particles that form the central bulge instead of the arms. */
const BULGE_FRACTION = 0.17;
/** Star sprite sizes in CSS pixels: size at distance 1, smallest drawn, largest drawn. */
const POINT_SIZE = 420;
const MIN_POINT = 2.2;
const MAX_POINT = 11;

/**
 * Deterministic pseudo-random generator (mulberry32), so the galaxy looks the
 * same on every visit and in every screenshot.
 * Source: https://github.com/bryc/code/blob/master/jshash/PRNGs.md#mulberry32
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Vertex shader: rotate each star around the galactic centre (inner stars
// faster, like a real disc), project it, and size it by distance.
const GALAXY_VERTEX = /* glsl */ `
  uniform float uTime;        // seconds of animation time
  uniform float uSize;        // base point size in device pixels at distance 1
  uniform float uMinSize;     // smallest point drawn, in device pixels
  uniform float uMaxSize;     // cap on point size, to bound fill rate up close
  attribute float aScale;     // per-star size multiplier, 0..1
  varying vec3 vColor;
  varying float vFade;        // brightness correction for stars that would be sub-pixel

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);

    // Differential rotation: angular speed falls off with radius.
    float dist = length(world.xz);
    float angle = atan(world.z, world.x) + uTime * 0.55 / (dist * 0.06 + 1.6);
    world.x = cos(angle) * dist;
    world.z = sin(angle) * dist;

    vec4 view = viewMatrix * world;
    gl_Position = projectionMatrix * view;

    // Perspective size attenuation: size is inversely proportional to depth.
    float size = uSize * (0.35 + aScale) / -view.z;
    // A point smaller than a pixel may cover no pixel centre and vanish, so
    // distant stars are drawn at a minimum size and dimmed instead of shrunk
    // (same light, spread over the minimum footprint).
    vFade = clamp(size / uMinSize, 0.18, 1.0);
    gl_PointSize = clamp(size, uMinSize, uMaxSize);

    vColor = color; // per-vertex colour attribute (enabled by vertexColors: true)
  }
`;

// Fragment shader: each point is a soft glowing disc. With additive blending
// overlapping stars add up to the bright core.
const GALAXY_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vFade;

  void main() {
    // Distance from the centre of the point sprite, 0 at the centre, 0.5 at the edge.
    float d = length(gl_PointCoord - 0.5);
    // Soft falloff, sharpened so each star has a bright core and a faint halo.
    float strength = pow(max(0.0, 1.0 - d * 2.0), 2.4);
    gl_FragColor = vec4(vColor, strength * vFade * 0.72);
    // Convert to the renderer's output colour space when drawing straight to
    // the screen (no-op when an OutputPass does it after bloom).
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Build the galaxy particle cloud.
 * @param {object} options
 * @param {number} options.count - number of stars
 * @param {number} options.pixelRatio - renderer pixel ratio (sizes are in device pixels)
 * @returns {{object: THREE.Points, update: (time:number)=>void, setPixelRatio: (r:number)=>void}}
 */
export function createGalaxy({ count, pixelRatio }) {
  const random = mulberry32(20261206);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const scales = new Float32Array(count);

  // Colours are defined in sRGB hex; THREE.Color converts them to the linear
  // working space that vertex colours are expected in.
  const core = new THREE.Color('#ffd9a8'); // warm old stars in the centre
  const inner = new THREE.Color('#ff9a6b');
  const outer = new THREE.Color('#4f6dff'); // young blue stars in the arms
  const pink = new THREE.Color('#ff6fd8'); // star-forming regions
  const cyan = new THREE.Color('#6ff3ff');
  const tint = new THREE.Color();

  // Signed power-law scatter: most values near 0, a few far out.
  const scatter = (power) => random() ** power * (random() < 0.5 ? 1 : -1);

  const bulgeCount = Math.floor(count * BULGE_FRACTION);
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (i < bulgeCount) {
      // Central bulge: a squashed ball, densest in the middle.
      const r = GALAXY_RADIUS * 0.2 * random() ** 1.7;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1); // uniform direction on a sphere
      positions[i3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i3 + 1] = Math.cos(phi) * r * 0.55;
      positions[i3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
      tint.copy(core).lerp(inner, random() * 0.6);
    } else {
      // Spiral arms: pick an arm, a radius, wind the arm by radius, then scatter.
      const r = GALAXY_RADIUS * random() ** 1.35; // denser toward the centre
      const branch = ((i % BRANCHES) / BRANCHES) * Math.PI * 2;
      const angle = branch + r * SPIN;
      const spread = GALAXY_RADIUS * 0.11 * (0.35 + r / GALAXY_RADIUS); // arms widen outward
      positions[i3] = Math.cos(angle) * r + scatter(2.6) * spread;
      positions[i3 + 1] = scatter(2.6) * spread * 0.32; // thin disc
      positions[i3 + 2] = Math.sin(angle) * r + scatter(2.6) * spread;
      tint.copy(inner).lerp(outer, Math.min(1, r / GALAXY_RADIUS + 0.1));
      // A sprinkle of vivid pink and cyan regions along the arms.
      const sparkle = random();
      if (sparkle < 0.045) tint.lerp(pink, 0.8);
      else if (sparkle < 0.08) tint.lerp(cyan, 0.7);
    }
    colors[i3] = tint.r;
    colors[i3 + 1] = tint.g;
    colors[i3 + 2] = tint.b;
    scales[i] = random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: GALAXY_VERTEX,
    fragmentShader: GALAXY_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: POINT_SIZE * pixelRatio },
      uMinSize: { value: MIN_POINT * pixelRatio },
      uMaxSize: { value: MAX_POINT * pixelRatio },
    },
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending, // overlapping stars brighten each other
    depthWrite: false, // transparent sprites must not occlude each other
  });

  const object = new THREE.Points(geometry, material);
  object.frustumCulled = false; // the shader moves vertices, so the CPU-side bounds are not reliable

  return {
    object,
    /** Advance the rotation. */
    update(time) {
      material.uniforms.uTime.value = time;
    },
    /** Point sizes are in device pixels, so they follow the renderer's pixel ratio. */
    setPixelRatio(ratio) {
      material.uniforms.uSize.value = POINT_SIZE * ratio;
      material.uniforms.uMinSize.value = MIN_POINT * ratio;
      material.uniforms.uMaxSize.value = MAX_POINT * ratio;
    },
  };
}

/**
 * Distant static stars on a huge shell around everything, for depth.
 * Uses the built-in PointsMaterial with fixed pixel size.
 * Source: https://threejs.org/docs/#api/en/materials/PointsMaterial
 * @param {object} options
 * @param {number} options.count
 * @param {number} options.pixelRatio
 */
export function createBackgroundStars({ count, pixelRatio }) {
  const random = mulberry32(7);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const tint = new THREE.Color();
  const palette = ['#ffffff', '#cfd8ff', '#ffe9c2', '#b9f6ff', '#ffd0f4'];
  for (let i = 0; i < count; i += 1) {
    // Uniform direction on a sphere, radius 900..1500.
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    const r = 900 + random() * 600;
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    positions[i * 3 + 1] = Math.cos(phi) * r;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    // Random brightness so the field has faint and bright stars.
    tint.set(palette[Math.floor(random() * palette.length)]).multiplyScalar(0.12 + random() ** 2 * 0.6);
    colors[i * 3] = tint.r;
    colors[i * 3 + 1] = tint.g;
    colors[i * 3 + 2] = tint.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 1.5 * pixelRatio,
    sizeAttenuation: false, // constant size in pixels regardless of distance
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  return { object: new THREE.Points(geometry, material), material };
}

/**
 * A soft round glow texture drawn with a 2D canvas radial gradient.
 * Source: https://threejs.org/docs/#api/en/textures/CanvasTexture
 */
function createGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,0.6)');
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.24)');
  gradient.addColorStop(0.65, 'rgba(255,255,255,0.05)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Large, faint coloured glows far behind the galaxy, plus a warm glow at its core.
 * Sprites always face the camera, so a few of them read as volumetric haze.
 * Source: https://threejs.org/docs/#api/en/objects/Sprite
 * @returns {{object: THREE.Group, glowTexture: THREE.Texture}}
 */
export function createNebulae() {
  const glowTexture = createGlowTexture();
  const group = new THREE.Group();
  // [x, y, z, scale, colour, opacity]
  const blobs = [
    [-620, 240, -520, 640, '#7a46ff', 0.16],
    [700, -180, -300, 560, '#00c8ff', 0.1],
    [200, 320, 760, 520, '#ff5fd2', 0.09],
    [-500, -260, 620, 600, '#3140ff', 0.12],
    [0, 0, 0, 64, '#ffd2a0', 0.5], // galactic core
  ];
  for (const [x, y, z, scale, color, opacity] of blobs) {
    const material = new THREE.SpriteMaterial({
      map: glowTexture,
      color,
      opacity,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(scale);
    group.add(sprite);
  }
  return { object: group, glowTexture };
}
