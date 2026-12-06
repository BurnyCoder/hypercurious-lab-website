// tests/config.test.js — guards the GitHub Pages base path.
//
// Global context: GitHub Pages serves a project site from /<repo>/. If BASE
// ever drifts from that shape, every asset URL on the deployed site breaks
// while the local dev server keeps working, so this is checked in CI.
import { describe, it, expect } from 'vitest';
import config, { BASE, REPO } from '../vite.config.js';

describe('vite config', () => {
  it('serves the site from /<repo>/ with leading and trailing slash', () => {
    // Vite requires the base to start and end with "/" for a sub-path deploy.
    expect(BASE).toBe(`/${REPO}/`);
    // The exported config must actually use that base.
    expect(config.base).toBe(BASE);
  });
});
