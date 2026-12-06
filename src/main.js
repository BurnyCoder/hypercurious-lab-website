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

  let tier = detectQuality();
  const scene = await initScene(tier, platforms.length).catch((error) => {
    console.warn('Hypercurious Lab: 3D backdrop unavailable, using the CSS starfield.', error);
    return null;
  });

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
      },
    });
    loop.onFrame((frameMs) => {
      if (!loop.paused) monitor.sample(frameMs);
    });
  }

  // The single per-frame task: read scroll, then draw.
  loop.add((dt, time, realDt) => {
    scroll.update(realDt, loop.paused);
    if (scene) scene.update(dt, time, scroll.progress);
  });
  loop.start();

  // Exposed for debugging in the browser console and for visual checks.
  window.__lab = { data, loop, scroll, scene, get tier() { return tier; } };
}

main();
