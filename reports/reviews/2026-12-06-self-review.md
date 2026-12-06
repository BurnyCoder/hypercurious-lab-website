# Review of the site against its own claims

Date: 2026-12-06, with the check of the deployed site added on 2026-12-07. Scope: the whole repository at the commit that adds this file. Method: every claim the README makes was re-checked from scratch, with the commands or measurements named below. One machine was used: Windows 11, Chrome (headless), NVIDIA GeForce RTX 5070 Laptop GPU.

## Checks and results

| Claim | How it was checked | Result |
|---|---|---|
| The page shows the owner's text with only the listed fixes | `npm test` (`tests/content.test.js`, `tests/render-html.test.js`) | Pass |
| README quotes are exact and pinned | `npm test` (`tests/readme.test.js`) | Pass |
| Figures are the repository's own, pinned, with the README's captions | `npm test` (`tests/readme.test.js`) | Pass |
| All tests | `npm test` | 231 of 231 pass |
| Every outbound link on the page resolves | HTTP request to each of the 56 distinct link targets in `dist/index.html` | All answered 200 |
| Every URL cited in code comments, the README and the docs resolves | HTTP request to each of the 95 URLs, plus a check that the cited fragment exists | All answered 200; two fragments were wrong and were corrected (below) |
| Hologram viewer works from the keyboard | Chromium: Enter on the button, Tab six times, Right arrow, Escape | Focus moves into the dialog, stays inside, the arrow steps the figure, Escape closes it and focus returns to the button |
| Paused and reduced-motion mode | Pause, then scroll to a platform not yet seen; read its canvas twice, 3 s apart | The backdrop is drawn once and does not change; the platform still flies in |
| Medium and low tiers | `?quality=medium`, `?quality=low` | Both render; fleet and bloom follow `TIERS`; no console errors |
| The page works without WebGL | The page loaded with `getContext('webgl*')` returning `null` | CSS starfield shown; platforms, backdrops and navigation work; the only console message is three.js reporting that no context could be created |
| No sideways scrolling on a phone | 390 px and 375 px wide viewports: page width against screen width | Equal at the hero, at three platforms and at the end of the page |
| Text contrast | Text colours against the brightest background pixel found beside the text in a screenshot of platform 3 | Body and titles 13.9:1, README paragraphs 9.1:1, small labels 5.1:1 (WCAG AA asks for 4.5:1) |
| Structure for assistive technology | Read from the DOM | `lang` set; one `h1`, twenty `h2`; skip link; one `main`; no link or button without a name; no image without `alt`; decorative canvases hidden |
| Frame times, high tier, 1440 x 900 | `npm run capture:screenshots` (intervals between animation frames over 4 s) | Median 16.7 ms, 95th percentile at most 17.1 ms, longest 23.3 ms, at rest and while scrolling; the tier was not lowered |
| No console errors | Same run | None |
| The deployed site works (checked 2026-12-07, after the last deploy) | The same headless run against the GitHub Pages address, and a request for every asset the page refers to | Twenty platforms; all 39 asset addresses served, the link-preview picture included; the hologram viewer shows its figure; no console errors; frame times as above |

## Problems found in this pass, and what was done

1. On phones the page was wider than the screen, because platform hull parts stuck out past the edge. Fixed (the container now clips sideways overflow; fins are hidden on narrow screens).
2. A tall figure was clipped in the hologram viewer. Fixed (the image height is limited in viewport units).
3. Two cited URL fragments did not exist (a Wikipedia section and an MDN section). Both now point at sections that exist and say what the comment claims.
4. The page had no picture for link previews. Added (`public/og.jpg`, made by the screenshot script).

## For the owner: where the site's text and the projects' READMEs differ

The owner's text is shown as written. These points were noticed while reading the READMEs and are listed so the owner can decide whether to reword anything.

- Projects 1 and 18 say that LLMs are proving or solving the Riemann hypothesis.
- Training facts into LLMs: the text pairs “BF16” with a six-example validation set; the README gives the BF16 run 24 validation rows.
- Auto fact checker of websites/apps: the text says “calibrated confidence”; the README reports stated confidence 78.5 % against accuracy 71.7 %.
- Occam's razor RL: the text lists an independent Gemma 4 evaluator; the README says that evaluation is planned and has not run.
- Explanatory power RL: the text reads as if training was done; the README says the result is not yet empirically determined.
- Fact checker evaluator: the README advises treating the loop's “accurate” label as a claim to verify.
- Jarvis Waifu Supervisor: the README does not name `opencv-python` and is titled “Deep Work: Windows Productivity Enforcement”.

## Limits of this review

- Speed was measured on one fast desktop graphics card. Nothing was measured on a real phone or on integrated graphics; the quality tiers and the automatic step-down are the safeguard, not a measurement.
- Only Chromium was used. Firefox and Safari were not tested.
- No real screen reader was used; the structure was only read from the DOM.
- That `content/source.md` equals the text the owner sent rests on the transcription made when the file was created; the tests compare the page against that file, not against the original message.
- The backdrops are illustrations. They were checked for not showing data or numbers, not for scientific accuracy beyond their short descriptions in the code.
