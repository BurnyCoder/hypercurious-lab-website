# Results of the checks

Written by `npm run report:checks` from the other files in this folder. Do not edit by hand.

## Three browser engines

From `npm run check:browsers`; `-- --headed` opens windows, and a site address as an argument checks a deployed copy of the site instead of the code in this folder.

- `browser-check.json`: headless, 2026-12-07, http://localhost:5173/hypercurious-lab-website/
- `browser-check-headed.json`: headed, 2026-12-07, http://localhost:5173/hypercurious-lab-website/
- `browser-check-deployed-headed.json`: headed, deployed site, 2026-12-07, https://burnycoder.github.io/hypercurious-lab-website/

A headless browser has no window and may draw with software instead of the graphics card; a headed one is a normal window. Frame times are the typical frame in ms with a slow frame in brackets (95 of 100 frames are faster); 16.7 ms is 60 frames per second.

| Engine | Mode | Graphics hardware as reported | Quality tier | Frames: hero | Frames: platform | Frames: scrolling | Platforms arrived with a drawn backdrop | Viewer keyboard checks | Missing features | Console and network | Phone size: sideways scroll; platforms arrived |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| chromium 159.0.8154.6 | headless | Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)) | high → low | 33.3 (50.1) | 33.3 (33.4) | 33.3 (33.4) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headless | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | medium → low | 16.8 (33.4) | 100 (133.7) | 116.1 (216.7) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headless | Apple GPU | low | 47 (55) | 78 (96) | 86 (97) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| chromium 159.0.8154.6 | headed | NVIDIA, NVIDIA GeForce RTX 5070 Laptop GPU | high | 16.7 (17.1) | 16.7 (16.9) | 16.7 (16.9) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headed | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | medium | 16.7 (19.2) | 16.7 (18.9) | 16.7 (18.9) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headed | Apple GPU | low | 47 (55) | 88 (96) | 91 (103) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| chromium 159.0.8154.6 | headed, deployed site | NVIDIA, NVIDIA GeForce RTX 5070 Laptop GPU | high | 16.7 (16.9) | 16.7 (16.9) | 16.7 (16.9) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headed, deployed site | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | medium | 16.7 (18.2) | 17.5 (18.3) | 16.8 (18.3) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headed, deployed site | Apple GPU | low | 54 (61) | 86 (100) | 91 (109) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |

No console errors, failed requests or platforms that failed to arrive in any engine or run.

## Accessibility rules (axe-core, Chromium)

| State of the page | Rules passed | Violations | Left for a person to judge |
| --- | --- | --- | --- |
| Top of the page | 35 | none | color-contrast (30) |
| All platforms shown | 35 | none | color-contrast (218) |
| Hologram viewer open | 20 | none | color-contrast (7), label-content-name-mismatch (3) |

## Text contrast, measured from pixels

axe cannot judge text over gradients and a moving scene, so each text is photographed with and without its letters. "Typical" is the contrast of the median letter pixel, "near-worst" that of the 5 % with the least contrast. WCAG AA asks for 4.5:1, or 3:1 for large text.

| Text (CSS selector) | Size | Required | Typical | Near-worst | Passes |
| --- | --- | --- | --- | --- | --- |
| `.hero__eyebrow` | 14.4 px | 4.5:1 | 15.22:1 | 15.22:1 | yes |
| `.hero__tagline` | 32 px | 3:1 | 17.5:1 | 16.94:1 | yes |
| `.hero__lead` | 20 px | 4.5:1 | 11.4:1 | 11.4:1 | yes |
| `.hero__lead a` | 20 px | 4.5:1 | 15.22:1 | 15.22:1 | yes |
| `.hero__cue` | 11.52 px | 4.5:1 | 6.36:1 | 6.36:1 | yes |
| `.hud__pause span` | 10.88 px | 4.5:1 | 15.22:1 | 15.22:1 | yes |
| `.platform.is-focus .platform__label` | 11.52 px | 4.5:1 | 5.4:1 | 5.3:1 | yes |
| `.platform.is-focus .platform__label > :first-child` | 11.52 px | 4.5:1 | 13.41:1 | 13.41:1 | yes |
| `.platform.is-focus .platform__title a` | 28 px | 3:1 | 12.65:1 | 12.55:1 | yes |
| `.platform.is-focus .platform__text p` | 18 px | 4.5:1 | 16.57:1 | 16.29:1 | yes |
| `.platform.is-focus .platform__more-label a` | 11.2 px | 4.5:1 | 12.81:1 | 12.78:1 | yes |
| `.platform.is-focus [data-readme-text] p` | 18 px | 4.5:1 | 10.93:1 | 10.27:1 | yes |
| `.platform.is-focus .btn` | 12.48 px | 4.5:1 | 13.06:1 | 13.05:1 | yes |
| `.platform.is-focus .btn--holo` | 12.48 px | 4.5:1 | 13.15:1 | 13.14:1 | yes |
| `.ringmap__count` | 8 px | 4.5:1 | 11.42:1 | 7.33:1 | yes |
| `.ringmap__count b` | 20 px | 3:1 | 15.31:1 | 15.22:1 | yes |
| `.footer__name` | 32 px | 3:1 | 17.5:1 | 17.5:1 | yes |
| `.footer__links a` | 14.4 px | 4.5:1 | 15.22:1 | 10.96:1 | yes |
| `.footer__note` | 13.6 px | 4.5:1 | 11.45:1 | 8.42:1 | yes |
| `#holo-title` | 16.8 px | 4.5:1 | 12.31:1 | 12.2:1 | yes |
| `.holo__text` | 14.4 px | 4.5:1 | 11.02:1 | 10.9:1 | yes |
| `.holo__source` | 12 px | 4.5:1 | 13.59:1 | 13.51:1 | yes |
| `.holo__count` | 12.8 px | 4.5:1 | 11.1:1 | 11.05:1 | yes |
| `.holo__close` | 20 px | 4.5:1 | 13.42:1 | 13.42:1 | yes |
| `.holo__step` | 20 px | 4.5:1 | 13.74:1 | 13.74:1 | yes |

