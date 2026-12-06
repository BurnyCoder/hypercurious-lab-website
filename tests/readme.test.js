// tests/readme.test.js — everything the site takes from the projects' repositories.
//
// Global context: besides the owner's own text, the site shows two things
// taken from each project's repository: README sentences that top up short
// descriptions (content/topups.js), and figures for the hologram viewer
// (content/projects.js -> public/figures/). These tests are the guarantee
// that none of it was retyped or invented:
//   1. every top-up quote occurs in the README snapshot saved at a pinned
//      commit, and the snapshot has not been edited since it was saved;
//   2. the text shown is exactly the quotes with markdown markup removed;
//   3. every figure file exists, is recorded with the commit it came from, and
//      nothing unlisted is published.
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { containsQuote, normaliseSpace, readmeAlt, stripMarkdown, topUpProblems, topUpText } from '../build/readme-text.js';
import { loadContent, countWords } from '../build/load-content.js';
import { OWNER, projectMeta } from '../content/projects.js';
import { topUps } from '../content/topups.js';

const root = new URL('../', import.meta.url);
const readText = (path) => readFileSync(new URL(path, root), 'utf8');
const snapshots = JSON.parse(readText('content/snapshots/manifest.json'));
const figures = JSON.parse(readText('content/figures.json'));
const content = loadContent();
/** Current repository name of every project, in page order. */
const repos = projectMeta.map((meta) => meta.repo ?? meta.slug);

describe('markdown stripping', () => {
  it('keeps the words of links, emphasis and code spans and drops the markup', () => {
    expect(stripMarkdown('A **bold** and *italic* claim with `code_name` and a [link](https://example.org/a_b).')).toBe(
      'A bold and italic claim with code_name and a link.',
    );
    expect(stripMarkdown('__Strong__ and _soft_ emphasis.')).toBe('Strong and soft emphasis.');
  });

  it('leaves snake_case names, arithmetic and comparisons alone', () => {
    expect(stripMarkdown('The run ended as confirmation_failed with 3 * 4 = 12 and p < 0.05 > 0.01.')).toBe(
      'The run ended as confirmation_failed with 3 * 4 = 12 and p < 0.05 > 0.01.',
    );
  });

  it('drops images and HTML tags, unescapes backslash escapes and folds line breaks', () => {
    expect(stripMarkdown('Before ![alt text](a.png) after.')).toBe('Before after.');
    expect(stripMarkdown('H<sub>2</sub>O<br>is wet.')).toBe('H2Ois wet.');
    expect(stripMarkdown('Stars \\* and under\\_scores.')).toBe('Stars * and under_scores.');
    expect(stripMarkdown('One line\nbroken   in\ttwo.')).toBe('One line broken in two.');
  });

  it('joins the quotes of a paragraph with single spaces', () => {
    expect(topUpText(['First **sentence**.', 'Second\nsentence.'])).toBe('First sentence. Second sentence.');
  });
});

describe('quote matching', () => {
  const readme = 'Intro line.\n\nThe model **passes** the test\nin 3 of 5 runs. Another sentence.';

  it('finds a quote whatever the line wrapping, and nothing else', () => {
    expect(containsQuote(readme, 'The model **passes** the test in 3 of 5 runs.')).toBe(true);
    expect(containsQuote(readme, 'The model **passes** the test\n  in 3 of 5 runs.')).toBe(true);
    expect(containsQuote(readme, 'The model passes the test in 3 of 5 runs.')).toBe(false); // markup must match too
    expect(containsQuote(readme, 'The model **passes** the test in 4 of 5 runs.')).toBe(false);
    expect(containsQuote(readme, '   ')).toBe(false);
  });

  it('flags text that was cut badly', () => {
    expect(topUpProblems('A clean sentence.')).toEqual([]);
    expect(topUpProblems('"Quoted start" is fine too.')).toEqual([]);
    expect(topUpProblems('lower-case start.')).not.toEqual([]);
    expect(topUpProblems('No end punctuation')).not.toEqual([]);
    expect(topUpProblems('Has a [dangling](link.')).not.toEqual([]);
    expect(topUpProblems('- A list item.')).not.toEqual([]);
    expect(topUpProblems('A table | cell.')).not.toEqual([]);
  });
});

describe('README alt text lookup', () => {
  it('reads the alt text of markdown and HTML images by path', () => {
    const readme = [
      '![System **overview**](reports/figures/architecture.png)',
      '<img src="./docs/app.png" alt="The app" width="600">',
      "<img alt='Single quoted' src='https://raw.githubusercontent.com/o/r/main/docs/b.png'>",
      '![](docs/empty.png)',
      '[Full-size PNG](docs/linked.png)',
    ].join('\n');
    expect(readmeAlt(readme, 'reports/figures/architecture.png')).toBe('System overview');
    expect(readmeAlt(readme, 'docs/app.png')).toBe('The app');
    expect(readmeAlt(readme, 'docs/b.png')).toBe('Single quoted');
    expect(readmeAlt(readme, 'docs/empty.png')).toBeNull(); // empty alt text
    expect(readmeAlt(readme, 'docs/linked.png')).toBeNull(); // a link, not an image
    expect(readmeAlt(readme, 'docs/missing.png')).toBeNull();
  });
});

