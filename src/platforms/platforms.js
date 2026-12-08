// src/platforms/platforms.js — makes the platforms (and the hero title) float.
//
// Global context: platforms are real HTML articles, complete and readable
// without this file. This module adds motion on top:
//   - each platform flies in from deep space the first time it is seen;
//   - while on screen it bobs, trails behind and leans with how fast the
//     visitor is scrolling, and shifts a little against the pointer;
//   - the hero title's letters float independently;
//   - the hero and the platforms carry .is-near while they are near the
//     viewport, so the looping CSS animations run only there.
//
// One-piece rule: a platform moves as a whole. Its pose is written on the
// article only; the hull ("rig": keel, fins, thrusters, beacon) and the deck
// are its children and get no motion of their own, so the thrusters cannot
// fly differently than the deck they hang under.
//
// Legibility rule: the deck holds the text, and text on a layer that sits
// between pixels or is rotated turns soft. So the pose is in whole pixels and
// the lean is exactly zero at rest, at reading-speed scrolling and while
// motion is paused: text is only ever rotated while it is flying past.
//
// Local explanation: JS only writes CSS custom properties (--craft-x,
// --craft-y, --craft-tilt); the transform itself is in src/styles/motion.css.

/**
 * Share of full flight below which a platform counts as level.
 * In numbers: full flight is a lag of 0.4 anchors (see craftMotion), so level
 * means a lag under 0.02. The scroll tracker eases with lambda = 5 per second
 * (src/core/scroll.js), and a value eased like that follows a steady scroll at
 * a distance of speed / lambda. So a scroll slower than 0.1 anchors per second
 * (one platform in 10 s) stays level, and after a fast scroll stops the lean
 * goes from full to level in ln(0.4 / 0.02) / 5 = 0.6 s.
 */
const LEVEL_BELOW = 0.05;

/**
 * Pose of a whole platform, deck and hull together: it bobs, trails behind the
 * scroll and leans into the flight, and shifts against the pointer.
 * @param {number} time - seconds
 * @param {number} index - platform index, used as a phase so neighbours differ
 * @param {number} lag - how far the camera still has to travel (anchors, signed)
 * @param {{x:number,y:number}} pointer - pointer in -1..1, +y up
 * @returns {{x:number, y:number, tilt:number}} whole px, whole px (down is positive), degrees
 */
export function craftMotion(time, index, lag, pointer) {
  const raw = Math.max(-1, Math.min(1, lag * 2.5)); // -1..1: flying up .. flying down the page
  // Dead zone: nothing below LEVEL_BELOW, then a straight line up to 1, so the
  // lean starts without a jump.
  const flight = (Math.sign(raw) * Math.max(0, Math.abs(raw) - LEVEL_BELOW)) / (1 - LEVEL_BELOW);
  return {
    // Against the pointer, as the camera of the backdrop does (src/scene/index.js).
    x: Math.round(-pointer.x * 7),
    // Bob with its own phase, plus trailing behind the scroll, plus the pointer
    // (its y is +up, CSS y grows downwards: no minus sign means "against").
    y: Math.round(Math.sin(time * 0.6 + index * 1.7) * 5 + flight * 14 + pointer.y * 4),
    // Neighbours lean opposite ways.
    tilt: flight * (index % 2 ? -1.6 : 1.6),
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

  /** Indices of platforms currently near the viewport: only these are animated. */
  const near = new Set();
  /** Last pose written per platform; it starts at the initial values registered in motion.css. */
  const last = platforms.map(() => ({ x: 0, y: 0, tilt: 0 }));
  /** Write one part of a platform's pose, unless that would change nothing. */
  const write = (index, part, value, unit) => {
    if (last[index][part] === value) return;
    platforms[index].style.setProperty(`--craft-${part}`, `${value}${unit}`);
    last[index][part] = value;
  };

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
          // Out of sight it is no longer updated: park it level, so it does not
          // come back leaning from a flight that is long over.
          write(index, 'tilt', 0, 'deg');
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
     * @param {number} dt - animation seconds (0 while paused)
     * @param {number} time - animation time in seconds
     * @param {{lag:number, pointer:{x:number,y:number}}} state
     */
    update(dt, time, { lag, pointer }) {
      for (const index of near) {
        if (dt === 0) {
          // Paused: a platform stays where it is, but one caught leaning is set
          // level, so its text is not left rotated.
          write(index, 'tilt', 0, 'deg');
          continue;
        }
        const pose = craftMotion(time, index, lag, pointer);
        write(index, 'x', pose.x, 'px');
        write(index, 'y', pose.y, 'px');
        write(index, 'tilt', +pose.tilt.toFixed(3), 'deg'); // a thousandth of a degree is far below a pixel
      }
    },
  };
}
