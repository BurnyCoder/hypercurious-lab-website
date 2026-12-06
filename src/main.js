// src/main.js — entry point of the Hypercurious Lab website.
//
// Global context: index.html already contains all text (rendered at build
// time). This file loads fonts and styles and then starts the optional layers,
// each in its own clearly named phase. Every phase is progressive enhancement:
// if one fails, the readable page underneath is unaffected.
//
// Data flow per frame (one shared loop, src/core/loop.js):
//   scroll position -> flight progress (src/core/scroll.js)
//                   -> camera pose + scene render (src/scene)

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
    if (event.target.closest?.('.platform__deck, .hud, a, button, dialog')) return -1;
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

  // Visitors who prefer reduced motion get a still scene that only follows scroll.
  // Source: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const loop = createLoop();
  loop.setPaused(reducedMotion.matches);
  reducedMotion.addEventListener('change', (event) => loop.setPaused(event.matches));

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
  /** The decks the probe robot inspects: one per platform. */
  const decks = platforms.map((platform) => platform.querySelector('.platform__deck'));

  const scroll = createScrollTracker({
    hero,
    platforms,
    // A platform took focus: celebrate with a collision in its colour.
    onFocus(index) {
      if (scene && index >= 1 && !loop.paused) scene.collide(data.projects[index - 1].hue);
    },
  });

  if (scene) {
    // Pointer position in normalised device coordinates for camera parallax.
    window.addEventListener(
      'pointermove',
      (event) => scene.setPointer((event.clientX / window.innerWidth) * 2 - 1, -((event.clientY / window.innerHeight) * 2 - 1)),
      { passive: true },
    );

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

  // The single per-frame task: read scroll, then draw.
  loop.add((dt, time, realDt) => {
    scroll.update(realDt, loop.paused);
    // Tell the probe robot where the platform in view is (one layout read per frame).
    if (fleet) fleet.setFocus(screenBox(decks[scroll.focus - 1]));
    if (scene) scene.update(dt, time, scroll.progress);
  });
  loop.start();

  // Exposed for debugging in the browser console and for visual checks.
  window.__lab = { data, loop, scroll, scene, fleet, get tier() { return tier; } };
}

main();
