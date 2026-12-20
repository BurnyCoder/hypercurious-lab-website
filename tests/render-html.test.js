// tests/render-html.test.js — the rendered and the BUILT page contain the owner's text, intact.
//
// Global context: build/render-html.js renders the content to HTML and
// build/content-plugin.js injects it into index.html. These tests parse the
// result with a real DOM (jsdom) and check that
//   - the elements marked data-owner-text contain exactly the corrected owner
//     text, in order, with no interface microcopy mixed in;
//   - the page Vite actually builds contains the same, has no leftover
//     markers, and every site-internal URL carries the GitHub Pages base path.
import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { build } from 'vite';
import { loadContent } from '../build/load-content.js';
import { renderMain, renderNav, renderHudControls, renderSiteData, escapeHtml, ART_NOTE_ID } from '../build/render-html.js';
import { injectContent } from '../build/content-plugin.js';
import { BASE } from '../vite.config.js';
import { microcopy } from '../content/microcopy.js';

/** Collapse every run of whitespace to one space and trim the ends. */
const squash = (text) => text.replace(/\s+/g, ' ').trim();

const content = loadContent();

/** The owner's corrected text in page order: tagline, lead + URL, then title and paragraphs per project. */
function expectedOwnerText() {
  return [
    content.hero.tagline,
    `${content.hero.lead} ${content.hero.url}`,
    ...content.projects.flatMap((p) => [p.title, ...p.paragraphs]),
  ];
}

/** Text of every data-owner-text element in document order, split per block (heading or paragraph). */
function ownerTextBlocks(document) {
  const blocks = [];
  for (const el of document.querySelectorAll('[data-owner-text]')) {
    const paragraphs = el.querySelectorAll('p');
    // A container holds one <p> per paragraph; a heading/paragraph holds its text directly.
    if (paragraphs.length) paragraphs.forEach((p) => blocks.push(squash(p.textContent)));
    else blocks.push(squash(el.textContent));
  }
  return blocks;
}

describe('escapeHtml / injectContent', () => {
  it('escapes the five HTML-significant characters', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
  });

  it('replaces markers and refuses a shell that lacks one', () => {
    expect(injectContent('a <!-- @inject:x --> b', { x: '$1 & $&' })).toBe('a $1 & $& b');
    expect(() => injectContent('no markers', { x: 'y' })).toThrow(/missing the marker/);
  });
});

describe('renderMain()', () => {
  const { document } = new JSDOM(`<main>${renderMain(content, { base: BASE })}</main>`).window;

  it("contains exactly the owner's corrected text, in order, inside data-owner-text elements", () => {
    expect(ownerTextBlocks(document)).toEqual(expectedOwnerText().map(squash));
  });

  it('renders 20 platforms with a title link to the repo and a GitHub button', () => {
    const platforms = [...document.querySelectorAll('article.platform')];
    expect(platforms).toHaveLength(20);
    platforms.forEach((el, i) => {
      const p = content.projects[i];
      expect(el.id).toBe(p.id);
      expect(el.dataset.sketch).toBe(p.sketch);
      expect(el.querySelector('.platform__title a').href).toBe(p.repoUrl);
      const buttons = [...el.querySelectorAll('.platform__actions a')].map((a) => a.href);
      expect(buttons).toContain(p.repoUrl);
      if (p.pagesUrl) expect(buttons).toContain(p.pagesUrl);
    });
  });

  it('names every button after its project, so a list of links read out of context makes sense', () => {
    const labels = [microcopy.github, microcopy.liveSite, microcopy.hologram];
    document.querySelectorAll('article.platform').forEach((el, i) => {
      for (const button of el.querySelectorAll('.platform__actions a')) {
        // Seen: "GitHub". Read by a screen reader: "GitHub: <project title>".
        const hidden = button.querySelector('.visually-hidden');
        expect(hidden.textContent).toBe(`: ${content.projects[i].title}`);
        expect(labels).toContain(button.textContent.slice(0, -hidden.textContent.length));
      }
    });
  });

  it('gives each ring-map link one name: its tooltip repeats the name word for word', () => {
    const nav = new JSDOM(`<nav>${renderNav(content)}</nav>`).window.document;
    const links = [...nav.querySelectorAll('a')];
    expect(links).toHaveLength(20);
    // A tooltip that differs from the name is read out as well (heard with NVDA: every link twice).
    for (const link of links) expect(link.title).toBe(link.textContent);
  });

  it('keeps interface microcopy out of the owner-text elements', () => {
    for (const el of document.querySelectorAll('[data-owner-text]')) {
      expect(el.querySelector('[data-microcopy]')).toBeNull();
      expect(el.closest('[data-microcopy]')).toBeNull();
    }
  });

  it('hides decorative parts from assistive technology', () => {
    for (const el of document.querySelectorAll('.platform__rig, canvas')) {
      expect(el.getAttribute('aria-hidden')).toBe('true');
    }
  });
});

