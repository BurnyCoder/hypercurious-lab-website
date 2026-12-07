// tests/config.test.js — guards the GitHub Pages base path.
//
// Global context: GitHub Pages serves a project site from /<repo>/. If BASE
// ever drifts from that shape, every asset URL on the deployed site breaks
// while the local dev server keeps working, so this is checked in CI.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import config, { BASE, REPO } from '../vite.config.js';
import { OWNER } from '../content/projects.js';

describe('vite config', () => {
  it('serves the site from /<repo>/ with leading and trailing slash', () => {
    // Vite requires the base to start and end with "/" for a sub-path deploy.
    expect(BASE).toBe(`/${REPO}/`);
    // The exported config must actually use that base.
    expect(config.base).toBe(BASE);
  });
});

describe('link-preview card', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  /** Content of a <meta property="..."> tag of index.html. */
  const meta = (property) => html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`))?.[1];
  // The deployed address: https://<owner>.github.io/<repo>/ (GitHub Pages lower-cases the owner).
  const site = `https://${OWNER.toLowerCase()}.github.io${BASE}`;

  it('points at the deployed site with absolute URLs', () => {
    expect(meta('og:url')).toBe(site);
    expect(meta('og:image')).toBe(`${site}og.jpg`);
  });

  it('has its picture in public/, so the build publishes it at that address', () => {
    expect(existsSync(new URL('../public/og.jpg', import.meta.url))).toBe(true);
  });
});

describe('site icon', () => {
  // Without an icon link a browser asks for /favicon.ico, which is outside the
  // site's folder on GitHub Pages and answers 404.
  it('is named in the page and exists in public/, so the build publishes it', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    // Vite puts the base path in front of root-relative addresses in index.html.
    // Source: https://vite.dev/guide/build#public-base-path
    const [, file] = html.match(/<link rel="icon" href="\/([^"]+)" type="image\/svg\+xml" \/>/) ?? [];
    expect(file).toBe('favicon.svg');
    expect(existsSync(new URL(`../public/${file}`, import.meta.url))).toBe(true);
  });
});
