// build/load-content.js — turns content/source.md into structured site content.
//
// Global context: the owner's text (content/source.md) is the single source of
// truth for every title, link and paragraph on the site. Nothing is retyped
// elsewhere. This module (Node only, used at build time and in tests):
//   1. parses the markdown list into a hero block and 20 projects,
//   2. applies the reviewed typo fixes from content/corrections.js,
//   3. merges per-project metadata from content/projects.js,
//   4. derives the README top-up text from its quotes (content/topups.js,
//      build/readme-text.js),
//   5. attaches the downloaded hologram figures (content/figures.json) and the
//      pinned README each project was read at (content/snapshots/manifest.json).
//
// Local explanation: the source is a small, regular markdown document:
//
//   <lead line ending in a URL>
//
//   <tagline>
//
//   - [Title](https://github.com/Owner/repo): paragraph on the same line
//   - [Title](https://github.com/Owner/repo):
//   <TAB>paragraph one
//   <TAB>
//   <TAB>paragraph two
//
// so a few regular expressions are enough; no markdown library is needed.
import { existsSync, readFileSync } from 'node:fs';
import { corrections } from '../content/corrections.js';
import { projectMeta, OWNER } from '../content/projects.js';
import { topUps } from '../content/topups.js';
import { topUpText } from './readme-text.js';

// Absolute location of the owner's text, resolved relative to this file so it
// works from any working directory (Vite config, Vitest, scripts).
const SOURCE_URL = new URL('../content/source.md', import.meta.url);
// Written by scripts/fetch-figures.mjs: repo -> downloaded figures.
const FIGURES_URL = new URL('../content/figures.json', import.meta.url);
// Written by scripts/fetch-snapshots.mjs: repo -> the commit its README was read at.
const SNAPSHOTS_URL = new URL('../content/snapshots/manifest.json', import.meta.url);

/** Read a generated JSON file, or an empty object when it has not been generated. */
function readGenerated(url) {
  return existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : {};
}

// First hue (degrees on the colour wheel) and the step between neighbouring
// platforms: 20 platforms x 18 degrees = one full trip around the spectrum,
// so scrolling the page is also a journey through the rainbow.
const HUE_START = 190;
const HUE_STEP = 18;

/** Read content/source.md as text with Unix line endings. */
export function readSource() {
  // Normalise CRLF so parsing is identical on Windows and Linux checkouts.
  return readFileSync(SOURCE_URL, 'utf8').replace(/\r\n/g, '\n');
}

/**
 * Parse the owner's markdown into { hero, projects } without changing a character
 * of the text (only indentation and line breaks inside a paragraph are folded).
 * @param {string} source - contents of content/source.md
 */
export function parseSource(source) {
  // Offset of the first list item ("- [" at the start of a line).
  const firstItem = source.search(/^- \[/m);
  if (firstItem < 0) throw new Error('source.md: no "- [Title](url)" list items found');

  // --- Hero: the non-empty lines above the list -----------------------------
  const headLines = source
    .slice(0, firstItem) // everything before the list
    .split('\n') // one entry per line
    .map((line) => line.trim()) // drop indentation / trailing spaces
    .filter(Boolean); // drop blank lines
  if (headLines.length !== 2) {
    throw new Error(`source.md: expected 2 intro lines (lead + tagline), found ${headLines.length}`);
  }
  // The lead line is "<sentence> <url>"; split the trailing URL off so it can become a link.
  const leadMatch = headLines[0].match(/^(.*\S)\s+(https?:\/\/\S+)$/);
  if (!leadMatch) throw new Error('source.md: lead line must end with a URL');
  const hero = { lead: leadMatch[1], url: leadMatch[2], tagline: headLines[1] };

  // --- Projects: split the list at each "- [" that starts a line ------------
  // The lookahead keeps the "- [" marker with its item instead of consuming it.
  const items = source.slice(firstItem).split(/^(?=- \[)/m);
  const projects = items.map((item, i) => {
    // "- [Title](https://github.com/owner/repo)" then an optional ":" then the body.
    const m = item.match(/^- \[([^\]]+)\]\((https:\/\/github\.com\/[^)\s]+)\):?([\s\S]*)$/);
    if (!m) throw new Error(`source.md: list item ${i + 1} is not "- [Title](github url): text"`);
    const [, title, url, body] = m;
    return { title, url, paragraphs: splitParagraphs(body) };
  });

  return { hero, projects };
}

/**
 * Split an item's body into paragraphs: blank (or whitespace-only) lines
 * separate paragraphs; lines inside a paragraph are joined with one space.
 * @param {string} body
 * @returns {string[]}
 */
