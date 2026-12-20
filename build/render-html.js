// build/render-html.js — pure functions that turn site content into HTML strings.
//
// Global context: the page's text is rendered at BUILD time and injected into
// index.html (see build/content-plugin.js), so every sentence exists in the
// served HTML without JavaScript: readable by search engines, screen readers
// and no-script browsers. Client-side code only decorates and animates it.
//
// Local explanation: three kinds of text are kept in separate elements and
// marked with data attributes so tests (and reviewers) can tell them apart:
//   data-owner-text   the owner's words from content/source.md (typos fixed)
//   data-readme-text  top-up sentences taken from a project's README
//   data-microcopy    interface labels written for this site
//
// Vite does not rewrite URLs inside HTML injected by a default-order
// transformIndexHtml hook, so every site-internal URL here is built from the
// `base` argument explicitly.
import { OWNER } from '../content/projects.js';
import { microcopy } from '../content/microcopy.js';

/** Escape text for use in HTML element content or a double-quoted attribute. */
export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;') // must be first, or it would re-escape the entities below
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Two-digit platform number, e.g. 7 -> "07". */
const pad2 = (n) => String(n).padStart(2, '0');

/** Id of the note about the artwork: the popover that the "About the art" buttons open. */
export const ART_NOTE_ID = 'about-the-art';

/**
 * A button that opens the note about the artwork, and closes it again.
 * It needs no script: `popovertarget` names the popover and the browser does
 * the rest, including telling a screen reader whether the note is open.
 * Source: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using
 * @param {string} className
 * @param {string} [inner] - the button's content as HTML; by default its label
 */
function renderArtButton(className, inner = escapeHtml(microcopy.art.open)) {
  return `<button type="button" class="${className}" popovertarget="${ART_NOTE_ID}" data-microcopy>${inner}</button>`;
}

/**
 * The hero: lab name, the owner's tagline and lead line, the line that says
 * what the scene behind the page is, and a scroll cue.
 */
function renderHero(hero, firstId) {
  return `
<section class="hero" id="top" aria-labelledby="lab-name">
  <p class="hero__eyebrow" data-microcopy>${escapeHtml(microcopy.heroEyebrow)}</p>
  <h1 class="hero__title" id="lab-name">${escapeHtml(microcopy.labName)}</h1>
  <p class="hero__tagline" data-owner-text>${escapeHtml(hero.tagline)}</p>
  <p class="hero__lead" data-owner-text>${escapeHtml(hero.lead)} <a href="${escapeHtml(hero.url)}">${escapeHtml(hero.url)}</a></p>
  <p class="hero__art" data-microcopy><span class="hero__art-text">${escapeHtml(microcopy.art.line)}</span> ${renderArtButton('artbtn')}</p>
  <a class="hero__cue" href="#${firstId}" data-microcopy><span>${escapeHtml(microcopy.scrollCue)}</span></a>
</section>`;
}

/**
 * The note about the artwork: what the backdrop is and what each thing in it
 * stands for. The backdrop itself is hidden from assistive technology
 * (index.html), so this note is also its description in words.
 *
 * It is a popover: hidden until one of the buttons made by renderArtButton()
 * is pressed, then shown above the page without blocking it, so the art stays
 * visible while its legend is read. Escape, a click outside or its own close
 * button hide it. A browser that does not know the `popover` attribute shows
 * the note as an ordinary block after the hero (src/styles/artnote.css).
 * Source: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover
 *
 * A <section> with a name, not an <aside>: the attribute gives an element no
 * role of its own, and an <aside> inside <main> would be a nested landmark.
 */
function renderArtNote() {
  const { art } = microcopy;
  const legend = art.legend.map((item) => `<div><dt>${escapeHtml(item.term)}</dt><dd>${escapeHtml(item.text)}</dd></div>`).join('\n    ');
  return `
<section class="artnote" id="${ART_NOTE_ID}" popover aria-labelledby="artnote-title" data-microcopy>
  <div class="artnote__bar">
    <h2 class="artnote__title" id="artnote-title">${escapeHtml(art.title)}</h2>
    <button type="button" class="artnote__close" popovertarget="${ART_NOTE_ID}" popovertargetaction="hide" aria-label="${escapeHtml(art.close)}">×</button>
  </div>
  <p class="artnote__intro">${escapeHtml(art.intro)}</p>
  <dl class="artnote__legend">
    ${legend}
  </dl>
</section>`;
}

