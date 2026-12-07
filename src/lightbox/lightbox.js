// src/lightbox/lightbox.js — the "hologram" viewer for a project's real figures.
//
// Global context: every platform has an animated backdrop that is only a
// schematic. Platforms whose repository has figures also get a "Project
// hologram" button; it projects the real figure (an architecture diagram, a
// result plot, a screenshot) taken from the repository at a pinned commit
// (scripts/fetch-figures.mjs). The figure is shown as it is: no recolouring.
// Its caption is the alt text the project's README gives it, and a link leads
// to the original file on GitHub.
//
// Local explanation: the viewer is one native <dialog> opened with
// showModal(). The browser then provides what a modal needs: focus moves into
// the dialog and stays there, the rest of the page is inert, Escape closes it,
// and focus returns to the button that opened it.
// Source: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog
// Without JavaScript the button is an ordinary link to the first figure
// (build/render-html.js), so nothing is lost.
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
 * Build the viewer and connect every `[data-hologram]` button on the page to it.
 * @param {object} options
 * @param {{index:number, title:string, hue:number, figures:{src:string, alt:string, caption:string|null, width:number, height:number, source:string}[]}[]} options.projects
 *   site data of the platforms (see build/render-html.js, renderSiteData)
 * @param {Document} [options.root=document] - where to listen for button clicks
 * @returns {{element:HTMLDialogElement, open:(projectIndex:number, figure?:number)=>boolean, close:()=>void, show:(figure:number)=>void}}
 */
export function createLightbox({ projects, root = document }) {
  // --- Structure -------------------------------------------------------------------
  const dialog = element('dialog', 'holo', { 'aria-labelledby': 'holo-title' });
  const frame = element('div', 'holo__frame');
  const title = element('p', 'holo__title', { id: 'holo-title' });
  const close = element('button', 'holo__close', { type: 'button', 'aria-label': microcopy.hologramClose }, '×');
  // A <div>, not a <header>: inside a dialog a <header> is exposed as the page's banner landmark.
  const bar = element('div', 'holo__bar');
  bar.append(title, close);

  const figure = element('figure', 'holo__figure');
  const screen = element('div', 'holo__screen');
  // decoding="async" keeps a large image from blocking the page while it decodes.
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decoding
  const image = element('img', 'holo__image', { alt: '', decoding: 'async' });
  screen.append(image);
  const caption = element('figcaption', 'holo__caption');
  // The caption is the image's alt text word for word, so it is shown but not
  // read: the image already says it.
  const captionText = element('span', 'holo__text', { 'aria-hidden': 'true' });
  const source = element('a', 'holo__source', {}, microcopy.hologramSource);
  caption.append(captionText, source);
  figure.append(screen, caption);

  const nav = element('nav', 'holo__nav', { 'aria-label': microcopy.hologramNav });
  const previous = element('button', 'holo__step', { type: 'button', 'aria-label': microcopy.hologramPrev }, '←');
  // "2 / 2" for the eye; for a screen reader the same in words, with what the
  // figure shows, in a live region: its new text is read when the figure changes.
  // Source: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
  const count = element('span', 'holo__count', { 'aria-hidden': 'true' });
  const status = element('span', 'holo__status visually-hidden', { 'aria-live': 'polite' });
  const next = element('button', 'holo__step', { type: 'button', 'aria-label': microcopy.hologramNext }, '→');
  nav.append(previous, count, status, next);

  frame.append(bar, figure, nav);
  // The cone of light the figure is projected in: decoration only.
  dialog.append(frame, element('div', 'holo__cone', { 'aria-hidden': 'true' }));
  root.body.append(dialog);

  // --- State -------------------------------------------------------------------------
  /** Figures of the project being shown. */
  let figures = [];
  /** Which of them is on screen. */
  let current = 0;

  /** Show figure number `n` of the current project (wraps round at both ends). */
  function show(n) {
    if (!figures.length) return;
    current = (n + figures.length) % figures.length;
    const shown = figures[current];
    // The loading state lasts until the browser has the image (see the load listener).
    screen.classList.add('is-loading');
    // Width and height let the browser reserve the right space before the image arrives.
    image.width = shown.width;
    image.height = shown.height;
    image.alt = shown.alt;
    image.src = shown.src;
    captionText.textContent = shown.caption ?? '';
    source.href = shown.source;
    count.textContent = microcopy.hologramCount(current + 1, figures.length);
    status.textContent = microcopy.hologramStatus(current + 1, figures.length, shown.alt);
  }
  // 'error' also ends the loading state, so a failed image shows its alt text.
  for (const type of ['load', 'error']) image.addEventListener(type, () => screen.classList.remove('is-loading'));

  /**
   * Open the viewer for a project.
   * @param {number} projectIndex - 1-based platform number
   * @param {number} [first=0] - which figure to start on
   * @returns {boolean} false when the project has no figures (nothing opens)
   */
  function open(projectIndex, first = 0) {
    const project = projects.find((candidate) => candidate.index === projectIndex);
    if (!project?.figures.length) return false;
    figures = project.figures;
    title.textContent = project.title;
    // The viewer glows in the project's own colour (see lightbox.css).
    dialog.style.setProperty('--hue', project.hue);
    // With a single figure there is nothing to step through.
    nav.hidden = figures.length < 2;
    show(first);
    if (!dialog.open) dialog.showModal();
    return true;
  }

  // --- Controls ----------------------------------------------------------------------
  close.addEventListener('click', () => dialog.close());
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  // A click on the dimmed area around the frame lands on the dialog element itself.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (figures.length < 2) return;
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
  // Stop downloading and free the picture once the viewer is closed.
  dialog.addEventListener('close', () => image.removeAttribute('src'));

  // One listener for all buttons: a click on (or inside) a [data-hologram] link.
  root.addEventListener('click', (event) => {
    const button = event.target.closest?.('[data-hologram]');
    if (!button) return;
    // Only when the viewer opened is the link's own navigation cancelled.
    if (open(Number(button.dataset.hologram))) event.preventDefault();
  });

  return { element: dialog, open, close: () => dialog.close(), show };
}
