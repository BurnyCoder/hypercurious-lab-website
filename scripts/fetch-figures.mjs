// scripts/fetch-figures.mjs — downloads the figures shown in the hologram viewer.
//
// Global context: besides its animated backdrop, a platform can project the
// project's real figures (an architecture diagram, a result plot) in the
// "hologram" viewer. The figures come from the project repositories and are
// listed by path in content/projects.js (field `figures`). This script
// downloads each one at the same pinned commit as the README snapshot
// (content/snapshots/manifest.json), converts it to WebP for the web, and
// records where it came from in content/figures.json.
//
// Local explanation, per figure:
//   1. download the file's bytes from raw.githubusercontent.com at the pinned
//      commit (the repositories are public, so no sign-in is involved; `gh api`
//      is not used here because on Windows it fails on binary output),
//   2. shrink it to at most MAX_WIDTH pixels wide and encode it as WebP with
//      sharp (https://sharp.pixelplumbing.com/api-output#webp); pixels are not
//      otherwise altered: no recolouring, cropping or sharpening,
//   3. take the image's alt text from the project's README, if it has one,
//   4. write public/figures/<name>.webp and an entry in content/figures.json.
//
// Usage: npm run fetch:figures   (run `npm run fetch:snapshots` first)
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { OWNER, projectMeta } from '../content/projects.js';
import { readmeAlt } from '../build/readme-text.js';

const FIGURE_DIR = new URL('../public/figures/', import.meta.url);
const SNAPSHOT_DIR = new URL('../content/snapshots/', import.meta.url);
const MANIFEST_URL = new URL('../content/figures.json', import.meta.url);

/** Widest a still figure is stored, in pixels: enough for a full-width viewer on a 2x screen. */
const MAX_WIDTH = 1800;
/** Widest an animated figure is stored: every frame costs bytes. */
const MAX_ANIMATED_WIDTH = 720;

/** Download one file from a public repository at a commit, as bytes. */
async function download(repo, path, sha) {
  // Each path segment is encoded separately so "/" stays a separator.
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  const url = `https://raw.githubusercontent.com/${OWNER}/${repo}/${sha}/${encoded}`;
  // Node's built-in fetch: https://nodejs.org/api/globals.html#fetch
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

/** File name for the web: "<platform number>-<position>-<original name>.webp", lower case, no odd characters. */
function webName(index, position, path) {
  const base = path.split('/').pop().replace(/\.[^.]+$/, '');
  const safe = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${String(index).padStart(2, '0')}-${position}-${safe}.webp`;
}

const snapshots = JSON.parse(readFileSync(new URL('manifest.json', SNAPSHOT_DIR), 'utf8'));
// Start from an empty folder so figures that are no longer listed do not linger.
rmSync(FIGURE_DIR, { recursive: true, force: true });
mkdirSync(FIGURE_DIR, { recursive: true });

const manifest = {};
for (const [i, meta] of projectMeta.entries()) {
  if (!meta.figures?.length) continue;
  const repo = meta.repo ?? meta.slug;
  const { sha } = snapshots[repo];
  const readme = readFileSync(new URL(`${repo}.md`, SNAPSHOT_DIR), 'utf8');
  manifest[repo] = [];
  for (const [n, figure] of meta.figures.entries()) {
    const bytes = await download(repo, figure.path, sha);
    // `animated: true` keeps every frame of a GIF. SVGs are drawn at 2x their
    // nominal size (density 144 instead of 72) so the diagram stays sharp.
    // Source: https://sharp.pixelplumbing.com/api-constructor
    const input = sharp(bytes, { animated: true, density: 144 });
    const { pages = 1 } = await input.metadata();
    const animated = pages > 1;
    const file = webName(i + 1, n + 1, figure.path);
    const info = await input
      .resize({ width: animated ? MAX_ANIMATED_WIDTH : MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: animated ? 70 : 84 })
      .toFile(fileURLToPath(new URL(file, FIGURE_DIR))); // sharp wants a path, not a URL object
    manifest[repo].push({
      path: figure.path, // where the figure lives in the repository
      file, // its name under public/figures/
      width: info.width,
      // For an animation sharp reports the height of all frames stacked; one frame is what is shown.
      height: animated ? Math.round(info.height / pages) : info.height,
      animated,
      bytes: info.size,
      alt: readmeAlt(readme, figure.path), // the README's own alt text, or null
      source: `https://github.com/${OWNER}/${repo}/blob/${sha}/${figure.path}`,
    });
    console.log(`${file}  ${info.width}px  ${(info.size / 1024).toFixed(0)} kB  ${animated ? 'animated' : ''}`);
  }
}
writeFileSync(MANIFEST_URL, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${readdirSync(FIGURE_DIR).length} figures written`);