/** Decorative hull parts of a platform (thrusters, fins, keel, beacon). Hidden from assistive tech. */
function renderRig() {
  return `
    <div class="platform__rig" aria-hidden="true">
      <i class="rig__glow"></i>
      <i class="rig__keel"></i>
      <i class="rig__fin rig__fin--a"></i>
      <i class="rig__fin rig__fin--b"></i>
      <i class="rig__thruster" style="--at:14%"><b></b></i>
      <i class="rig__thruster" style="--at:50%"><b></b></i>
      <i class="rig__thruster" style="--at:86%"><b></b></i>
      <i class="rig__mast"><b class="rig__beacon"></b></i>
    </div>`;
}

/**
 * The README top-up block of a platform, or an empty string when there is none.
 * Its label links to the README at the commit the sentences were taken from.
 */
function renderMore(project) {
  if (!project.more.length) return '';
  const paragraphs = project.more.map((item) => `<p>${escapeHtml(item.text)}</p>`).join('\n          ');
  return `
        <div class="platform__more">
          <p class="platform__more-label" data-microcopy><a href="${escapeHtml(project.readmeUrl ?? `${project.repoUrl}#readme`)}">${escapeHtml(microcopy.fromReadme)}</a></p>
          <div data-readme-text>
          ${paragraphs}
          </div>
        </div>`;
}

/**
 * The action buttons of a platform: GitHub, live site (if any), hologram (if any figures).
 * Every platform has the same buttons, so each also carries its project's title
 * for screen readers ("GitHub: <title>"): in a list of the page's links, twenty
 * links called "GitHub" cannot be told apart.
 * Source: https://www.w3.org/WAI/WCAG22/Techniques/css/C7
 */
function renderActions(project, base) {
  const forProject = `<span class="visually-hidden">: ${escapeHtml(project.title)}</span>`;
  const links = [`<a class="btn" href="${escapeHtml(project.repoUrl)}">${escapeHtml(microcopy.github)}${forProject}</a>`];
  if (project.pagesUrl) {
    links.push(`<a class="btn" href="${escapeHtml(project.pagesUrl)}">${escapeHtml(microcopy.liveSite)}${forProject}</a>`);
  }
  if (project.figures.length) {
    // A real link to the first figure, so it still works when JavaScript is off;
    // src/lightbox upgrades it into the hologram viewer.
    const first = `${base}figures/${project.figures[0].file}`;
    links.push(`<a class="btn btn--holo" href="${escapeHtml(first)}" data-hologram="${project.index}">${escapeHtml(microcopy.hologram)}${forProject}</a>`);
  }
  return `<p class="platform__actions" data-microcopy>${links.join(' ')}</p>`;
}

/** One project on its flying platform. */
function renderPlatform(project, total, base) {
  // Platforms alternate sides so the fleet zig-zags down the page.
  const side = project.index % 2 === 1 ? 'left' : 'right';
  const paragraphs = project.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n          ');
  return `
  <article class="platform platform--${side}" id="${project.id}" data-index="${project.index}" data-sketch="${escapeHtml(project.sketch)}" style="--hue:${project.hue}" aria-labelledby="${project.id}-title">${renderRig()}
    <div class="platform__deck">
      <div class="platform__body">
        <p class="platform__label" data-microcopy><span class="platform__number">${pad2(project.index)}</span> <span>${escapeHtml(microcopy.dockingBay(project.index, total))}</span></p>
        <h2 class="platform__title" id="${project.id}-title" data-owner-text><a href="${escapeHtml(project.repoUrl)}">${escapeHtml(project.title)}</a></h2>
        <div class="platform__text" data-owner-text>
          ${paragraphs}
        </div>${renderMore(project)}
        ${renderActions(project, base)}
      </div>
      <div class="platform__stage" aria-hidden="true"><canvas class="platform__sketch" aria-hidden="true"></canvas></div>
    </div>
  </article>`;
}

/** The footer: the lab's links and a parting line. */
function renderFooter(hero) {
  return `
<footer class="footer">
  <p class="footer__name">${escapeHtml(microcopy.labName)}</p>
  <p class="footer__links"><a href="${escapeHtml(hero.url)}">burnyverse.com</a> <a href="https://github.com/${OWNER}">GitHub</a> ${renderArtButton('artbtn')} <a href="#top" data-microcopy>${escapeHtml(microcopy.backToTop)}</a></p>
  <p class="footer__note" data-microcopy>${escapeHtml(microcopy.footerNote)}</p>
</footer>`;
}

/**
 * Hero + the note about the artwork + all platforms + footer: the content of
 * <main>. The note comes right after the hero, whose line announces it, so a
 * screen reader meets the two together.
 */
export function renderMain(content, { base }) {
  const total = content.projects.length;
  const platforms = content.projects.map((p) => renderPlatform(p, total, base)).join('\n');
  return `${renderHero(content.hero, content.projects[0].id)}${renderArtNote()}
<section class="platforms" aria-label="Projects">${platforms}
</section>${renderFooter(content.hero)}`;
}

/**
 * The controls of the heads-up display that work without a script: the button
 * for the note about the artwork. src/hud/hud.js puts the pause button, which
 * needs a script, into the same row after it.
 */
export function renderHudControls() {
  const inner = `<i class="hud__art-icon" aria-hidden="true"></i><span>${escapeHtml(microcopy.art.open)}</span>`;
  return `<div class="hud__controls">${renderArtButton('hud__art', inner)}</div>`;
}

/**
 * The ring-map navigation: one anchor per platform. CSS places the anchors on
 * a circle using the --i (index) and --n (count) custom properties.
 * A dot has no visible text: its name is a visually hidden label, and the
 * tooltip (title) repeats that label word for word, because a tooltip that
 * differs from the name is read out by a screen reader as a second text.
 */
export function renderNav(content) {
  const total = content.projects.length;
  const items = content.projects
    .map((p) => {
      const label = escapeHtml(`${microcopy.platformLabel(p.index)}: ${p.title}`);
      return `<li style="--i:${p.index - 1};--hue:${p.hue}"><a href="#${p.id}" title="${label}"><span class="visually-hidden">${label}</span></a></li>`;
    })
    .join('\n      ');
  return `<ol class="ringmap__dots" style="--n:${total}">
      ${items}
    </ol>`;
}

/**
 * A JSON data island for client-side code: what each platform needs at run time
 * (anchor id, colour, backdrop id, hologram figures). Titles are included so the
 * hologram viewer can caption figures without re-reading the DOM.
 */
export function renderSiteData(content, { base }) {
  const data = {
    projects: content.projects.map((p) => ({
      id: p.id,
      index: p.index,
      title: p.title,
      hue: p.hue,
      sketch: p.sketch,
      figures: p.figures.map((f) => ({
        src: `${base}figures/${f.file}`, // site-internal URL, base-prefixed by hand
        // The README's own alt text; a neutral label when the README has none.
        alt: f.alt ?? microcopy.figureAlt(p.title),
        caption: f.alt, // shown under the figure; null when the README has no alt text
        width: f.width,
        height: f.height,
        source: f.source, // link to the original file on GitHub at the pinned commit
      })),
    })),
  };
  // "<" is escaped so the JSON can never close the <script> element early.
  // Source: https://html.spec.whatwg.org/multipage/scripting.html#restrictions-for-contents-of-script-elements
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Everything the Vite plugin injects into index.html, keyed by marker name:
 * `<!-- @inject:main -->`, `<!-- @inject:hud -->`, `<!-- @inject:nav -->`,
 * `<!-- @inject:data -->`.
 */
export function renderInjections(content, { base }) {
  return {
    main: renderMain(content, { base }),
    hud: renderHudControls(),
    nav: renderNav(content),
    data: renderSiteData(content, { base }),
  };
}