## Slower hardware

From `npm run measure:slow-devices` (2026-12-07, `slow-devices.json`); the "before" columns are the same script run on 2026-12-07 before the two speed fixes (`slow-devices-before.json`). Frame times as above: typical (slow) in ms, for hero / platform / scrolling.

### Integrated graphics (desktop window 1440 × 900)

Hardware: AMD, AMD Radeon 780M Graphics.

| Quality | Processor slowdown | Pixel ratio | Tier at start → end | Before | Frames |
| --- | --- | --- | --- | --- | --- |
| high | 1× | 1 | high → high | 16.7 (16.9) / 16.7 (16.8) / 16.7 (16.8) | 16.7 (16.9) / 16.7 (16.8) / 16.7 (16.8) |
| medium | 1× | 1 | medium → medium | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.9) | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.9) |
| low | 1× | 1 | low → low | 16.7 (17) / 16.7 (16.9) / 16.7 (17) | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.8) |
| automatic | 1× | 1 | high → high | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.9) | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.8) |
| high | 1× | 2 | high → high | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.8) | 16.7 (16.8) / 16.7 (16.9) / 16.7 (16.8) |
| medium | 1× | 2 | medium → medium | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.9) | 16.7 (17) / 16.7 (16.9) / 16.7 (16.9) |
| low | 1× | 2 | low → low | 16.7 (16.9) / 16.7 (16.9) / 16.7 (17) | 16.7 (16.9) / 16.7 (16.8) / 16.7 (16.9) |
| automatic | 1× | 2 | high → high | 16.7 (16.8) / 16.7 (16.8) / 16.7 (16.8) | 16.7 (16.8) / 16.7 (16.8) / 16.7 (16.9) |

### Phone-sized page (Pixel 7 emulation, integrated graphics) with the processor slowed down

Hardware: AMD, AMD Radeon 780M Graphics.

| Quality | Processor slowdown | Pixel ratio | Tier at start → end | Before | Frames |
| --- | --- | --- | --- | --- | --- |
| automatic | 1× | 2.625 | low → low | 16.7 (16.9) / 16.7 (16.8) / 16.7 (16.8) | 16.7 (17) / 16.7 (16.9) / 16.7 (16.9) |
| automatic | 4× | 2.625 | low → low | 33.3 (50) / 33.4 (50.1) / 33.4 (50.1) | 33.3 (33.5) / 16.7 (33.4) / 16.7 (33.4) |
| automatic | 6× | 2.625 | low → low | 83.3 (116.5) / 83.3 (116.6) / 83.3 (100) | 50 (66.8) / 33.5 (66.6) / 33.5 (66.6) |

### No graphics card (software rendering)

Hardware: Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)).

| Quality | Processor slowdown | Pixel ratio | Tier at start → end | Before | Frames |
| --- | --- | --- | --- | --- | --- |
| high | 1× | 1 | high → high | 166.8 (200) / 166.6 (183.4) / 166.7 (216.7) | 166.6 (183.4) / 150.1 (166.7) / 166.6 (183.3) |
| medium | 1× | 1 | medium → medium | 33.4 (50.1) / 33.4 (50) / 33.4 (50.1) | 33.3 (50.1) / 33.3 (50) / 33.3 (50) |
| low | 1× | 1 | low → low | 33.3 (50) / 33.3 (33.4) / 33.3 (50) | 33.3 (50) / 33.3 (33.4) / 33.3 (33.4) |
| automatic | 1× | 1 | high → medium | 33.4 (66.6) / 33.3 (50) / 33.3 (50) | 33.3 (50) / 33.3 (50) / 33.4 (50) |

## Screen reader

From `npm run check:screen-reader`: NVDA 2026.3.2 with Chromium 159.0.8154.6, 2026-12-07, http://localhost:5173/hypercurious-lab-website/. 60 utterances. What NVDA said is in [nvda-transcript.txt](nvda-transcript.txt); the page's full reading order, as the browser gives it to a screen reader, is in [aria-snapshot.yml](aria-snapshot.yml).
