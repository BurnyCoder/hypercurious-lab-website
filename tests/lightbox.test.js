// @vitest-environment jsdom
// tests/lightbox.test.js — the hologram viewer (src/lightbox/lightbox.js).
//
// Global context: the viewer is a native <dialog>. jsdom does not implement
// showModal() and close(), so minimal stand-ins are installed: they flip the
// `open` attribute and fire the 'close' event, which is all the viewer relies
// on. Focus trapping, Escape and the backdrop are the browser's own work and
// are checked by hand in a real browser.
import { describe, it, expect, beforeEach } from 'vitest';
import { createLightbox } from '../src/lightbox/lightbox.js';
import { microcopy } from '../content/microcopy.js';

/** Two projects: one with two figures, one with a single figure; and one without any. */
const projects = [
  {
    index: 1,
    title: 'First project',
    hue: 190,
    figures: [
      { src: '/base/figures/01-1-a.webp', alt: 'Architecture of the first project', caption: 'Architecture of the first project', width: 1600, height: 800, source: 'https://github.com/o/r/blob/abc/a.png' },
      { src: '/base/figures/01-2-b.webp', alt: 'Figure from the repository', caption: null, width: 900, height: 600, source: 'https://github.com/o/r/blob/abc/b.png' },
    ],
  },
  {
    index: 2,
    title: 'Second project',
    hue: 208,
    figures: [{ src: '/base/figures/02-1-c.webp', alt: 'Only figure', caption: 'Only figure', width: 1200, height: 700, source: 'https://github.com/o/s/blob/def/c.svg' }],
  },
  { index: 3, title: 'Third project', hue: 226, figures: [] },
];

/** The viewer's parts, looked up fresh. */
function parts() {
  const dialog = document.querySelector('dialog.holo');
  return {
    dialog,
    title: dialog.querySelector('.holo__title'),
    image: dialog.querySelector('.holo__image'),
    text: dialog.querySelector('.holo__text'),
    source: dialog.querySelector('.holo__source'),
    nav: dialog.querySelector('.holo__nav'),
    count: dialog.querySelector('.holo__count'),
    close: dialog.querySelector('.holo__close'),
    steps: dialog.querySelectorAll('.holo__step'),
    screen: dialog.querySelector('.holo__screen'),
  };
}