describe('the note about the artwork', () => {
  // The page as far as the note is concerned: the heads-up display's controls, then <main>.
  const { document } = new JSDOM(`<header class="hud">${renderHudControls()}</header><main>${renderMain(content, { base: BASE })}</main>`).window;
  const note = document.getElementById(ART_NOTE_ID);
  /** Every button that names the note as its popover, in page order. */
  const buttons = [...document.querySelectorAll(`button[popovertarget="${ART_NOTE_ID}"]`)];

  it('says in the hero, always visible, that the scene is imaginative futuristic art', () => {
    const line = document.querySelector('.hero .hero__art');
    expect(line.querySelector('.hero__art-text').textContent).toBe(microcopy.art.line);
    expect(microcopy.art.line).toContain('imaginative futuristic art');
    // Written for the site: marked as such, and outside the owner's text.
    expect(line.hasAttribute('data-microcopy')).toBe(true);
    expect(line.closest('[data-owner-text]')).toBeNull();
    // After the owner's lines and before the scroll cue.
    const order = [...document.querySelector('.hero').children].map((el) => el.className);
    expect(order.indexOf('hero__art')).toBe(order.indexOf('hero__lead') + 1);
    expect(order.indexOf('hero__cue')).toBe(order.indexOf('hero__art') + 1);
  });

  it('is a popover in the served page, named by its heading, with every sentence of the explanation', () => {
    // A bare `popover` attribute is the "auto" state: Escape and a click outside close it.
    // Source: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover
    expect(note.getAttribute('popover')).toBe('');
    expect(document.getElementById(note.getAttribute('aria-labelledby')).textContent).toBe(microcopy.art.title);
    expect(note.querySelector('.artnote__intro').textContent).toBe(microcopy.art.intro);
    // The legend: one term and one description per thing in the scene, in order.
    const terms = [...note.querySelectorAll('dl > div > dt')].map((el) => el.textContent);
    const texts = [...note.querySelectorAll('dl > div > dd')].map((el) => el.textContent);
    expect(terms).toEqual(microcopy.art.legend.map((item) => item.term));
    expect(texts).toEqual(microcopy.art.legend.map((item) => item.text));
    expect(terms.length).toBeGreaterThanOrEqual(4);
  });

  it('opens from the heads-up display, the hero and the footer, and closes from inside, without a script', () => {
    const where = (button) => ['.hud', '.hero', '.footer', `#${ART_NOTE_ID}`].find((selector) => button.closest(selector));
    expect(buttons.map(where)).toEqual(['.hud', '.hero', `#${ART_NOTE_ID}`, '.footer']);
    for (const button of buttons) {
      expect(button.getAttribute('type')).toBe('button');
      if (note.contains(button)) {
        // The close button only ever hides; its name is its label, its glyph is decoration.
        expect(button.getAttribute('popovertargetaction')).toBe('hide');
        expect(button.getAttribute('aria-label')).toBe(microcopy.art.close);
      } else {
        // No action given: the default, "toggle".
        // Source: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#popovertargetaction
        expect(button.hasAttribute('popovertargetaction')).toBe(false);
        expect(button.textContent).toBe(microcopy.art.open);
      }
    }
  });

  it('says what the robots can be seen doing, as the scene shows it', () => {
    // The scene has a carrier, welders and a robot hauling a magnet (src/robots/fleet.js),
    // and one stretch of the ring that is still open (src/scene/sitePlan.js).
    const robots = microcopy.art.legend.find((item) => item.term === 'The flying robots');
    for (const words of ['building the collider', 'carrying magnet segments', 'welding', 'last open stretch']) expect(robots.text).toContain(words);
    expect(note.textContent).toContain(robots.text);
    // The whimsical pings mention the building too.
    for (const topic of [/weld/, /magnet/]) expect(microcopy.pings.some((ping) => topic.test(ping))).toBe(true);
  });

  it("is interface text: kept apart from the owner's text", () => {
    expect(note.hasAttribute('data-microcopy')).toBe(true);
    expect(note.closest('[data-owner-text]')).toBeNull();
    expect(note.querySelector('[data-owner-text]')).toBeNull();
  });

  it('follows the hero, so it is read right after the line that announces it', () => {
    expect(document.querySelector('.hero').nextElementSibling).toBe(note);
  });
});

