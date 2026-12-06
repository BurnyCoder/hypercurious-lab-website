// scripts/fetch-snapshots.mjs — saves each project's README at a pinned commit.
//
// Global context: short project descriptions on the site are topped up with
// sentences taken from the project's own README (content/projects.js, field
// `more`). To make every such sentence checkable, the README it came from is
// saved here together with the commit it was read at. tests/content.test.js
// then checks that each quoted sentence really occurs in the saved README.
//
// Local explanation: for every project this script asks the GitHub REST API,
// through the `gh` command line tool (already signed in on this machine), for
//   1. the repository's default branch and the commit at its tip,
//   2. the README's path at that commit,
//   3. the README's raw text at that commit,
// and writes content/snapshots/<repo>.md plus content/snapshots/manifest.json.
// API reference: https://docs.github.com/en/rest/repos/contents#get-a-repository-readme
//
// Usage: npm run fetch:snapshots            (refresh all)
//        npm run fetch:snapshots -- <repo>  (refresh one repository)
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { OWNER, projectMeta } from '../content/projects.js';

const SNAPSHOT_DIR = new URL('../content/snapshots/', import.meta.url);
const MANIFEST_URL = new URL('manifest.json', SNAPSHOT_DIR);

/** Call the GitHub API through `gh api` and return the response body as text. */
function gh(path, { raw = false } = {}) {
  const args = ['api', path];
  // The "raw" media type returns the file itself instead of JSON with base64 inside.
  // Source: https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api#media-types
  if (raw) args.push('-H', 'Accept: application/vnd.github.raw+json');
  return execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

/** Fetch one repository's README at the tip of its default branch. */
function snapshot(repo) {
  const { default_branch: branch } = JSON.parse(gh(`repos/${OWNER}/${repo}`));
  const { sha } = JSON.parse(gh(`repos/${OWNER}/${repo}/commits/${branch}`));
  const { path } = JSON.parse(gh(`repos/${OWNER}/${repo}/readme?ref=${sha}`));
  // Unix line endings, so the saved text is identical on every platform.
  const text = gh(`repos/${OWNER}/${repo}/readme?ref=${sha}`, { raw: true }).replace(/\r\n/g, '\n');
  writeFileSync(new URL(`${repo}.md`, SNAPSHOT_DIR), text);
  return {
    path, // README's path inside the repository
    sha, // commit the README was read at
    // Fingerprint of the saved text, so an edited snapshot is detected by the tests.
    sha256: createHash('sha256').update(text).digest('hex'),
    url: `https://github.com/${OWNER}/${repo}/blob/${sha}/${path}`,
  };
}

mkdirSync(SNAPSHOT_DIR, { recursive: true });
const manifest = existsSync(MANIFEST_URL) ? JSON.parse(readFileSync(MANIFEST_URL, 'utf8')) : {};
const only = process.argv.slice(2); // repository names given on the command line, if any
for (const meta of projectMeta) {
  const repo = meta.repo ?? meta.slug; // renamed repositories are fetched under their current name
  if (only.length && !only.includes(repo)) continue;
  manifest[repo] = snapshot(repo);
  console.log(`${repo} @ ${manifest[repo].sha.slice(0, 10)} (${manifest[repo].path})`);
}
// Sorted keys keep the file stable between runs.
const sorted = Object.fromEntries(Object.keys(manifest).sort().map((key) => [key, manifest[key]]));
writeFileSync(MANIFEST_URL, `${JSON.stringify(sorted, null, 2)}\n`);
