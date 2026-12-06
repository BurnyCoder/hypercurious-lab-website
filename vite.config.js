// vite.config.js — build configuration for the Hypercurious Lab website.
//
// Global context: the site is a static single page deployed to GitHub Pages
// as a *project* site, so it is served from /<repo-name>/ rather than from /.
// Vite's `base` option rewrites every asset URL it knows about to that prefix.
// Source: https://vite.dev/guide/static-deploy.html#github-pages
import { defineConfig } from 'vite';
import { contentPlugin } from './build/content-plugin.js';

// The repository name on GitHub; GitHub Pages serves the site at /<REPO>/.
export const REPO = 'hypercurious-lab-website';

// The public base path, with leading and trailing slash as Vite requires.
// Source: https://vite.dev/config/shared-options.html#base
export const BASE = `/${REPO}/`;

export default defineConfig({
  // Prefix for all built asset URLs (see BASE above).
  base: BASE,
  // Injects the hero, the 20 project platforms and the navigation, rendered
  // from content/source.md, into index.html (see build/content-plugin.js).
  plugins: [contentPlugin()],
  // Vitest reads its options from the `test` key of the Vite config.
  // Source: https://vitest.dev/config/
  test: {
    // Plain Node environment: the tests exercise pure modules, no browser DOM.
    environment: 'node',
    // Only files in tests/ are test files.
    include: ['tests/**/*.test.js'],
  },
});
