# Content pipeline

Where every word and picture on the site comes from, and how to change it. After any change run `npm test`: the tests are what enforce the rules below.

## The rules

1. `content/source.md` is the owner's text exactly as supplied. It is never edited to fix a typo.
2. The site shows that text with typos fixed and nothing else changed. Each fix is one entry in `content/corrections.js`.
3. Shorter descriptions are followed by “From the README” paragraphs. These are exact quotes of the project's README, never paraphrases, and they report results the way the README does, negative results included.
4. Hologram figures are files from the project's repository, shown unmodified, with the README's own alt text as caption.
5. Anything written for the site itself (labels, one-liners, the note about the artwork) lives in `content/microcopy.js` and makes no claims about results. The note says what the scene depicts, in words taken from the owner's explanation of it, and says which parts of the page are real.

## Files

| File | Holds |
|---|---|
| `content/source.md` | The owner's text |
| `content/corrections.js` | Typo fixes: `where`, `project`, `from`, `to`, `why` |
| `content/projects.js` | Per project: slug, current repository name, live-site flag, backdrop id, figure paths |
| `content/topups.js` | README quotes, per repository: a list of paragraphs, each a list of quotes |
| `content/snapshots/` | Each README as saved, plus `manifest.json` with commit, path and fingerprint |
| `content/figures.json` | Written by the figure script: file, size, caption and source of each figure |
| `content/microcopy.js` | Labels, playful strings, and the note about the artwork (`art`: the hero's line, the button's label, the note's title, introduction and legend) |

## Common changes

**Fix a typo.** Add an entry to `content/corrections.js`. `from` must occur exactly once in the field it names.

**Change a description.** Edit `content/source.md` (it is the owner's text, so only the owner's wording goes there). Remove corrections whose `from` no longer occurs.

**Add or reorder a project.** Add it to `content/source.md` and add its row to `content/projects.js` in the same position. Write a backdrop in `src/sketches/` and register it in `src/sketches/index.js`. Several tests assume twenty projects and need the new count.

**Refresh the README material.**

```bash
npm run fetch:snapshots     # saves each README at its current commit
npm test                    # shows which quotes no longer occur in the new READMEs
# edit content/topups.js until the tests pass
npm run fetch:figures       # downloads the figures at the same commits
```

**Change a project's figures.** Edit the `figures` paths in `content/projects.js`, then run `npm run fetch:figures`.

**Change what the page says about the artwork.** Edit the `art` block of `content/microcopy.js`. A legend entry is a `term` and a `text`; add or remove entries freely, the page and the tests follow the list. One entry is tied to the scene: “The flying robots” says what the robots can be seen doing (carrying magnet segments and welding them into the ring's last open stretch), and a test in `tests/render-html.test.js` holds it to that. If the scene changes, change the sentence and that test together.

**Re-take the README screenshots.** With `npm run dev` running: `npm run capture:screenshots`.

## What the tests guarantee

- Parsing the source loses no characters, and undoing the corrections gives back the source.
- The rendered page and the built page contain exactly the corrected text, in order.
- Every correction applies exactly once.
- Every README quote occurs in its saved snapshot (only the layout of whitespace may differ), and the snapshot has not been edited since it was saved.
- The text shown is the quotes with markdown markup removed, and nothing else.
- Every figure file is listed, exists, and records the commit it came from; captions equal the README's alt text.
- Project links point at the owner's repositories under their current names.