beforeEach(() => {
  document.body.innerHTML = `
    <a id="one" href="/base/figures/01-1-a.webp" data-hologram="1"><span>Project hologram</span></a>
    <a id="two" href="/base/figures/02-1-c.webp" data-hologram="2">Project hologram</a>
    <a id="three" href="/somewhere" data-hologram="3">Project hologram</a>
    <a id="plain" href="/elsewhere">Plain link</a>`;
  // Stand-ins for the dialog methods jsdom lacks.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

/** Click an element and report whether the click's default action was cancelled. */
function click(target) {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

describe('hologram viewer', () => {
  it('opens on the first figure of a project, with its caption, size and source', () => {
    const viewer = createLightbox({ projects });
    expect(viewer.open(1)).toBe(true);
    const { dialog, title, image, text, source, nav, count } = parts();
    expect(dialog.open).toBe(true);
    expect(title.textContent).toBe('First project');
    expect(image.getAttribute('src')).toBe('/base/figures/01-1-a.webp');
    expect(image.alt).toBe('Architecture of the first project');
    expect(image.width).toBe(1600);
    expect(image.height).toBe(800);
    expect(text.textContent).toBe('Architecture of the first project');
    expect(source.getAttribute('href')).toBe('https://github.com/o/r/blob/abc/a.png');
    expect(source.textContent).toBe(microcopy.hologramSource);
    expect(nav.hidden).toBe(false);
    expect(count.textContent).toBe('1 / 2');
    // The viewer takes the project's colour.
    expect(dialog.style.getPropertyValue('--hue')).toBe('190');
  });

  it('is labelled for assistive technology', () => {
    createLightbox({ projects });
    const { dialog, title, close, steps, nav } = parts();
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    expect(close.getAttribute('aria-label')).toBe(microcopy.hologramClose);
    expect(steps[0].getAttribute('aria-label')).toBe(microcopy.hologramPrev);
    expect(steps[1].getAttribute('aria-label')).toBe(microcopy.hologramNext);
    expect(nav.getAttribute('aria-label')).toBe(microcopy.hologramNav);
  });

  it('says in words which figure is shown, whenever it changes', () => {
    const viewer = createLightbox({ projects });
    viewer.open(1);
    const { dialog, count, steps } = parts();
    const status = dialog.querySelector('.holo__status');
    // A polite live region: a screen reader reads its new text when the figure changes.
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe(microcopy.hologramStatus(1, 2, 'Architecture of the first project'));
    click(steps[1]);
    expect(status.textContent).toBe(microcopy.hologramStatus(2, 2, 'Figure from the repository'));
    // The bare "2 / 2" is for the eye; read aloud it is "two slash two".
    expect(count.getAttribute('aria-hidden')).toBe('true');
  });

  it('does not read a caption twice or announce a page landmark inside the dialog', () => {
    const viewer = createLightbox({ projects });
    viewer.open(1);
    const { dialog, image, text } = parts();
    // The caption is the image's alt text word for word: the image says it, the caption is for the eye.
    expect(text.textContent).toBe(image.alt);
    expect(text.getAttribute('aria-hidden')).toBe('true');
    // <header> inside a dialog is exposed as the page's banner (heard with NVDA).
    expect(dialog.querySelector('header, footer, main')).toBeNull();
  });

  it('steps through the figures and wraps round at both ends', () => {
    const viewer = createLightbox({ projects });
    viewer.open(1);
    const { image, text, count, steps } = parts();
    click(steps[1]); // next
    expect(image.getAttribute('src')).toBe('/base/figures/01-2-b.webp');
    expect(count.textContent).toBe('2 / 2');
    expect(text.textContent).toBe(''); // no caption when the README has no alt text
    expect(image.alt).toBe('Figure from the repository'); // but always an alt text
    click(steps[1]); // next wraps to the first
    expect(count.textContent).toBe('1 / 2');
    click(steps[0]); // previous wraps to the last
    expect(count.textContent).toBe('2 / 2');
  });

  it('steps with the arrow keys', () => {
    const viewer = createLightbox({ projects });
    viewer.open(1);
    const { dialog, count } = parts();
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(count.textContent).toBe('2 / 2');
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(count.textContent).toBe('1 / 2');
  });

  it('hides the stepping controls for a single figure', () => {
    const viewer = createLightbox({ projects });
    viewer.open(2);
    const { dialog, nav, count } = parts();
    expect(nav.hidden).toBe(true);
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(count.textContent).toBe('1 / 1'); // arrow keys do nothing
  });

  it('opens from a click on a hologram button and cancels the link', () => {
    createLightbox({ projects });
    // The click lands on a child of the link, as it does on the real button's label.
    expect(click(document.querySelector('#one span'))).toBe(true);
    expect(parts().dialog.open).toBe(true);
    expect(parts().title.textContent).toBe('First project');
  });

  it('leaves the link alone when the project has no figures, and ignores other links', () => {
    createLightbox({ projects });
    expect(click(document.getElementById('three'))).toBe(false);
    expect(click(document.getElementById('plain'))).toBe(false);
    expect(parts().dialog.open).toBe(false);
  });

  it('closes from the close button and from a click on the dimmed surround', () => {
    const viewer = createLightbox({ projects });
    viewer.open(1);
    click(parts().close);
    expect(parts().dialog.open).toBe(false);

    viewer.open(1);
    click(parts().image); // a click inside the frame keeps it open
    expect(parts().dialog.open).toBe(true);
    click(parts().dialog); // a click on the dialog element itself is the surround
    expect(parts().dialog.open).toBe(false);
  });

  it('drops the image when closed, so nothing keeps downloading', () => {
    const viewer = createLightbox({ projects });
    viewer.open(1);
    viewer.close();
    expect(parts().image.hasAttribute('src')).toBe(false);
  });

  it('shows a loading state until the image has arrived or failed', () => {
    const viewer = createLightbox({ projects });
    viewer.open(1);
    const { screen, image } = parts();
    expect(screen.classList.contains('is-loading')).toBe(true);
    image.dispatchEvent(new Event('load'));
    expect(screen.classList.contains('is-loading')).toBe(false);
    viewer.show(1);
    expect(screen.classList.contains('is-loading')).toBe(true);
    image.dispatchEvent(new Event('error'));
    expect(screen.classList.contains('is-loading')).toBe(false);
  });
});
