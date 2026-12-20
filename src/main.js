// src/main.js — entry point of the Hypercurious Lab website.
//
// Global context: index.html already contains all text (rendered at build
// time). This file loads fonts and styles and then starts the optional layers,
// each in its own clearly named phase. Every phase is progressive enhancement:
// if one fails, the readable page underneath is unaffected.
//
// Data flow per frame (one shared loop, src/core/loop.js):
//   scroll position -> flight progress (src/core/scroll.js)
//                   -> ring map and ship marker (src/hud)
//                   -> pose of each platform: bob, lean in flight (src/platforms)
//                   -> backdrop sketches of the platforms in view (src/sketches)
//                   -> camera pose, robots, scene render (src/scene, src/robots)
// Outside the loop: the hologram viewer (src/lightbox) opens on a button click.

// Self-hosted variable fonts (no third-party font requests).
// Source: https://fontsource.org/docs/getting-started/variable
import '@fontsource-variable/unbounded'; // display: lab name, platform titles
import '@fontsource-variable/atkinson-hyperlegible-next'; // body text
import '@fontsource-variable/jetbrains-mono'; // labels, HUD

// All site styles (see src/styles/index.css for the order).
import './styles/index.css';

import { createLoop } from './core/loop.js';
import { createScrollTracker } from './core/scroll.js';
import { detectTier, lowerTier, createFrameMonitor, TIERS } from './core/quality.js';
import { createPlatforms } from './platforms/platforms.js';
import { createHud } from './hud/hud.js';

const root = document.documentElement;

/** Read the JSON data island rendered by build/render-html.js. */
function readSiteData() {
  return JSON.parse(document.getElementById('site-data').textContent);
}

/**
 * A quality tier pinned in the address bar, e.g. `?quality=low`, or null.
 * Useful for comparing tiers and for devices that are misjudged.
 */
function pinnedQuality() {
  const wanted = new URLSearchParams(window.location.search).get('quality');
  return wanted && Object.hasOwn(TIERS, wanted) ? wanted : null;
}

/** Phase: decide how much this device should draw. */
function detectQuality() {
  return detectTier({
    width: window.innerWidth,
    // Source: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/pointer
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
    cores: navigator.hardwareConcurrency,
    memory: navigator.deviceMemory, // Chromium only; undefined elsewhere (defaults apply)
  });
}

/**
 * Phase: start the WebGL backdrop. three.js is loaded with a dynamic import so
 * the text page is interactive before the 3D code arrives.
 * @returns {Promise<object|null>} scene API, or null without WebGL
 */
async function initScene(tier, stations) {
  const { createScene } = await import('./scene/index.js');
  const scene = createScene({
    canvas: document.getElementById('collider'),
    settings: TIERS[tier],
    stations,
  });
  if (scene) root.classList.add('webgl-on'); // hides the CSS starfield, fades the canvas in
  return scene;
}

/**
 * Phase: launch the robot fleet into the scene and make the robots clickable.
 * @param {object} scene - scene API from initScene()
 * @param {string} tier - quality tier name
 * @param {number} stations - number of platforms
 * @returns {Promise<object>} fleet API
 */
async function initRobots(scene, tier, stations) {
  const { createFleet } = await import('./robots/fleet.js');
  const fleet = createFleet({ count: TIERS[tier].robots, stations });
  scene.addUpdater(fleet);

  /** The robot under a pointer event, or -1. Robots hidden behind page content do not count. */
  const robotUnder = (event) => {
    if (event.target.closest?.('.platform__deck, .hud, a, button, dialog, [popover], .hero__art')) return -1;
    const x = (event.clientX / window.innerWidth) * 2 - 1;
    const y = -((event.clientY / window.innerHeight) * 2 - 1);
    return fleet.pick(x, y, scene.camera);
  };
  // Clicking (or tapping) a robot sends it into a barrel roll.
  window.addEventListener('click', (event) => fleet.barrelRoll(robotUnder(event)));
  // Show a hand cursor over a robot, so visitors discover they can be clicked.
  window.addEventListener('pointermove', (event) => root.classList.toggle('robot-hover', robotUnder(event) >= 0), {
    passive: true,
  });
  return fleet;
}

/**
 * Phase: the animated backdrop behind each platform's text. The sketches are
 * loaded with a dynamic import, like the 3D code, so they never delay the text.
 * @param {Element[]} platforms - the platform articles, in page order
 * @param {{hue:number}[]} projects - site data for the same platforms
 * @param {number} pixelRatio - canvas buffer pixels per CSS pixel
 * @returns {Promise<{update:(dt:number, time:number)=>void}>} sketch runner
 */
async function initSketches(platforms, projects, pixelRatio) {
  const [{ createSketchRunner }, { SKETCHES }] = await Promise.all([
    import('./sketches/runner.js'),
    import('./sketches/index.js'),
  ]);
  const items = platforms
    .map((platform, index) => ({
      canvas: platform.querySelector('.platform__sketch'),
      sketch: platform.dataset.sketch, // id written by build/render-html.js
      hue: projects[index].hue,
      // .platform--left has its text on the left and the backdrop on the right.
      textSide: platform.classList.contains('platform--left') ? 'left' : 'right',
    }))
    .filter((item) => item.canvas);
  return createSketchRunner({ items, registry: SKETCHES, pixelRatio });
}

/**
 * Phase: the hologram viewer for the projects' real figures. Loaded on its
 * own so the page does not wait for it; until it arrives (or without
 * JavaScript) the hologram buttons are plain links to the first figure.
 * @param {{index:number, title:string, hue:number, figures:object[]}[]} projects - site data
 * @returns {Promise<object>} lightbox API
 */
