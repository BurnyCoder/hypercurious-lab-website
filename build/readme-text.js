// build/readme-text.js — turns quotes from a project's README into top-up text.
//
// Global context: short project descriptions are topped up with sentences from
// the project's own README. Nothing in a top-up is typed by hand: each
// paragraph is a list of exact quotes (content/projects.js, field `more`),
// and the text shown on the site is derived from the quotes here, by removing
// markdown markup and joining them. tests/content.test.js checks that every
// quote occurs in the README snapshot saved by scripts/fetch-snapshots.mjs.
//
// Local explanation: three small pure functions. Whitespace is compared
// loosely (any run of spaces or line breaks counts as one space) because
// READMEs are hard-wrapped; every other character must match exactly.

/** Collapse every run of whitespace (spaces, tabs, line breaks) to one space and trim the ends. */
export const normaliseSpace = (text) => text.replace(/\s+/g, ' ').trim();

/**
 * Does `quote` occur in `readme`, character for character, ignoring only how
 * the whitespace between words is laid out?
 * @param {string} readme - the saved README
 * @param {string} quote - the quoted passage
 */
export function containsQuote(readme, quote) {
  const wanted = normaliseSpace(quote);
  return wanted.length > 0 && normaliseSpace(readme).includes(wanted);
}

/**
 * Remove markdown markup from a quote, keeping its words and punctuation.
 * Syntax reference: https://spec.commonmark.org/0.31.2/ (links 6.3, images 6.4,
 * emphasis 6.2, code spans 6.1, raw HTML 6.6, backslash escapes 2.4).
 * @param {string} text - markdown
 * @returns {string} plain text on one line
 */
export function stripMarkdown(text) {
  return normaliseSpace(
    text
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // images: dropped entirely
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links: keep the label
      .replace(/<\/?[a-zA-Z][^<>]*>/g, '') // HTML tags such as <br> or <sub>
      .replace(/`([^`]*)`/g, '$1') // code spans: keep the code
      .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, '$2') // **bold** and __bold__
      .replace(/(?<![\w*])\*(?=\S)(.+?)(?<=\S)\*(?![\w*])/g, '$1') // *italic*
      .replace(/(?<![\w_])_(?=\S)(.+?)(?<=\S)_(?![\w_])/g, '$1') // _italic_ (not snake_case names)
      .replace(/\\([\\`*_{}[\]()#+\-.!<>~|])/g, '$1'), // backslash escapes: keep the character
  );
}

/**
 * The plain text of one top-up paragraph: its quotes, stripped and joined.
 * @param {string[]} quotes - exact passages from the README, in reading order
 */
export function topUpText(quotes) {
  return quotes.map(stripMarkdown).join(' ');
}

/** Markup that should never survive in a top-up: a sign that a quote was cut badly. */
const LEFTOVER = /\]\(|`|\*\*|^\s*(#{1,6} |[-*+] |> |\d+\. )|\||<\/?[a-zA-Z]/;

/**
 * Problems with a derived top-up paragraph, as human-readable strings (empty when fine).
 * @param {string} text - output of topUpText
 */
export function topUpProblems(text) {
  const problems = [];
  if (LEFTOVER.test(text)) problems.push('contains leftover markdown');
  if (!/[.!?)”"]$/.test(text)) problems.push('does not end with sentence punctuation');
  if (!/^["“(]?[A-Z0-9]/.test(text)) problems.push('does not start with a capital letter or digit');
  return problems;
}

/**
 * The alt text a README gives an image, found by the image's path, or null.
 * Handles both markdown images `![alt](path)` and HTML `<img src="path" alt="alt">`.
 * @param {string} readme - the saved README
 * @param {string} path - the image's path inside the repository
 */
export function readmeAlt(readme, path) {
  // Escape the path for use inside a regular expression.
  // Source: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions#escaping
  const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Markdown image: the URL may carry a "./" prefix, a full raw URL before the path, or a title after it.
  const markdown = readme.match(new RegExp(`!\\[([^\\]]*)\\]\\([^)\\s]*${escaped}[^)]*\\)`));
  if (markdown && markdown[1].trim()) return stripMarkdown(markdown[1]);
  // HTML image: find the tag by its src, then read its alt attribute.
  const tag = readme.match(new RegExp(`<img\\b[^>]*\\bsrc=["'][^"']*${escaped}["'][^>]*>`, 'i'));
  const alt = tag?.[0].match(/\balt=(?:"([^"]*)"|'([^']*)')/i);
  const text = alt ? (alt[1] ?? alt[2]).trim() : '';
  return text || null;
}
