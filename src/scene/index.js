// src/scene/index.js — assembles and renders the WebGL backdrop.
//
// Global context: one fixed, full-viewport canvas behind the page shows the
// galaxy, the collider ring around it, the beams, the collisions and the robot
// fleet. The camera's pose is a pure function of scroll progress
// (src/scene/cameraPath.js); this module owns the renderer and draws a frame
// whenever something changed.
//
// Local explanation:
//   - WebGLRenderer is used (not WebGPURenderer) because the scene relies on
//     ShaderMaterial and EffectComposer, which the WebGPU renderer does not
//     support. Source: https://threejs.org/manual/#en/webgpurenderer
//   - Bloom follows the official example: RenderPass -> UnrealBloomPass ->
//     OutputPass. Source: https://threejs.org/examples/#webgl_postprocessing_unreal_bloom
//   - createScene() returns null when WebGL is unavailable; the CSS starfield
//     under the canvas then remains the backdrop.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { cameraPose, stationAngle } from './cameraPath.js';
import { createGalaxy, createBackgroundStars, createNebulae } from './galaxy.js';
import { createCollider } from './collider.js';
import { createConstruction } from './construction.js';
import { createBeams } from './beams.js';
import { createCollisions } from './collisions.js';
import { createGlyphs } from './glyphs.js';

/** Background colour of space; matches --void in src/styles/tokens.css. */
const VOID_COLOR = 0x05030f;

/**
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {object} options.settings - one entry of TIERS in src/core/quality.js
 * @param {number} options.stations - number of platforms = stations on the ring
 * @returns {null | object} the scene API, or null when WebGL cannot start
 */
