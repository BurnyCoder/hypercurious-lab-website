// @vitest-environment jsdom
// tests/ui.test.js — platform motion and the heads-up display.
//
// Global context: these modules touch the DOM, so this file runs in jsdom (set
// by the comment on the first line). jsdom has no layout engine and lacks
// ResizeObserver and IntersectionObserver, so small stand-ins are installed.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createPlatforms, deckBob, rigMotion, splitTitle } from '../src/platforms/platforms.js';
import { createHud, createPingSchedule } from '../src/hud/hud.js';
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
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.textContent).toBe(microcopy.resumeMotion);
    button.click();
    expect(onPauseToggle).toHaveBeenLastCalledWith(false);
  });
});
