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
import { renderMain, renderNav, renderSiteData, escapeHtml } from '../build/render-html.js';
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
});