export function createScene({ canvas, settings, stations }) {
  let renderer;
  try {
    // Source: https://threejs.org/docs/#api/en/renderers/WebGLRenderer
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // points and bloom dominate; MSAA would only cost fill rate
      alpha: false, // opaque canvas: the browser can skip blending it with the page
      powerPreference: 'high-performance',
    });
  } catch {
    return null; // no WebGL: keep the CSS starfield
  }
  renderer.setClearColor(VOID_COLOR, 1);

  const scene = new THREE.Scene();
  // Field of view 55 degrees; far plane beyond the background star shell.
  const camera = new THREE.PerspectiveCamera(55, 1, 0.5, 4000);
  const lookTarget = new THREE.Vector3();

  let pixelRatio = Math.min(window.devicePixelRatio || 1, settings.pixelRatioCap);
  renderer.setPixelRatio(pixelRatio);

  // --- World -----------------------------------------------------------------
  const galaxy = createGalaxy({ count: settings.stars, pixelRatio });
  const backgroundStars = createBackgroundStars({ count: settings.backgroundStars, pixelRatio });
  const nebulae = createNebulae();
  const collider = createCollider({ stations });
  const beams = createBeams({ pixelRatio });
  const collisions = createCollisions({ tracks: settings.collisionTracks, pixelRatio });
  // The stretch of the ring that robots are still building.
  const construction = createConstruction({ pixelRatio });
  scene.add(nebulae.object, backgroundStars.object, galaxy.object, collider.object, construction.object, beams.object, collisions.object);
  // Maths-glyph asteroids (null where no canvas is available to draw them).
  const glyphs = createGlyphs({ count: settings.glyphs, pixelRatio });
  if (glyphs) scene.add(glyphs.object);

  // Lights for the few lit materials (magnets, robots). The galactic core acts
  // as a warm lamp in the middle; `decay: 0` keeps it from fading over the
  // galaxy-sized distances. Source: https://threejs.org/docs/#api/en/lights/PointLight
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x1a0a30, 1.1));
  const coreLight = new THREE.PointLight(0xffc890, 2.6, 0, 0);
  scene.add(coreLight);
  const keyLight = new THREE.DirectionalLight(0x9fdcff, 1.2);
  keyLight.position.set(0.4, 1, 0.3);
  scene.add(keyLight);

  // --- Post-processing (bloom), only on the tier that can afford it -----------
  let composer = null;
  function setBloom(enabled) {
    if (enabled && !composer) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      // (resolution, strength, radius, threshold)
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.35, 0.4));
      composer.addPass(new OutputPass()); // tone mapping + sRGB conversion, last
    } else if (!enabled && composer) {
      composer.dispose();
      composer = null;
    }
  }
  setBloom(settings.bloom);

  // --- Sizing ------------------------------------------------------------------
  let width = 0;
  let height = 0;
  let needsRender = true; // draw at least one frame

  /** Match the drawing buffer to the canvas's CSS size. */
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false); // false: do not touch the canvas's CSS size
    if (composer) composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    needsRender = true;
  }
  // The canvas is sized by CSS; observe it instead of the window so that only
  // real size changes trigger the (expensive) buffer reallocation.
  new ResizeObserver(resize).observe(canvas);
  resize();

  // --- Pointer parallax ----------------------------------------------------------
  const pointer = { x: 0, y: 0 }; // eased, -1..1
  const pointerTarget = { x: 0, y: 0 }; // latest raw value

  // --- Extra per-frame updaters added by other modules (the robot fleet) ---------
  const updaters = [];
  /**
   * What updaters are told about the current frame, besides dt and time.
   * `crew` goes the other way: the robot fleet writes into it where its
   * builders are, for the construction site to draw from.
   */
  const frame = { camera, progress: 0, pointer: pointerTarget, crew: construction.crew };

  let lastProgress = -1;
  let currentTime = 0; // animation time of the latest frame, for events fired between frames
  let onCollision = () => {}; // set by the HUD to count collisions

  // Each detector fires on its own irregular schedule (seconds of animation time).
  const nextFire = collider.detectors.map((_, i) => 1.2 + i * 0.9);

  /** Fire one collision at a ring angle and tell the listener. */
  function fire(angle, hue) {
    collisions.spawn(angle, hue, currentTime);
    onCollision(collisions.count);
    needsRender = true;
  }

  return {
    scene,
    camera,
    renderer,
    collider,
    construction,
    /**
     * Register something to draw and advance with the scene.
     * @param {{object?: THREE.Object3D, update:(dt:number, time:number, frame:object)=>void}} updater
     */
    addUpdater(updater) {
      if (updater.object) scene.add(updater.object);
      updaters.push(updater);
      needsRender = true;
    },
    /** Called with the running total whenever a collision fires. */
    setCollisionListener(listener) {
      onCollision = listener;
    },
    /**
     * Fire a collision in a platform's colour where the visitor can see it:
     * on the ring just ahead of the camera during the lap, otherwise at the
     * first detector.
     * @param {number} hue - degrees
     */
    collide(hue) {
      const onLap = lastProgress >= 1 && lastProgress <= stations;
      const angle = onLap ? stationAngle(lastProgress, stations) + 0.3 : collider.detectors[0].angle;
      fire(angle, hue);
    },
    /** Pointer position in normalised device coordinates (-1..1, +y up). */
    setPointer(x, y) {
      pointerTarget.x = x;
      pointerTarget.y = y;
    },
    /** Ask for a redraw even if nothing is animating (e.g. after a state change). */
    invalidate() {
      needsRender = true;
    },
    /** Switch to a cheaper tier at run time. */
    applySettings(next) {
      pixelRatio = Math.min(window.devicePixelRatio || 1, next.pixelRatioCap);
      renderer.setPixelRatio(pixelRatio);
      if (composer) composer.setPixelRatio(pixelRatio);
      galaxy.setPixelRatio(pixelRatio);
      beams.setPixelRatio(pixelRatio);
      collisions.setPixelRatio(pixelRatio);
      construction.setPixelRatio(pixelRatio);
      glyphs?.setPixelRatio(pixelRatio);
      glyphs?.object.geometry.setDrawRange(0, next.glyphs);
      // Draw only the first N stars; the buffers are in random order within the arms.
      galaxy.object.geometry.setDrawRange(0, Math.min(next.stars, galaxy.object.geometry.attributes.position.count));
      setBloom(next.bloom);
      width = 0; // force resize() to reallocate at the new pixel ratio
      resize();
      needsRender = true;
    },
    /**
     * Advance and draw one frame.
     * @param {number} dt - animation seconds since last frame (0 while paused)
     * @param {number} time - animation time in seconds
     * @param {number} progress - smoothed flight progress from the scroll tracker
     */
    update(dt, time, progress) {
      // Ease the pointer so parallax glides instead of snapping.
      const px = pointer.x + (pointerTarget.x - pointer.x) * 0.06;
      const py = pointer.y + (pointerTarget.y - pointer.y) * 0.06;
      const pointerMoved = Math.abs(px - pointer.x) + Math.abs(py - pointer.y) > 1e-4;
      pointer.x = px;
      pointer.y = py;

      // Nothing animating, camera still, pointer still: keep the last frame.
      if (dt === 0 && progress === lastProgress && !pointerMoved && !needsRender) return;
      lastProgress = progress;
      needsRender = false;

      // Camera: pose from scroll progress, then a small parallax shift.
      const pose = cameraPose(progress, { aspect: camera.aspect, stations });
      camera.position.fromArray(pose.position);
      lookTarget.fromArray(pose.target);
      camera.lookAt(lookTarget);
      camera.translateX(pointer.x * 2.4); // slide along the camera's own right axis
      camera.translateY(pointer.y * 1.5); // and up axis
      camera.lookAt(lookTarget);

      currentTime = time;
      // Periodic collisions at the detectors (only while time is running).
      if (dt > 0) {
        collider.detectors.forEach((detector, i) => {
          if (time < nextFire[i]) return;
          fire(detector.angle, detector.hue);
          nextFire[i] = time + 3 + Math.random() * 4.5;
        });
      }

      galaxy.update(time);
      collider.update(time);
      beams.update(dt, time);
      collisions.update(dt, time);
      glyphs?.update(time);
      // Extra updaters also get the camera, the flight progress and the raw pointer.
      frame.progress = progress;
      for (const updater of updaters) updater.update(dt, time, frame);
      // After the fleet: a carried magnet hangs from where the carrier is in this frame.
      construction.update(dt, time);

      if (composer) composer.render();
      else renderer.render(scene, camera);
    },
  };
}
