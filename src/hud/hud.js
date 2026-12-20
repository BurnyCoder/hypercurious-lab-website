// src/hud/hud.js — the live parts of the heads-up display.
//
// Global context: the ring map (a miniature of the collider with one dot per
// platform) is rendered at build time as plain anchor links, so navigation
// works without JavaScript. This module adds what needs a running page:
//   - the dot of the platform in focus lights up, dots already passed stay lit;
//   - a "ship" marker travels around the ring with the scroll position;
//   - a counter of collisions fired in the scene, in the middle of the map;
//   - occasional playful "pings";
//   - a button to pause and resume all decorative motion.
// The button for the note about the artwork is not made here: it works
// without a script and is part of the served page.
//
// The counter and pings are decoration: they are hidden from assistive
// technology (aria-hidden) so screen readers are not interrupted by them.
// Their words come from content/microcopy.js and never state facts.
import { microcopy } from '../../content/microcopy.js';

/**
 * Small helper: create an element with a class, attributes and text.
 * @param {string} tag
 * @param {string} className
 * @param {object} [attributes]
 * @param {string} [text]
 */
function element(tag, className, attributes = {}, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.textContent = text;
  return node;
}

/**
 * Picks which collisions earn a ping: the first after a random gap of
 * `minGap`..`maxGap` collisions. Pure, so it can be tested with a fixed RNG.
 * @param {object} [options]
 * @param {number} [options.minGap=4]
 * @param {number} [options.maxGap=8]
 * @param {()=>number} [options.random=Math.random]
 * @returns {()=>boolean} call once per collision; true means "ping now"
 */
export function createPingSchedule({ minGap = 4, maxGap = 8, random = Math.random } = {}) {
  const nextGap = () => minGap + Math.floor(random() * (maxGap - minGap + 1));
  let remaining = nextGap();
  return () => {
    remaining -= 1;
    if (remaining > 0) return false;
    remaining = nextGap();
    return true;
  };
}

/**
 * @param {object} options
 * @param {HTMLElement} options.hud - the .hud element
 * @param {number} options.stations - number of platforms
 * @param {(paused:boolean)=>void} options.onPauseToggle - called when the visitor presses the button
 * @returns {object} HUD API
 */
export function createHud({ hud, stations, onPauseToggle }) {
  const ringmap = hud.querySelector('.ringmap');
  const dots = [...ringmap.querySelectorAll('.ringmap__dots li')];

  // --- Ship marker and collision counter, inside the ring map -------------------
  const ship = element('i', 'ringmap__ship', { 'aria-hidden': 'true' });
  const counter = element('p', 'ringmap__count', { 'aria-hidden': 'true' });
  const countNumber = element('b', '', {}, '0');
  counter.append(countNumber, element('span', '', {}, microcopy.collisions));
  ringmap.append(ship, counter);

  // --- Ping line, above the ring map ---------------------------------------------
  const ping = element('p', 'hud__ping', { 'aria-hidden': 'true' });
  hud.append(ping);
  const shouldPing = createPingSchedule();
  let pingIndex = Math.floor(Math.random() * microcopy.pings.length);
  let pingTimer = 0;

  // --- Pause / resume button -----------------------------------------------------
  // A real button, reachable by keyboard. Its label says what pressing it does
  // ("Pause motion" / "Resume motion"), and that is the only way the state is
  // exposed: a label that changes together with aria-pressed is read as
  // "Resume motion, pressed", which can be understood either way.
  // Source: https://www.w3.org/WAI/ARIA/apg/patterns/button/
  const pause = element('button', 'hud__pause', { type: 'button' });
  const pauseLabel = element('span', '', {}, microcopy.pauseMotion);
  pause.append(element('i', 'hud__pause-icon', { 'aria-hidden': 'true' }), pauseLabel);
  // What the button did, for screen readers: they do not announce a button's
  // changed label by themselves. Text put into a live region is read out.
  // Source: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
  const status = element('p', 'hud__status visually-hidden', { 'aria-live': 'polite' });
  // The served page has a row of controls with the button for the note about
  // the artwork (build/render-html.js, renderHudControls). The pause button
  // joins that row after it: it is drawn to its right, so Tab reaches the two
  // in the order they are seen.
  // Source: https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html
  const controls = hud.querySelector('.hud__controls');
  if (controls) controls.append(pause, status);
  else hud.prepend(pause, status);
  let paused = false;
  /** True between a press of the button and the page's answer: only then is the change announced. */
  let pressed = false;
  pause.addEventListener('click', () => {
    pressed = true;
    onPauseToggle(!paused);
  });

  let focus = -1;
  let lastProgress = -1;

  return {
    /** Reflect the motion state in the button (called by the page, which owns the state). */
    setPaused(next) {
      paused = next;
      pause.classList.toggle('is-paused', paused); // the icon turns from "pause" into "play"
      pauseLabel.textContent = paused ? microcopy.resumeMotion : microcopy.pauseMotion;
      if (pressed) status.textContent = paused ? microcopy.motionPaused : microcopy.motionResumed;
      pressed = false;
    },
    /**
     * Follow the flight.
     * @param {number} progress - smoothed flight progress, 0..N+1
     * @param {number} nextFocus - focused anchor, 0 = hero, 1..N = platform
     */
    update(progress, nextFocus) {
      if (nextFocus !== focus) {
        focus = nextFocus;
        dots.forEach((dot, i) => {
          dot.classList.toggle('is-active', i === focus - 1);
          dot.classList.toggle('is-passed', i < focus - 1);
        });
      }
      if (progress !== lastProgress) {
        lastProgress = progress;
        // Dot i sits at i/N of a turn; platform k is dot k-1. The ship is shown
        // only while flying past the platforms.
        const along = Math.min(stations, Math.max(1, progress)) - 1;
        ship.style.setProperty('--turn', (along / stations).toFixed(4));
        ship.classList.toggle('is-flying', progress > 0.5);
      }
    },
    /** A collision fired in the scene: update the counter, maybe show a ping. */
    collision(count) {
      countNumber.textContent = String(count);
      if (!shouldPing()) return;
      pingIndex = (pingIndex + 1) % microcopy.pings.length;
      ping.textContent = microcopy.pings[pingIndex];
      ping.classList.add('is-on');
      clearTimeout(pingTimer);
      pingTimer = setTimeout(() => ping.classList.remove('is-on'), 3800);
    },
  };
}
