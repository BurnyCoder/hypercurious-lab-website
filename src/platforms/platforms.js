// src/platforms/platforms.js — makes the platforms (and the hero title) float.
//
// Global context: platforms are real HTML articles, complete and readable
// without this file. This module adds motion on top:
//   - each platform flies in from deep space the first time it is seen;
//   - while on screen it bobs, and its hull ("rig") drifts and tilts a little
//     more than the deck does, which reads as depth;
//   - the hero title's letters float independently;
//   - the hero and the platforms carry .is-near while they are near the
//     viewport, so the looping CSS animations run only there.
//
// Legibility rule: the deck (which holds the text) only ever moves by whole
// pixels and is never rotated, because text on a layer that sits between
// pixels or is rotated turns soft. The rig has no text and moves freely.
//
// Local explanation: JS only writes CSS custom properties (--bob, --rig-x,
// --rig-y, --rig-tilt); the transforms themselves are in src/styles/motion.css.

/**
 * Bob offset of a platform's deck in whole pixels.
 * @param {number} time - seconds
 * @param {number} index - platform index, used as a phase so neighbours differ
 * @param {number} [amplitude=5] - pixels
 */
export function deckBob(time, index, amplitude = 5) {
  return Math.round(Math.sin(time * 0.6 + index * 1.7) * amplitude);
}

/**
 * Offsets of a platform's rig. The rig swings a little later and further than
 * the deck, leans into the direction of flight and shifts against the pointer.
 * @param {number} time - seconds
 * @param {number} index - platform index
 * @param {number} lag - how far the camera still has to travel (anchors, signed)
 * @param {{x:number,y:number}} pointer - pointer in -1..1
 * @returns {{x:number, y:number, tilt:number}} px, px, degrees
 */
export function rigMotion(time, index, lag, pointer) {
  const flight = Math.max(-1, Math.min(1, lag * 2.5)); // -1..1: flying up .. flying down the page
  return {
    x: -pointer.x * 7,
    y: Math.sin(time * 0.6 + index * 1.7 - 0.6) * 9 + flight * 14 - pointer.y * 4,
    tilt: Math.sin(time * 0.37 + index) * 0.5 + flight * (index % 2 ? -1.6 : 1.6),
  };
}

/**
 * Split the hero title into words and letters so each letter can float.
 * The heading keeps its accessible name through aria-label.
 * @param {HTMLElement} title - the <h1>
 */
export function splitTitle(title) {
  const text = title.textContent.trim();
  title.setAttribute('aria-label', text);
  title.textContent = '';
  let k = 0; // running letter index, used by CSS for the animation phase
  text.split(/\s+/).forEach((word, w, words) => {
    // Letters are inline-blocks; the word wrapper stops lines breaking inside a word.
    const wordSpan = document.createElement('span');
    wordSpan.className = 'word';
    wordSpan.setAttribute('aria-hidden', 'true');
    for (const letter of word) {
      const span = document.createElement('span');
      span.className = 'letter';
      span.style.setProperty('--k', k);
      span.textContent = letter;
      wordSpan.append(span);
      k += 1;
    }
    title.append(wordSpan);
    if (w < words.length - 1) title.append(' ');
  });
  title.classList.add('is-split');

  // The title's colour gradient runs across the whole heading. Each letter
  // paints its own slice of it, so it needs to know where it sits.
  const letters = [...title.querySelectorAll('.letter')];
  const measure = () => {
    const box = title.getBoundingClientRect();
    title.style.setProperty('--title-width', `${box.width}px`);
    for (const letter of letters) {
      letter.style.setProperty('--x', `${letter.offsetLeft}px`);
    }
  };
  // Re-measure when the heading's size changes (window resize, web font arrival).
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver
  new ResizeObserver(measure).observe(title);
  measure();
}

/**
 * @param {object} options
 * @param {HTMLElement[]} options.platforms - the platform articles, in order
 * @param {HTMLElement} [options.heroTitle] - the hero <h1>
 * @returns {{update:(dt:number, time:number, state:{lag:number, pointer:{x:number,y:number}})=>void, setFocus:(index:number)=>void}}
 */
export function createPlatforms({ platforms, heroTitle }) {
  if (heroTitle) splitTitle(heroTitle);

  const rigs = platforms.map((platform) => platform.querySelector('.platform__rig'));
  /** Indices of platforms currently near the viewport: only these are animated. */
  const near = new Set();
  /** Last values written, to skip style writes that would change nothing. */
  const lastBob = platforms.map(() => null);

  // Dock a platform (fly-in) when a good part of it is first visible, and
  // track what is near the viewport.
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // CSS pauses the looping animations of everything without this class
        // (src/styles/motion.css): off screen they would still cost time every frame.
        entry.target.classList.toggle('is-near', entry.isIntersecting);
        const index = platforms.indexOf(entry.target);
        if (index < 0) continue; // the hero: it neither flies in nor bobs
        if (entry.isIntersecting) {
          near.add(index);
          entry.target.classList.add('is-docked');
        } else {
          near.delete(index);
        }
      }
    },
    { rootMargin: '15% 0px 15% 0px', threshold: 0.01 },
  );
  platforms.forEach((platform) => observer.observe(platform));
  const hero = heroTitle?.closest('.hero');
  if (hero) observer.observe(hero);

  let focus = 0;

  return {
    /** Mark the platform in focus (1-based; 0 = none), so CSS can light it up. */
    setFocus(index) {
      if (index === focus) return;
      platforms[focus - 1]?.classList.remove('is-focus');
      platforms[index - 1]?.classList.add('is-focus');
      focus = index;
    },
    /**
     * Advance one frame.
     * @param {number} dt - animation seconds (0 while paused: nothing moves)
     * @param {number} time - animation time in seconds
     * @param {{lag:number, pointer:{x:number,y:number}}} state
     */
    update(dt, time, { lag, pointer }) {
      if (dt === 0) return;
      for (const index of near) {
        const bob = deckBob(time, index);
        if (bob !== lastBob[index]) {
          platforms[index].style.setProperty('--bob', `${bob}px`);
          lastBob[index] = bob;
        }
        const rig = rigMotion(time, index, lag, pointer);
        const style = rigs[index].style;
        style.setProperty('--rig-x', `${rig.x.toFixed(2)}px`);
        style.setProperty('--rig-y', `${rig.y.toFixed(2)}px`);
        style.setProperty('--rig-tilt', `${rig.tilt.toFixed(3)}deg`);
      }
    },
  };
}