function splitParagraphs(body) {
  const paragraphs = [];
  let current = []; // lines of the paragraph being collected
  for (const raw of body.split('\n')) {
    const line = raw.trim(); // remove the TAB indentation and trailing spaces
    if (line) {
      current.push(line);
    } else if (current.length) {
      // A blank line closes the current paragraph.
      paragraphs.push(current.join(' '));
      current = [];
    }
  }
  if (current.length) paragraphs.push(current.join(' ')); // last paragraph has no trailing blank line
  return paragraphs;
}

/** Count non-overlapping occurrences of `needle` in `haystack`. */
function countOccurrences(haystack, needle) {
  return haystack.split(needle).length - 1;
}

/**
 * Apply the reviewed typo fixes. Every fix must match exactly once in its
 * field; anything else throws, so a stale entry can never silently do nothing
 * and an ambiguous entry can never change the wrong place.
 * @param {{hero: object, projects: object[]}} parsed - output of parseSource
 * @param {object[]} fixes - entries shaped like content/corrections.js
 */
export function applyCorrections(parsed, fixes = corrections) {
  // Work on a deep copy so the uncorrected parse stays available to tests.
  const out = structuredClone(parsed);

  for (const fix of fixes) {
    const label = `correction ${JSON.stringify(fix.from)}`;
    if (fix.where === 'hero') {
      if (countOccurrences(out.hero.lead, fix.from) !== 1) throw new Error(`${label}: must occur exactly once in the hero lead`);
      out.hero.lead = out.hero.lead.replace(fix.from, fix.to);
      continue;
    }
    const project = out.projects[fix.project - 1]; // `project` is 1-based
    if (!project) throw new Error(`${label}: project ${fix.project} does not exist`);
    if (fix.where === 'title') {
      if (countOccurrences(project.title, fix.from) !== 1) throw new Error(`${label}: must occur exactly once in title ${fix.project}`);
      project.title = project.title.replace(fix.from, fix.to);
    } else if (fix.where === 'text') {
      // Total occurrences across all paragraphs of this project must be one.
      const total = project.paragraphs.reduce((n, p) => n + countOccurrences(p, fix.from), 0);
      if (total !== 1) throw new Error(`${label}: must occur exactly once in text ${fix.project}, found ${total}`);
      project.paragraphs = project.paragraphs.map((p) => p.replace(fix.from, fix.to));
    } else {
      throw new Error(`${label}: unknown "where" value ${JSON.stringify(fix.where)}`);
    }
  }
  return out;
}

/** Count whitespace-separated words in a list of paragraphs. */
export function countWords(paragraphs) {
  return paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
}

/**
 * Load the complete site content: corrected owner text + metadata.
 * @returns {{hero: object, projects: object[]}}
 */
export function loadContent() {
  const corrected = applyCorrections(parseSource(readSource()));
  if (corrected.projects.length !== projectMeta.length) {
    throw new Error(`source.md has ${corrected.projects.length} projects but content/projects.js has ${projectMeta.length}`);
  }

  const downloaded = readGenerated(FIGURES_URL);
  const snapshots = readGenerated(SNAPSHOTS_URL);

  const projects = corrected.projects.map((project, i) => {
    const meta = projectMeta[i];
    // The metadata row must describe the same repo as the owner's link at this position.
    if (!project.url.endsWith(`/${meta.slug}`)) {
      throw new Error(`content/projects.js row ${i + 1} (${meta.slug}) does not match source link ${project.url}`);
    }
    // Renamed repos link to their current name; all others keep the owner's link.
    const repoName = meta.repo ?? meta.slug;
    const number = i + 1; // 1-based position shown on the platform
    return {
      index: number,
      id: `platform-${String(number).padStart(2, '0')}`, // anchor id, e.g. platform-07
      slug: meta.slug,
      repoName,
      title: project.title,
      repoUrl: `https://github.com/${OWNER}/${repoName}`,
      // GitHub Pages project sites live at https://<owner lowercased>.github.io/<repo>/.
      pagesUrl: meta.pages ? `https://${OWNER.toLowerCase()}.github.io/${repoName}/` : null,
      paragraphs: project.paragraphs,
      // Top-up paragraphs: the quotes as stored, and the plain text derived from them.
      more: (topUps[repoName] ?? []).map((quotes) => ({ quotes, text: topUpText(quotes) })),
      // The README the top-ups and figure captions were read from, at its pinned commit.
      readmeUrl: snapshots[repoName]?.url ?? null,
      // Each listed figure must have been downloaded (npm run fetch:figures).
      figures: (meta.figures ?? []).map((figure) => {
        const entry = (downloaded[repoName] ?? []).find((candidate) => candidate.path === figure.path);
        if (!entry) throw new Error(`figure ${repoName}/${figure.path} is missing from content/figures.json: run "npm run fetch:figures"`);
        return entry;
      }),
      sketch: meta.sketch,
      hue: (HUE_START + i * HUE_STEP) % 360,
    };
  });

  return { hero: corrected.hero, projects };
}
