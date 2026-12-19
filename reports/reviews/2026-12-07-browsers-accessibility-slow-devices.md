# Review: three browser engines, accessibility, a screen reader and slower hardware

Date: 2026-12-07. Scope: the repository at the commit that adds this file; the check of the published site was added after that commit was deployed. This review takes up the three limits the [first review](2026-12-06-self-review.md) left open: speed away from one fast graphics card, browsers other than Chromium, and a real screen reader.

Machine: one Windows 11 laptop with two graphics processors, a dedicated NVIDIA GeForce RTX 5070 Laptop GPU and an integrated AMD Radeon 780M.

Every measurement is in [results/README.md](../../results/README.md), which `npm run report:checks` writes from the raw files in `results/`. This file gives no measurement of its own; it says what was done, what was found and what the measurements can and cannot support.

## What was checked, and how

| Question | Command | Raw results | Outcome |
|---|---|---|---|
| Does the site work in other browser engines? | `npm run check:browsers` and the same with `-- --headed` ([Playwright](https://playwright.dev/docs/browsers): Chromium, Firefox, and WebKit, the engine of Safari) | `browser-check.json`, `browser-check-headed.json`, `screenshots/` | In all three, with and without a window: no console error, no failed request, every platform arrives with a drawn backdrop, every keyboard check of the hologram viewer passes, no feature the site uses is missing, and a phone-sized page does not scroll sideways |
| Does it break accessibility rules a program can test? | The same command runs [axe-core](https://github.com/dequelabs/axe-core) (WCAG 2.0, 2.1 and 2.2 at levels A and AA, and its best-practice rules) in three states of the page | `browser-check.json` | No violation in any state |
| Can the text be read against the moving scene? | The same command photographs each kind of text with and without its letters and computes the [WCAG contrast ratio](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) per letter pixel | `browser-check.json` | Every measured text passes, also for its worst 5 % of pixels. **Corrected on 2026-12-19:** this was wrong for the text over the open scene (hero and footer). The scene was not behind that text when it was photographed, and several of those lines were in fact under the minimum; see the [review of 19 December](2026-12-19-hero-legibility.md) |
| What does a screen reader say? | `npm run check:screen-reader` runs [NVDA](https://www.nvaccess.org/) with its silent synthesiser and logs its speech while the script tabs through the page, uses the pause button and opens, steps and closes the hologram viewer | `nvda-transcript.txt`; the full reading order is in `aria-snapshot.yml` | Every control is announced with a name that makes sense on its own; details below |
| How fast is it on weaker hardware? | `npm run measure:slow-devices`: the integrated graphics processor (Chromium's [`force_low_power_gpu`](https://chromium.googlesource.com/chromium/src/+/main/gpu/config/gpu_workaround_list.txt) setting, passed as a command-line switch; each run records the graphics name the browser reports, which confirms the switch took effect), software rendering, and a phone-sized page with the processor slowed down ([`Emulation.setCPUThrottlingRate`](https://chromedevtools.github.io/devtools-protocol/tot/Emulation/)) | `slow-devices.json`, and `slow-devices-before.json` from the same script before the speed fixes | Integrated graphics holds the display's frame rate on every tier; the slowed-down phone page became faster after the fixes; software rendering is slow on the high tier and the page steps itself down |
| Do the tests and the build pass? | `npm test`, `npm run build` | | All tests pass; the build succeeds |
| Does the published site work with these changes? | `npm run check:browsers -- https://burnycoder.github.io/hypercurious-lab-website/ --headed`, run after the changes were deployed | `browser-check-deployed-headed.json` | The same outcome as on the dev server in all three engines. Two one-off checks that are not recorded in `results/`: every asset address the published page names is served, and `?stats` shows its readout there |

## Problems found, and what was done

Found by the accessibility rules and the contrast measurement:

1. **Ring-map dots were too close together to hit reliably.** Twenty dots on one ring stood closer than the 24 px that [WCAG 2.2, 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) asks for. The dots now sit on two lanes, odd platforms outside and even ones inside. On narrow screens the map is smaller and only shows the position; its dots stay reachable from the keyboard.
2. **Two small texts were too faint**: the label inside the ring map, and the footer note where the galaxy passes behind it. The label uses the lighter ink; the note sits on a dark pill.

Found by profiling a phone-sized page with a slowed-down processor:

3. **The step-down to a lower quality tier counted frames, not time**, so the slower the device, the longer it waited. The monitor now judges the median frame of fixed time windows and steps down after two slow windows in a row.
4. **About a hundred looping CSS animations ran all the time**, wherever their element was. They now run only on the hero and on platforms near the viewport.
5. **Moving a platform restyled everything inside it**, because the custom properties that carry the motion were inherited. They are now registered with [`@property`](https://developer.mozilla.org/en-US/docs/Web/CSS/@property) as not inherited.
6. **Glowing see-through shells were drawn twice per frame.** three.js draws a transparent double-sided material in two passes and marks it for a shader lookup each time. For materials that only add light and do not write depth, the order of the two sides makes no difference, so they now use [`forceSinglePass`](https://threejs.org/docs/#api/en/materials/Material.forceSinglePass). A test fails if such a material is added without it.

Found by reading what NVDA said:

7. **Ring-map links were read twice**, once as the name and once as a tooltip with different wording. Both now carry the same text.
8. **“GitHub”, “Live site” and “Project hologram” sounded the same on all twenty platforms.** Each now ends with the project's title in visually hidden text ([WCAG technique C7](https://www.w3.org/WAI/WCAG22/Techniques/css/C7)).
9. **The decorative arrow on the buttons was read aloud.** It now has an empty text alternative.
10. **The hologram viewer announced a second page banner** (a `<header>` inside the dialog) **and read the caption twice** (caption and image description are the same sentence). The bar is a plain `div`; the visible caption is hidden from screen readers; a live region says “Figure 2 of 2: …” when the figure changes.
11. **The pause button changed its label and its pressed state at once**, which the [ARIA button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) advises against, and after the pressed state was removed NVDA said nothing on a press. The label still changes; a live region now says “Motion paused” or “Motion resumed”, and only after the button was used.

Found by the browser check itself:

12. **The page had no icon**, so every browser asked for one and got a 404. Added (`public/favicon.svg`).
13. **The check reported a platform that had not arrived in WebKit.** That was the check, not the site: it looked once instead of waiting. It now polls for up to five seconds.
14. **Two cited URL fragments did not exist** (one on MDN, one in the Chrome DevTools Protocol reference). Corrected after opening both pages.

## What the screen-reader transcript shows, and its oddities

- Opening the viewer, NVDA says “clickable” before “Close hologram”. The dialog listens for clicks on its backdrop, and NVDA reports any element with a click listener this way. Harmless; left as is.
- Text shown in capitals by CSS (`text-transform`) reaches NVDA in capitals (“PAUSE MOTION”, “SCROLL TO FLY”). Screen readers may spell out capitals they take for an abbreviation; NVDA's log shows these as words.
- One press of Tab (the GitHub link of the first platform) has no utterance before the next key, 0.35 s later. The same kind of link on the second platform is announced, so this is most likely the script moving on too soon, but the transcript cannot settle it.
- “English (not supported)” comes from the silent synthesiser, which has no voices. It is not something a visitor hears.
- NVDA's reading of the whole page stops after about ten lines, because a silent synthesiser never reports that a line was spoken. The complete reading order is in `results/aria-snapshot.yml`.

## What axe leaves to a person

axe lists two kinds of finding as “cannot decide” (the counts are in the results):

- *Colour contrast* of text over gradients and the scene. The pixel measurement above covers every kind of text on the page, one instance of each.
- *Visible label is part of the name* for the three round buttons of the viewer. Their visible content is a symbol (×, ‹, ›), not words, and their names say what they do (“Close hologram”, “Previous figure”, “Next figure”). Judged to be correct.

## Limits of this review

- **No real phone.** The phone numbers come from a laptop: a phone-sized page, a processor slowed down by the browser, and a laptop's integrated graphics processor, which is faster than most phones'. They show that the page's own work on the main thread fits a slow processor; they do not show how a phone's graphics processor copes. `?stats` on the site prints the tier and the frame times on the device itself.
- **WebKit is not Safari.** Playwright's WebKit for Windows draws without graphics acceleration and reports a made-up graphics name, so its frame times say nothing about Safari on Apple hardware. What the run does show is that the page's HTML, CSS and JavaScript work in that engine.
- **Headless frame times are not a visitor's.** A browser without a window may draw with software or at a throttled rate; the headed rows are the ones that used the graphics hardware. Firefox reports a generic graphics name on purpose, so the results cannot say which processor it used.
- **One screen reader, nobody listening.** NVDA with Chromium on Windows, as text. Its own reading keys (arrows, jumps between headings and landmarks) were not used, because keys sent by browser automation do not pass through NVDA. VoiceOver, TalkBack and JAWS were not tried.
- **One machine, one run per configuration.** Frame times are given as the median and the 95th percentile of one run each; there is no spread across runs or machines. The before-and-after comparison is two runs on the same day on the same machine, which also ran other programs.
- **The slowed-down hero is still the slowest part** of the phone-sized page (see the phone table in the results). It was not optimised further.
