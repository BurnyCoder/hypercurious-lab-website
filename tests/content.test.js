// tests/content.test.js — the owner's text survives parsing, and only listed typo fixes change it.
//
// Global context: content/source.md is the owner's text exactly as supplied.
// These tests are the guarantee behind the claim "the site shows that text with
// typos fixed and nothing else changed":
//   1. the parser loses no characters (only indentation / line folding);
//   2. every correction applies exactly once;
//   3. undoing the corrections gives back the uncorrected text, so there is no
//      unlisted difference;
//   4. links are the owner's, except the two repos that were renamed.
import { describe, it, expect } from 'vitest';
import { readSource, parseSource, applyCorrections, loadContent } from '../build/load-content.js';
import { corrections } from '../content/corrections.js';
import { projectMeta, OWNER } from '../content/projects.js';

/** Collapse every run of whitespace to one space and trim the ends. */
const squash = (text) => text.replace(/\s+/g, ' ').trim();

const source = readSource();
const raw = parseSource(source); // uncorrected parse
const fixed = applyCorrections(raw); // with typo fixes

describe('parsing content/source.md', () => {
  it('finds the hero lines and 20 projects', () => {
    // The lead is the owner's sentence with the trailing URL split off; it has no listed fix.
    expect(raw.hero.lead).toBe('Founded by AI researcher Libor Burian, also known as Burny');
    expect(raw.hero.url).toBe('https://burnyverse.com/');
    expect(raw.hero.tagline).toBe('Studying the science of AI');
    expect(raw.projects).toHaveLength(20);
    // Every project has a title, a GitHub link and at least one paragraph.
    for (const p of raw.projects) {
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.url).toMatch(new RegExp(`^https://github\\.com/${OWNER}/[a-z0-9-]+$`));
      expect(p.paragraphs.length).toBeGreaterThan(0);
    }
  });

  it('loses no characters: the parse reassembles into the source', () => {
    // Rebuild the document from the parsed pieces in markdown form...
    const rebuilt = [
      `${raw.hero.lead} ${raw.hero.url}`,
      raw.hero.tagline,
      ...raw.projects.map((p) => `- [${p.title}](${p.url}): ${p.paragraphs.join(' ')}`),
    ].join(' ');
    // ...and compare with the source, ignoring only whitespace layout and the
    // optional space between "):" and the text.
    const normalise = (t) => squash(t).replace(/\):\s*/g, '): ');
    expect(normalise(rebuilt)).toBe(normalise(source));
  });
});

describe('typo corrections', () => {
  it('each correction is well-formed', () => {
    for (const fix of corrections) {
      expect(['hero', 'title', 'text']).toContain(fix.where);
      expect(fix.from).not.toBe(fix.to);
      expect(fix.why.length).toBeGreaterThan(0);
      if (fix.where !== 'hero') expect(fix.project).toBeGreaterThanOrEqual(1);
    }
  });

  it('each correction matches exactly once (applyCorrections throws otherwise)', () => {
    expect(() => applyCorrections(raw)).not.toThrow();
  });

  it('rejects a correction that matches nothing or matches twice', () => {
    expect(() => applyCorrections(raw, [{ where: 'text', project: 1, from: 'no such words here', to: 'x', why: 't' }])).toThrow(/exactly once/);
    // "the" certainly occurs more than once in project 1.
    expect(() => applyCorrections(raw, [{ where: 'text', project: 1, from: 'the', to: 'THE', why: 't' }])).toThrow(/exactly once/);
  });

  it('nothing else changed: undoing the corrections restores the uncorrected text', () => {
    // Swap from/to and apply in reverse order to the corrected content.
    const inverse = [...corrections].reverse().map((fix) => ({ ...fix, from: fix.to, to: fix.from }));
    expect(applyCorrections(fixed, inverse)).toEqual(raw);
  });

  it('applies the fixes the owner approved', () => {
    expect(fixed.projects[7].paragraphs.join(' ')).toContain('publishes to GitHub and HuggingFace.');
    expect(fixed.projects[3].paragraphs.join(' ')).toContain('PEFT, TRL using');
    expect(fixed.projects[15].title).toBe("Occam's razor reinforcement learning LLM as a judge");
    // No known typo survives anywhere in the corrected content.
    const all = JSON.stringify(fixed);
    for (const typo of ['HugginFace', 'GoodFire', 'TLR']) expect(all).not.toContain(typo);
  });
});

describe('loadContent()', () => {
  const content = loadContent();

  it('merges metadata for all 20 projects with unique ids and backdrops', () => {
    expect(content.projects).toHaveLength(20);
    expect(new Set(content.projects.map((p) => p.id)).size).toBe(20);
    expect(new Set(content.projects.map((p) => p.sketch)).size).toBe(20);
    expect(content.projects[0].id).toBe('platform-01');
    expect(content.projects[19].id).toBe('platform-20');
    // Hues are valid degrees.
    for (const p of content.projects) {
      expect(p.hue).toBeGreaterThanOrEqual(0);
      expect(p.hue).toBeLessThan(360);
    }
  });

  it("keeps the owner's links, except the two renamed repos which use their current names", () => {
    const renamed = new Map([
      ['jarvis-waifu-supervisor', 'deep-work-jarvis-waifu-supervisor'],
      ['agents-md', 'ai-ml-scientist-researcher-agents-md'],
    ]);
    content.projects.forEach((p, i) => {
      const ownerUrl = raw.projects[i].url;
      if (renamed.has(p.slug)) {
        expect(p.repoUrl).toBe(`https://github.com/${OWNER}/${renamed.get(p.slug)}`);
      } else {
        expect(p.repoUrl).toBe(ownerUrl);
      }
    });
    // Exactly those two rows declare a rename.
    expect(projectMeta.filter((m) => m.repo).map((m) => m.slug).sort()).toEqual([...renamed.keys()].sort());
  });

  it('builds live-site links only for repos with GitHub Pages', () => {
    for (const p of content.projects) {
      if (p.pagesUrl) expect(p.pagesUrl).toBe(`https://burnycoder.github.io/${p.repoName}/`);
    }
    expect(content.projects.filter((p) => p.pagesUrl)).toHaveLength(17);
  });
});
