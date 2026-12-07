// @vitest-environment jsdom
// tests/ui.test.js — platform motion and the heads-up display.
//
// Global context: these modules touch the DOM, so this file runs in jsdom (set
// by the comment on the first line). jsdom has no layout engine and lacks
// ResizeObserver and IntersectionObserver, so small stand-ins are installed.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createPlatforms, deckBob, rigMotion, splitTitle } from '../src/platforms/platforms.js';
import { createHud, createPingSchedule } from '../src/hud/hud.js';
import { createStats, summariseFrames } from '../src/hud/stats.js';
import { microcopy } from '../content/microcopy.js';

/** The IntersectionObserver callbacks created during a test, so tests can fire them. */
let intersectionCallbacks = [];

beforeEach(() => {
  intersectionCallbacks = [];
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  globalThis.IntersectionObserver = class {
    constructor(callback) {
      intersectionCallbacks.push(callback);
    }
    observe() {}
    disconnect() {}
  };
  document.body.innerHTML = '';
});

describe('platform motion maths', () => {
  it('moves the deck by whole pixels only, within its amplitude', () => {
    for (let t = 0; t < 30; t += 0.137) {
      const bob = deckBob(t, 3);
      expect(Number.isInteger(bob)).toBe(true);
      expect(Math.abs(bob)).toBeLessThanOrEqual(5);
    }
  });

  it('keeps the rig drift small and bounded, even for extreme scroll speeds', () => {
    for (const lag of [-50, -1, 0, 1, 50]) {
      const rig = rigMotion(12.3, 4, lag, { x: 1, y: -1 });
      expect(Math.abs(rig.x)).toBeLessThanOrEqual(7);
      expect(Math.abs(rig.y)).toBeLessThanOrEqual(9 + 14 + 4);
      expect(Math.abs(rig.tilt)).toBeLessThanOrEqual(0.5 + 1.6);
    }
  });

  it('leans neighbouring platforms opposite ways when flying', () => {
    const still = { x: 0, y: 0 };
    const even = rigMotion(0, 2, 1, still).tilt - rigMotion(0, 2, 0, still).tilt;
    const odd = rigMotion(0, 3, 1, still).tilt - rigMotion(0, 3, 0, still).tilt;
    expect(Math.sign(even)).toBe(-Math.sign(odd));
  });
});

