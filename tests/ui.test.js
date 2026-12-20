// @vitest-environment jsdom
// tests/ui.test.js — platform motion and the heads-up display.
//
// Global context: these modules touch the DOM, so this file runs in jsdom (set
// by the comment on the first line). jsdom has no layout engine and lacks
// ResizeObserver and IntersectionObserver, so small stand-ins are installed.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPlatforms, craftMotion, splitTitle } from '../src/platforms/platforms.js';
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
  /** Pointer in the middle of the window: no pointer shift. */
  const centred = { x: 0, y: 0 };

  it('moves the craft by whole pixels only and within its bounds, even for extreme scroll speeds', () => {
    for (const lag of [-50, -1, 0, 1, 50]) {
      for (let t = 0; t < 30; t += 0.137) {
        const pose = craftMotion(t, 3, lag, { x: 1, y: -1 });
        expect(Number.isInteger(pose.x)).toBe(true);
        expect(Number.isInteger(pose.y)).toBe(true);
        expect(Math.abs(pose.x)).toBeLessThanOrEqual(7);
        expect(Math.abs(pose.y)).toBeLessThanOrEqual(5 + 14 + 4); // bob + flight + pointer
        expect(Math.abs(pose.tilt)).toBeLessThanOrEqual(1.6);
      }
    }
  });

  it('keeps the craft level at rest and at reading speed, so its text is not rotated while it is read', () => {
    // Math.abs: a lean of -0 degrees is level too.
    for (const lag of [0, 0.019, -0.019]) expect(Math.abs(craftMotion(7, 2, lag, centred).tilt)).toBe(0);
    // At rest with the pointer centred only the bob is left.
    for (let t = 0; t < 30; t += 0.137) {
      const pose = craftMotion(t, 3, 0, centred);
      expect(Math.abs(pose.x)).toBe(0);
      expect(Math.abs(pose.y)).toBeLessThanOrEqual(5);
    }
  });

  it('starts to lean without a jump just past reading speed, up to the full lean in fast flight', () => {
    const justPast = Math.abs(craftMotion(7, 2, 0.021, centred).tilt);
    expect(justPast).toBeGreaterThan(0);
    expect(justPast).toBeLessThan(0.05);
    expect(Math.abs(craftMotion(7, 2, 0.4, centred).tilt)).toBeCloseTo(1.6);
  });

  it('shifts against the pointer on both axes, like the backdrop behind it', () => {
    const rest = craftMotion(0, 0, 0, centred); // time 0, platform 0: the bob is at 0
    expect(craftMotion(0, 0, 0, { x: 1, y: 0 }).x).toBeLessThan(rest.x); // pointer right: craft left
    // The pointer's y is +up and CSS y grows downwards: pointer up moves the craft down.
    expect(craftMotion(0, 0, 0, { x: 0, y: 1 }).y).toBeGreaterThan(rest.y);
  });

  it('leans neighbouring platforms opposite ways when flying', () => {
    const even = craftMotion(0, 2, 1, centred).tilt;
    const odd = craftMotion(0, 3, 1, centred).tilt;
    expect(Math.abs(even)).toBeCloseTo(1.6);
    expect(even).toBe(-odd);
  });
});

describe('platform motion styles', () => {
  it('gives the hull and the deck no movement of their own: only the whole platform moves', () => {
    // Read as text: jsdom applies no stylesheets and has no layout engine.
    // The path is built with node:path: in a jsdom test, Vite rewrites
    // `new URL(..., import.meta.url)` into an address on its dev server.
    const styles = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'styles');
    const rules = ['motion.css', 'platform.css'].flatMap((name) => {
      const css = readFileSync(join(styles, name), 'utf8');
      // Without comments, every innermost "selector { declarations }" pair (also inside @media).
      return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
    });
    const moves = (body) => /(^|[;\s])(transform|translate|rotate|scale)\s*:/.test(body);
    expect(rules.filter((rule) => /platform__(rig|deck)/.test(rule.selector) && moves(rule.body)).map((rule) => rule.selector)).toEqual([]);
    // The platform itself does move; without this the test would pass on an empty stylesheet.
    expect(rules.some((rule) => rule.selector === '.js .platform' && /transform:\s*translate\(var\(--craft-x/.test(rule.body))).toBe(true);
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

  it('moves a near platform as one piece: the pose goes on the article, nothing on its hull or deck', () => {
    const { platforms, craft } = setup();
    const [fire] = intersectionCallbacks;
    fire([{ target: platforms[0], isIntersecting: true }]);
    const state = { lag: 0.3, pointer: { x: 0.5, y: 0 } };

    craft.update(0, 5, state); // paused and level: nothing to write
    expect(platforms[0].getAttribute('style')).toBeNull();

    craft.update(0.016, 5, state);
    const style = platforms[0].style;
    expect(style.getPropertyValue('--craft-x')).toMatch(/^-?\d+px$/); // whole pixels
    expect(style.getPropertyValue('--craft-y')).toMatch(/^-?\d+px$/);
    expect(style.getPropertyValue('--craft-tilt')).toMatch(/^-?[\d.]+deg$/);
    // The hull (rig) and the deck get no motion of their own, so they cannot drift apart.
    for (const part of platforms[0].children) expect(part.getAttribute('style')).toBeNull();
    expect(platforms[2].getAttribute('style')).toBeNull(); // off screen: untouched
  });

  it('levels a craft that was leaning when motion is paused, so its text is not left rotated', () => {
    const { platforms, craft } = setup();
    const [fire] = intersectionCallbacks;
    fire([{ target: platforms[0], isIntersecting: true }]);
    const pointer = { x: 0, y: 0 };
    const style = platforms[0].style;

    craft.update(0.016, 5, { lag: 0.3, pointer }); // in flight
    expect(parseFloat(style.getPropertyValue('--craft-tilt'))).not.toBe(0);
    const height = style.getPropertyValue('--craft-y');

    craft.update(0, 5, { lag: 0, pointer }); // paused
    expect(style.getPropertyValue('--craft-tilt')).toBe('0deg');
    expect(style.getPropertyValue('--craft-y')).toBe(height); // held where it was
  });

  it('parks a platform level when it leaves the viewport in mid-flight', () => {
    const { platforms, craft } = setup();
    const [fire] = intersectionCallbacks;
    fire([{ target: platforms[0], isIntersecting: true }]);
    craft.update(0.016, 5, { lag: 0.3, pointer: { x: 0, y: 0 } }); // in flight
    fire([{ target: platforms[0], isIntersecting: false }]); // out of sight: no more updates
    expect(platforms[0].style.getPropertyValue('--craft-tilt')).toBe('0deg');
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

  it('puts the pause button after the button for the art note, so the Tab order is the order seen', () => {
    // The art button is in the served page (build/render-html.js); it is drawn left of the pause button.
    document.body.innerHTML =
      '<header class="hud"><div class="hud__controls"><button class="hud__art"></button></div><nav class="ringmap"><ol class="ringmap__dots"></ol></nav></header>';
    createHud({ hud: document.querySelector('.hud'), stations: 0, onPauseToggle: () => {} });
    const order = [...document.querySelector('.hud__controls').children].map((el) => el.className.split(' ')[0]);
    expect(order).toEqual(['hud__art', 'hud__pause', 'hud__status']);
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
