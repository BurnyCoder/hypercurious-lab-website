// build/content-plugin.js — Vite plugin that injects the rendered content into index.html.
//
// Global context: index.html is a shell with three markers. At build time (and
// on every dev-server page load) this plugin replaces them with HTML rendered
// from content/source.md, so the served page already contains all text.
//
// Local explanation:
//   - `configResolved` captures the final `base` so injected URLs carry it.
//   - `transformIndexHtml` is Vite's hook for rewriting index.html.
//     Source: https://vite.dev/guide/api-plugin.html#transformindexhtml
//   - `configureServer` watches content/source.md, which is read with fs and
//     is therefore invisible to Vite's module graph, and reloads the page when
//     it changes. (JS files imported by vite.config.js are config dependencies;
//     Vite restarts the dev server by itself when those change.)
//     Source: https://vite.dev/guide/api-plugin.html#configureserver
import { fileURLToPath } from 'node:url';
import { loadContent } from './load-content.js';
import { renderInjections } from './render-html.js';

// Absolute path of the owner's text, for the dev-server file watcher.
const SOURCE_PATH = fileURLToPath(new URL('../content/source.md', import.meta.url));

/**
 * Replace every `<!-- @inject:<name> -->` marker in `html`.
 * Throws if a marker is missing, so a broken shell fails the build loudly.
 * @param {string} html - contents of index.html
 * @param {Record<string, string>} injections - marker name -> HTML
 */
export function injectContent(html, injections) {
  let out = html;
  for (const [name, value] of Object.entries(injections)) {
    const marker = `<!-- @inject:${name} -->`;
    if (!out.includes(marker)) throw new Error(`index.html is missing the marker ${marker}`);
    // A replacer function is used so "$" sequences in the content are never
    // interpreted as replacement patterns by String.prototype.replace.
    out = out.replace(marker, () => value);
  }
  return out;
}

/** The Vite plugin. */
export function contentPlugin() {
  let base = '/'; // replaced with the resolved config value below

  return {
    name: 'hypercurious-content',

    // Called once Vite has resolved its config; remember the public base path.
    configResolved(config) {
      base = config.base;
    },

    // Rewrite index.html: swap the markers for the rendered content.
    transformIndexHtml(html) {
      return injectContent(html, renderInjections(loadContent(), { base }));
    },

    // Dev server only: reload the browser when the owner's text changes.
    configureServer(server) {
      server.watcher.add(SOURCE_PATH); // make chokidar watch the file
      server.watcher.on('change', (file) => {
        if (file === SOURCE_PATH) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