async function initLightbox(projects) {
  const { createLightbox } = await import('./lightbox/lightbox.js');
  return createLightbox({ projects });
}

/**
 * Where an element is on screen, in normalised device coordinates (-1..1, +y
 * up), or null if it is outside the viewport.
 * @param {Element|undefined} element
 */
function screenBox(element) {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > window.innerHeight) return null;
  return {
    left: (rect.left / window.innerWidth) * 2 - 1,
    right: (rect.right / window.innerWidth) * 2 - 1,
    top: 1 - (rect.top / window.innerHeight) * 2,
    bottom: 1 - (rect.bottom / window.innerHeight) * 2,
  };
}

async function main() {
  root.classList.add('js'); // lets CSS enable JS-only presentation

  const data = readSiteData();
  const hero = document.querySelector('.hero');
  const platforms = [...document.querySelectorAll('.platform')];
  const loop = createLoop();

  // Phase: platform motion (fly-in, bob, lean in flight) and the floating title letters.
  const craft = createPlatforms({ platforms, heroTitle: document.getElementById('lab-name') });

  const pinned = pinnedQuality();
  let tier = pinned ?? detectQuality();
  const scene = await initScene(tier, platforms.length).catch((error) => {
    console.warn('Hypercurious Lab: 3D backdrop unavailable, using the CSS starfield.', error);
    return null;
  });

  const fleet = scene
    ? await initRobots(scene, tier, platforms.length).catch((error) => {
        console.warn('Hypercurious Lab: the robot fleet could not launch.', error);
        return null;
      })
    : null;
  // Phase: animated backdrops. Their canvases are as sharp as the 3D scene is
  // allowed to be on this device (the tier's cap), never sharper than the screen.
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio
  const sketchPixelRatio = Math.min(window.devicePixelRatio || 1, TIERS[tier].pixelRatioCap);
  const sketches = await initSketches(platforms, data.projects, sketchPixelRatio).catch((error) => {
    console.warn('Hypercurious Lab: the animated backdrops could not start.', error);
    return null;
  });

  // Phase: hologram viewer. Not awaited: nothing else depends on it.
  let lightbox = null;
  initLightbox(data.projects)
    .then((viewer) => {
      lightbox = viewer;
    })
    .catch((error) => console.warn('Hypercurious Lab: the hologram viewer could not start.', error));

  /** The decks the probe robot inspects: one per platform. */
  const decks = platforms.map((platform) => platform.querySelector('.platform__deck'));

  // Phase: heads-up display (live ring map, collision counter, pause button).
  const hud = createHud({
    hud: document.querySelector('.hud'),
    stations: platforms.length,
    onPauseToggle: (paused) => setMotionPaused(paused),
  });
  if (scene) scene.setCollisionListener((count) => hud.collision(count));

  /**
   * The one switch for all decorative motion: the WebGL scene and robots (the
   * loop's clock stops), CSS animations (.motion-paused) and the button's label.
   */
  function setMotionPaused(paused) {
    loop.setPaused(paused);
    root.classList.toggle('motion-paused', paused);
    hud.setPaused(paused);
    scene?.invalidate(); // redraw once in the new state
  }
  // Visitors who prefer reduced motion start paused: a still scene that only
  // follows scroll. They can still press the button to turn motion on.
  // Source: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  setMotionPaused(reducedMotion.matches);
  reducedMotion.addEventListener('change', (event) => setMotionPaused(event.matches));

  const scroll = createScrollTracker({
    hero,
    platforms,
    onFocus(index) {
      craft.setFocus(index);
      // A platform took focus: celebrate with a collision in its colour.
      if (scene && index >= 1 && !loop.paused) scene.collide(data.projects[index - 1].hue);
    },
  });

  // Pointer position in normalised device coordinates (-1..1, +y up), shared
  // by the camera parallax and the platforms.
  const pointer = { x: 0, y: 0 };
  window.addEventListener(
    'pointermove',
    (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
      scene?.setPointer(pointer.x, pointer.y);
    },
    { passive: true },
  );

  if (scene) {
    // Step down a quality tier if frames are consistently slow.
    const monitor = createFrameMonitor({
      onSlow() {
        const next = lowerTier(tier);
        if (next === tier) return;
        tier = next;
        scene.applySettings(TIERS[tier]);
        fleet?.setCount(TIERS[tier].robots);
      },
    });
    loop.onFrame((frameMs) => {
      // A tier pinned in the address bar is never changed automatically.
      if (!loop.paused && !pinned) monitor.sample(frameMs);
    });
  }

  // Optional speed readout for checking a device: add ?stats to the address.
  if (new URLSearchParams(window.location.search).has('stats')) {
    import('./hud/stats.js').then(({ createStats, graphicsName }) =>
      createStats({ loop, getTier: () => tier, hardware: graphicsName(scene?.renderer.getContext()) }),
    );
  }

  // The single per-frame task: read scroll, then move and draw everything.
  const motionState = { lag: 0, pointer };
  loop.add((dt, time, realDt) => {
    scroll.update(realDt, loop.paused);
    hud.update(scroll.progress, scroll.focus);
    motionState.lag = scroll.lag;
    craft.update(dt, time, motionState);
    if (sketches) sketches.update(dt, time);
    // Tell the probe robot where the platform in view is (one layout read per frame).
    if (fleet) fleet.setFocus(screenBox(decks[scroll.focus - 1]));
    if (scene) scene.update(dt, time, scroll.progress);
  });
  loop.start();

  // Exposed for debugging in the browser console and for visual checks.
  window.__lab = { data, loop, scroll, scene, fleet, hud, sketches, get lightbox() { return lightbox; }, get tier() { return tier; } };
}

main();