describe('hero title', () => {
  it('splits into floating letters without changing its accessible name or wording', () => {
    document.body.innerHTML = '<h1 id="lab-name">Hypercurious Lab</h1>';
    const title = document.getElementById('lab-name');
    splitTitle(title);
    expect(title.getAttribute('aria-label')).toBe('Hypercurious Lab');
    expect(title.textContent).toBe('Hypercurious Lab'); // same characters, same order
    const words = [...title.querySelectorAll('.word')];
    expect(words.map((word) => word.textContent)).toEqual(['Hypercurious', 'Lab']);
    expect(title.querySelectorAll('.letter')).toHaveLength('HypercuriousLab'.length);
    // The visual letters are hidden from assistive technology; the label speaks for them.
    for (const word of words) expect(word.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('platforms', () => {
  function setup() {
    document.body.innerHTML = [1, 2, 3]
      .map((n) => `<article class="platform" id="p${n}"><div class="platform__rig"></div><div class="platform__deck"></div></article>`)
      .join('');
    const platforms = [...document.querySelectorAll('.platform')];
    return { platforms, craft: createPlatforms({ platforms }) };
  }

  it('docks a platform the first time it is seen and keeps it docked', () => {
    const { platforms } = setup();
    const [fire] = intersectionCallbacks;
    expect(platforms[1].classList.contains('is-docked')).toBe(false);
    fire([{ target: platforms[1], isIntersecting: true }]);
    expect(platforms[1].classList.contains('is-docked')).toBe(true);
    fire([{ target: platforms[1], isIntersecting: false }]);
    expect(platforms[1].classList.contains('is-docked')).toBe(true);
  });

  it('animates only platforms near the viewport, and nothing while paused', () => {
    const { platforms, craft } = setup();
    const [fire] = intersectionCallbacks;
    fire([{ target: platforms[0], isIntersecting: true }]);
    const state = { lag: 0.3, pointer: { x: 0.5, y: 0 } };

    craft.update(0, 5, state); // paused
    expect(platforms[0].style.getPropertyValue('--bob')).toBe('');

    craft.update(0.016, 5, state);
    expect(platforms[0].style.getPropertyValue('--bob')).toMatch(/^-?\d+px$/); // whole pixels
    expect(platforms[0].querySelector('.platform__rig').style.getPropertyValue('--rig-tilt')).toMatch(/deg$/);
    expect(platforms[2].style.getPropertyValue('--bob')).toBe(''); // off screen: untouched
  });

  it('marks what is near the viewport, so CSS can stop the looping animations of everything else', () => {
    document.body.innerHTML =
      '<section class="hero"><h1 id="lab-name">Lab</h1></section>' +
      [1, 2].map(() => '<article class="platform"><div class="platform__rig"></div></article>').join('');
    const hero = document.querySelector('.hero');
    const platforms = [...document.querySelectorAll('.platform')];
    createPlatforms({ platforms, heroTitle: document.getElementById('lab-name') });
    const fire = intersectionCallbacks.at(-1);
    const near = () => [hero, ...platforms].map((el) => el.classList.contains('is-near'));

    expect(near()).toEqual([false, false, false]);
    fire([
      { target: hero, isIntersecting: true },
      { target: platforms[0], isIntersecting: true },
    ]);
    expect(near()).toEqual([true, true, false]);
    expect(hero.classList.contains('is-docked')).toBe(false); // the hero does not fly in
    fire([
      { target: hero, isIntersecting: false },
      { target: platforms[0], isIntersecting: false },
    ]);
    expect(near()).toEqual([false, false, false]);
    expect(platforms[0].classList.contains('is-docked')).toBe(true); // once docked, always docked
  });

  it('marks exactly one platform as in focus', () => {
    const { platforms, craft } = setup();
    craft.setFocus(2);
    craft.setFocus(3);
    expect(platforms.map((p) => p.classList.contains('is-focus'))).toEqual([false, false, true]);
    craft.setFocus(0);
    expect(document.querySelectorAll('.is-focus')).toHaveLength(0);
  });
});

describe('ping schedule', () => {
  it('pings after a gap inside the configured range', () => {
    // random() = 0 gives the minimum gap, just under 1 gives the maximum.
    const soon = createPingSchedule({ minGap: 3, maxGap: 6, random: () => 0 });
    expect([soon(), soon(), soon()]).toEqual([false, false, true]);
    const late = createPingSchedule({ minGap: 3, maxGap: 6, random: () => 0.999 });
    const results = Array.from({ length: 6 }, () => late());
    expect(results).toEqual([false, false, false, false, false, true]);
  });
});

describe('heads-up display', () => {
  function setup() {
    document.body.innerHTML = `<header class="hud"><nav class="ringmap"><ol class="ringmap__dots">${'<li><a href="#x"></a></li>'.repeat(5)}</ol></nav></header>`;
    const onPauseToggle = vi.fn();
    const hud = createHud({ hud: document.querySelector('.hud'), stations: 5, onPauseToggle });
    return { hud, onPauseToggle, dots: [...document.querySelectorAll('.ringmap__dots li')] };
  }

  it('lights the dot in focus and keeps earlier dots lit', () => {
    const { hud, dots } = setup();
    hud.update(3.1, 3);
    expect(dots.map((dot) => dot.className)).toEqual(['is-passed', 'is-passed', 'is-active', '', '']);
    hud.update(0, 0); // back at the hero: nothing lit
    expect(dots.every((dot) => dot.className === '')).toBe(true);
  });

  it('moves the ship marker with the flight and hides it at the hero', () => {
    const { hud } = setup();
    const ship = document.querySelector('.ringmap__ship');
    hud.update(0.2, 0);
    expect(ship.classList.contains('is-flying')).toBe(false);
    hud.update(3.5, 4);
    expect(ship.classList.contains('is-flying')).toBe(true);
    // Platform 1 is at turn 0; 3.5 is two and a half steps of 1/5 further on.
    expect(Number(ship.style.getPropertyValue('--turn'))).toBeCloseTo(0.5, 4);
  });

  it('counts collisions and shows only microcopy in pings', () => {
    const { hud } = setup();
    for (let count = 1; count <= 40; count += 1) hud.collision(count);
    expect(document.querySelector('.ringmap__count b').textContent).toBe('40');
    expect(document.querySelector('.ringmap__count span').textContent).toBe(microcopy.collisions);
    const ping = document.querySelector('.hud__ping');
    expect(microcopy.pings).toContain(ping.textContent); // 40 collisions always include a ping
    // Decoration only: hidden from assistive technology.
    expect(ping.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.ringmap__count').getAttribute('aria-hidden')).toBe('true');
  });

  it('offers a real pause button that reports its state', () => {
    const { hud, onPauseToggle } = setup();
    const button = document.querySelector('.hud__pause');
    expect(button.tagName).toBe('BUTTON');
    expect(button.textContent).toBe(microcopy.pauseMotion);
    button.click();
    expect(onPauseToggle).toHaveBeenCalledWith(true); // asks the page to pause
    hud.setPaused(true); // the page confirms
    expect(button.textContent).toBe(microcopy.resumeMotion);
    expect(button.classList.contains('is-paused')).toBe(true); // for the icon
    // The label already says the state. With aria-pressed as well a screen reader
    // says "Resume motion, pressed", which can be understood either way.
    expect(button.hasAttribute('aria-pressed')).toBe(false);
    button.click();
    expect(onPauseToggle).toHaveBeenLastCalledWith(false);
  });

  it('says aloud what the pause button did, but only when it was used', () => {
    const { hud } = setup();
    const button = document.querySelector('.hud__pause');
    const status = document.querySelector('.hud__status');
    // A polite live region: a screen reader does not announce a button's changed
    // label by itself (heard with NVDA: silence after pressing).
    expect(status.getAttribute('aria-live')).toBe('polite');
    hud.setPaused(true); // the page starts paused for visitors who prefer reduced motion
    expect(status.textContent).toBe(''); // nobody pressed anything: nothing to announce
    button.click();
    hud.setPaused(false);
    expect(status.textContent).toBe(microcopy.motionResumed);
    button.click();
    hud.setPaused(true);
    expect(status.textContent).toBe(microcopy.motionPaused);
  });
});

describe('speed readout (?stats)', () => {
  /** A stand-in for the frame loop: the test feeds frame durations by hand. */
  function setup(options = {}) {
    const listeners = [];
    let tier = 'high';
    createStats({ loop: { onFrame: (listener) => listeners.push(listener) }, getTier: () => tier, hardware: 'Test GPU', windowMs: 100, ...options });
    return { feed: (ms, times = 1) => { for (let i = 0; i < times; i++) listeners[0](ms); }, setTier: (next) => (tier = next), panel: document.querySelector('.stats') };
  }

  it('summarises frame durations: the typical one, a slow one, frames per second', () => {
    const summary = summariseFrames([16, 17, 16, 18, 50, 16, 17, 16, 16, 17]);
    expect(summary).toEqual({ frames: 10, medianMs: 17, p95Ms: 50, fps: 1000 / 17 });
    expect(summariseFrames([])).toBe(null);
  });

  it('shows the tier, the frame time and the hardware once a window of frames has passed', () => {
    const { feed, setTier, panel } = setup();
    expect(panel.textContent).toContain('measuring');
    feed(20, 5); // 100 ms: one full window
    expect(panel.textContent).toContain('tier high');
    expect(panel.textContent).toContain('50 frames per second');
    expect(panel.textContent).toContain('20.0 ms');
    expect(panel.textContent).toContain('Test GPU');
    setTier('low'); // the automatic step-down shows up in the next window
    feed(40, 3);
    expect(panel.textContent).toContain('tier low');
    expect(panel.textContent).toContain('25 frames per second');
  });

  it('leaves out the long gaps of a tab in the background', () => {
    const { feed, panel } = setup();
    feed(5000); // the visitor was away
    expect(panel.textContent).toContain('measuring');
    feed(10, 10);
    expect(panel.textContent).toContain('100 frames per second');
  });
});