describe('README snapshots', () => {
  it('exist for all 20 projects, each pinned to a commit', () => {
    expect(Object.keys(snapshots).sort()).toEqual([...repos].sort());
    for (const repo of repos) {
      const { sha, path, url } = snapshots[repo];
      expect(sha).toMatch(/^[0-9a-f]{40}$/);
      expect(url).toBe(`https://github.com/${OWNER}/${repo}/blob/${sha}/${path}`);
    }
  });

  it('have not been edited since they were saved', () => {
    for (const repo of repos) {
      // Compared with line endings normalised, so a Windows checkout gives the same fingerprint.
      const text = readText(`content/snapshots/${repo}.md`).replace(/\r\n/g, '\n');
      expect(createHash('sha256').update(text).digest('hex'), repo).toBe(snapshots[repo].sha256);
    }
  });
});

describe('README top-ups', () => {
  const toppedUp = Object.keys(topUps);

  it('belong to known projects and are lists of paragraphs of quotes', () => {
    for (const repo of toppedUp) {
      expect(repos, repo).toContain(repo);
      expect(Array.isArray(topUps[repo]) && topUps[repo].length > 0, repo).toBe(true);
      for (const paragraph of topUps[repo]) {
        expect(Array.isArray(paragraph) && paragraph.length > 0, repo).toBe(true);
        for (const quote of paragraph) expect(typeof quote).toBe('string');
      }
    }
  });

  it('quote the saved README exactly', () => {
    for (const repo of toppedUp) {
      const readme = readText(`content/snapshots/${repo}.md`);
      for (const quote of topUps[repo].flat()) {
        expect(containsQuote(readme, quote), `${repo}: ${quote.slice(0, 80)}`).toBe(true);
      }
    }
  });

  it('use each quote once', () => {
    for (const repo of toppedUp) {
      const quotes = topUps[repo].flat().map(normaliseSpace);
      expect(new Set(quotes).size, repo).toBe(quotes.length);
    }
  });

  it('show exactly the quotes with markup removed, as clean sentences', () => {
    for (const project of content.projects) {
      const quoted = topUps[project.repoName] ?? [];
      expect(project.more.map((item) => item.text)).toEqual(quoted.map(topUpText));
      for (const item of project.more) expect(topUpProblems(item.text), `${project.repoName}: ${item.text.slice(0, 80)}`).toEqual([]);
    }
  });

  it("do not repeat the owner's own sentences", () => {
    for (const project of content.projects) {
      const owner = normaliseSpace(project.paragraphs.join(' '));
      for (const item of project.more) {
        // A top-up sentence of some length must not already be in the owner's text.
        for (const sentence of item.text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 40)) {
          expect(owner.includes(sentence), `${project.repoName}: ${sentence.slice(0, 80)}`).toBe(false);
        }
      }
    }
  });

  it('bring every description to a similar length', () => {
    for (const project of content.projects) {
      const words = countWords([...project.paragraphs, ...project.more.map((item) => item.text)]);
      // Every platform has at least 110 words ...
      expect(words, `${project.repoName} has ${words} words`).toBeGreaterThanOrEqual(110);
      // ... and a topped-up one stays at or under 200 (the owner's long texts are left alone).
      if (project.more.length) expect(words, `${project.repoName} has ${words} words`).toBeLessThanOrEqual(200);
    }
  });

  it('link to the README at the commit the sentences were taken from', () => {
    for (const project of content.projects) {
      expect(project.readmeUrl).toBe(snapshots[project.repoName].url);
    }
  });
});

describe('hologram figures', () => {
  const published = readdirSync(new URL('public/figures/', root)).sort();
  const listed = content.projects.flatMap((project) => project.figures);

  it('publishes exactly the listed figures (file names compared case-sensitively)', () => {
    expect(listed.map((figure) => figure.file).sort()).toEqual(published);
    expect(new Set(published).size).toBe(published.length);
  });

  it('covers every project except the two whose repositories have no images', () => {
    const without = content.projects.filter((project) => !project.figures.length).map((project) => project.repoName);
    expect(without.sort()).toEqual(['ai-ml-scientist-researcher-agents-md', 'quantum-gravity-bench']);
  });

  it('records where each figure came from, at the same commit as the README snapshot', () => {
    for (const project of content.projects) {
      for (const figure of project.figures) {
        const { sha } = snapshots[project.repoName];
        expect(figure.source).toBe(`https://github.com/${OWNER}/${project.repoName}/blob/${sha}/${figure.path}`);
        expect(figure.width).toBeGreaterThan(0);
        expect(figure.height).toBeGreaterThan(0);
        expect(figure.file).toMatch(/^\d{2}-\d-[a-z0-9-]+\.webp$/);
        // The name starts with the platform's number, so figures sort in page order.
        expect(figure.file.startsWith(String(project.index).padStart(2, '0'))).toBe(true);
        // Alt text is the README's own, or absent (the page then uses a neutral label).
        expect(figure.alt === null || (typeof figure.alt === 'string' && figure.alt.length > 0)).toBe(true);
      }
    }
  });

  it('takes captions from the README, word for word', () => {
    for (const project of content.projects) {
      const readme = readText(`content/snapshots/${project.repoName}.md`);
      for (const figure of project.figures) expect(figure.alt).toBe(readmeAlt(readme, figure.path));
    }
  });

  it('keeps the manifest free of figures that are no longer listed', () => {
    const inManifest = Object.values(figures).flat().map((figure) => figure.file).sort();
    expect(inManifest).toEqual(published);
  });
});