describe('renderNav() / renderSiteData()', () => {
  it('links every platform from the ring map', () => {
    const { document } = new JSDOM(`<nav>${renderNav(content)}</nav>`).window;
    const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(content.projects.map((p) => `#${p.id}`));
  });

  it('emits JSON that cannot close its <script> element', () => {
    const json = renderSiteData(content, { base: BASE });
    expect(json).not.toContain('<');
    const data = JSON.parse(json);
    expect(data.projects.map((p) => p.sketch)).toEqual(content.projects.map((p) => p.sketch));
  });
});

describe('the built page (vite build)', () => {
  let html = '';

  beforeAll(async () => {
    // Build in memory (write: false) so the test neither needs nor touches dist/.
    // Source: https://vite.dev/guide/api-javascript.html#build
    const result = await build({ logLevel: 'silent', build: { write: false } });
    const outputs = (Array.isArray(result) ? result : [result]).flatMap((r) => r.output);
    html = String(outputs.find((o) => o.fileName === 'index.html').source);
  }, 120_000);

  it('has no leftover injection markers', () => {
    expect(html).not.toContain('@inject:');
  });

  it("contains exactly the owner's corrected text, in order", () => {
    const { document } = new JSDOM(html).window;
    expect(ownerTextBlocks(document)).toEqual(expectedOwnerText().map(squash));
  });

  it('prefixes every site-internal URL with the GitHub Pages base path', () => {
    const { document } = new JSDOM(html).window;
    const urls = [
      ...[...document.querySelectorAll('[src]')].map((el) => el.getAttribute('src')),
      ...[...document.querySelectorAll('link[href], a[href]')].map((el) => el.getAttribute('href')),
    ];
    expect(urls.length).toBeGreaterThan(20);
    for (const url of urls) {
      // Allowed: external links, in-page anchors, or paths under the base.
      const ok = /^https?:\/\//.test(url) || url.startsWith('#') || url.startsWith(BASE);
      expect(ok, `URL without base path: ${url}`).toBe(true);
    }
  });

  it('embeds parseable site data', () => {
    const { document } = new JSDOM(html).window;
    const data = JSON.parse(document.getElementById('site-data').textContent);
    expect(data.projects).toHaveLength(20);
  });

  it('has the note about the artwork and a button for it in the heads-up display', () => {
    const { document } = new JSDOM(html).window;
    expect(document.getElementById(ART_NOTE_ID).textContent).toContain(microcopy.art.intro);
    expect(document.querySelector(`.hud > .hud__controls > button[popovertarget="${ART_NOTE_ID}"]`).textContent).toBe(microcopy.art.open);
    // The page's description for search engines says what the scene is, too.
    expect(document.querySelector('meta[name="description"]').content).toContain('imaginative futuristic art');
  });
});
