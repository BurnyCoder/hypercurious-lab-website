# Results of the checks

Written by `npm run report:checks` from the other files in this folder. Do not edit by hand.

## Three browser engines

From `npm run check:browsers`; `-- --headed` opens windows, and a site address as an argument checks a deployed copy of the site instead of the code in this folder.

- `browser-check.json`: headless, 2026-12-18, http://localhost:5173/hypercurious-lab-website/
- `browser-check-headed.json`: headed, 2026-12-07, http://localhost:5173/hypercurious-lab-website/
- `browser-check-deployed-headed.json`: headed, deployed site, 2026-12-08, https://burnycoder.github.io/hypercurious-lab-website/

A headless browser has no window and may draw with software instead of the graphics card; a headed one is a normal window. Frame times are the typical frame in ms with a slow frame in brackets (95 of 100 frames are faster); 16.7 ms is 60 frames per second.

| Engine | Mode | Graphics hardware as reported | Quality tier | Frames: hero | Frames: platform | Frames: scrolling | Platforms arrived with a drawn backdrop | Viewer keyboard checks | Missing features | Console and network | Phone size: sideways scroll; platforms arrived |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| chromium 159.0.8154.6 | headless | Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)) | high → low | 50 (233.3) | 49.9 (50.1) | 50 (83.4) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headless | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | medium → low | 31.5 (36.4) | 133.4 (184.8) | 266.8 (466.6) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headless | Apple GPU | low | 63 (72) | 112 (120) | 190 (225) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| chromium 159.0.8154.6 | headed | NVIDIA, NVIDIA GeForce RTX 5070 Laptop GPU | high | 16.7 (17.1) | 16.7 (16.9) | 16.7 (16.9) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headed | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | medium | 16.7 (19.2) | 16.7 (18.9) | 16.7 (18.9) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headed | Apple GPU | low | 47 (55) | 88 (96) | 91 (103) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| chromium 159.0.8154.6 | headed, deployed site | NVIDIA, NVIDIA GeForce RTX 5070 Laptop GPU | high | 16.7 (17.3) | 16.7 (17) | 16.7 (17) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headed, deployed site | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | medium | 18.2 (163.7) | 17 (18.3) | 16.8 (33.4) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headed, deployed site | Apple GPU | low | 72 (85) | 108 (127) | 189 (218) | 20 of 20 | 6 of 6 | none | 0 problems | no; 20 of 20 |

No console errors, failed requests or platforms that failed to arrive in any engine or run.

### Each platform flies as one piece

The same command flings the page (4 px per millisecond for 1.2 s) and reads every platform near the screen on every frame for 4 s. "One piece": the hull (keel, fins, thrusters) and the deck never had a transform of their own, so they can only move with the platform. "Room beside a deck": the least distance between a landed deck and the nearer edge of the screen; a negative number would mean the lean pushed text off the screen.

| Engine | Mode | Screen | Readings | One piece | Greatest lean | Level after the fling | On whole pixels when level | Least room beside a deck |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| chromium 159.0.8154.6 | headless | desktop | 161 | yes | 1.6° | yes | yes | 44.3 px |
| chromium 159.0.8154.6 | headless | phone size, 412 px wide | 359 | yes | 0.56° | yes | yes | 10.1 px |
| firefox 159.0 | headless | desktop | 38 | yes | 1.6° | yes | yes | 44.4 px |
| firefox 159.0 | headless | phone size, 390 px wide | 131 | yes | 0.56° | yes | yes | 9.6 px |
| webkit 27.2 | headless | desktop | 35 | yes | 1.6° | yes | yes | 44.4 px |
| webkit 27.2 | headless | phone size, 393 px wide | 11 | yes | 0.49° | yes | yes | 10.5 px |
| chromium 159.0.8154.6 | headed, deployed site | desktop | 470 | yes | 1.6° | yes | yes | 44.3 px |
| chromium 159.0.8154.6 | headed, deployed site | phone size, 412 px wide | 460 | yes | 0.56° | yes | yes | 10.1 px |
| firefox 159.0 | headed, deployed site | desktop | 420 | yes | 1.6° | yes | yes | 44.3 px |
| firefox 159.0 | headed, deployed site | phone size, 390 px wide | 452 | yes | 0.56° | yes | yes | 9.6 px |
| webkit 27.2 | headed, deployed site | desktop | 55 | yes | 1.6° | yes | yes | 44.4 px |
| webkit 27.2 | headed, deployed site | phone size, 393 px wide | 21 | yes | 0.17° | yes | yes | 14 px |

## Accessibility rules (axe-core, Chromium)

| State of the page | Rules passed | Violations | Left for a person to judge |
| --- | --- | --- | --- |
| Top of the page | 35 | none | color-contrast (18) |
| All platforms shown | 35 | none | color-contrast (218) |
| Hologram viewer open | 20 | none | color-contrast (7), label-content-name-mismatch (3) |

## Text contrast, measured from pixels

axe cannot judge text over gradients and a moving scene, so each text is photographed three times: with its letters black, white and transparent. The first two show where the letters are, whatever is behind them; the third shows what is drawn immediately next to them, which is what a letter is read against ([W3C technique G18](https://www.w3.org/WAI/WCAG22/Techniques/general/G18), test procedure). "Typical" is the contrast against the median of those pixels, "near-worst" against the 5 % of them that give the least. WCAG AA asks for 4.5:1, or 3:1 for large text. "Backdrop" is the relative luminance of those pixels (0 is black, 1 is white): the median, then the brightest.

### Text over the open scene

The hero, the pause button and the footer have the 3D scene itself behind them. Each is measured on a page of its own per screen size, on the highest quality tier (it adds the glow, so the backdrop is at its brightest; the phone size on the lowest tier, which a phone gets), at five moments of the moving scene. "Near-worst" is that of the worst moment, and a text passes only if it passes at every moment. "Over white" is the near-worst contrast with the scene replaced by pure white, the brightest it could ever be.

25 of 43 measured texts pass. Failing: `.hero__tagline` at 1894 × 900, `.hero__lead` at 1894 × 900, `.hero__lead a` at 1894 × 900, `.hero__cue span` at 1894 × 900, `.footer__links a` at 1894 × 900, `.hero__lead` at 1440 × 900, `.hero__lead a` at 1440 × 900, `.hero__cue span` at 1440 × 900, `.footer__links a` at 1440 × 900, `.hero__lead` at 1280 × 720, `.hero__cue span` at 1280 × 720, `.hero__tagline` at 820 × 1180, `.hero__lead` at 820 × 1180, `.hero__lead a` at 820 × 1180, `.hero__cue span` at 820 × 1180, `.hero__eyebrow` at 390 × 844, `.hero__tagline` at 390 × 844, `.hero__cue span` at 390 × 844.

The "before" columns are the same measurement on 2026-12-18, before the text over the hero got a dark halo and a shade behind it (`scene-contrast-before.json`): 25 of 43 measured texts passed then.

| Text (CSS selector) | Screen | Quality tier | Size | Required | Typical | Near-worst | Passes | Backdrop: median, brightest | Over white | Near-worst before | Over white before |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `.hero__eyebrow` | 1894 × 900 | high | 14.4 px | 4.5:1 | 9.48:1 | 8.34:1 | yes | 0.032, 0.321 | 1.32:1 (fails) | 8.34:1 (passes) | 1.32:1 (fails) |
| `.hero__tagline` | 1894 × 900 | high | 32 px | 3:1 | 6.83:1 | 1.16:1 | NO | 0.082, 1 | 1.16:1 (fails) | 1.16:1 (fails) | 1.16:1 (fails) |
| `.hero__lead` | 1894 × 900 | high | 20 px | 4.5:1 | 4.94:1 | 1.52:1 | NO | 0.068, 0.885 | 1.8:1 (fails) | 1.52:1 (fails) | 1.8:1 (fails) |
| `.hero__lead a` | 1894 × 900 | high | 20 px | 4.5:1 | 6.88:1 | 3.46:1 | NO | 0.063, 0.705 | 1.34:1 (fails) | 3.46:1 (fails) | 1.34:1 (fails) |
| `.hero__cue span` | 1894 × 900 | high | 11.52 px | 4.5:1 | 3.78:1 | 1.62:1 | NO | 0.036, 0.459 | 3.22:1 (fails) | 1.62:1 (fails) | 3.22:1 (fails) |
| `.hud__pause span` | 1894 × 900 | high | 10.88 px | 4.5:1 | 10.37:1 | 10.22:1 | yes | 0.006, 0.007 | 3.07:1 (fails) | 10.22:1 (passes) | 3.07:1 (fails) |
| `.footer__name` | 1894 × 900 | high | 32 px | 3:1 | 11.83:1 | 8.71:1 | yes | 0.026, 0.296 | 1.17:1 (fails) | 8.71:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 1894 × 900 | high | 14.4 px | 4.5:1 | 10.08:1 | 3.83:1 | NO | 0.027, 0.862 | 1.34:1 (fails) | 3.83:1 (fails) | 1.34:1 (fails) |
| `.footer__note` | 1894 × 900 | high | 13.6 px | 4.5:1 | 10.74:1 | 7.6:1 | yes | 0.004, 0.044 | 6.22:1 (passes) | 7.6:1 (passes) | 6.22:1 (passes) |
| `.hero__eyebrow` | 1440 × 900 | high | 14.4 px | 4.5:1 | 10.53:1 | 10.35:1 | yes | 0.024, 0.445 | 1.34:1 (fails) | 10.35:1 (passes) | 1.34:1 (fails) |
| `.hero__tagline` | 1440 × 900 | high | 32 px | 3:1 | 8.27:1 | 3.09:1 | yes | 0.059, 0.764 | 1.15:1 (fails) | 3.09:1 (passes) | 1.15:1 (fails) |
| `.hero__lead` | 1440 × 900 | high | 20 px | 4.5:1 | 6.78:1 | 3.51:1 | NO | 0.036, 0.455 | 1.8:1 (fails) | 3.51:1 (fails) | 1.8:1 (fails) |
| `.hero__lead a` | 1440 × 900 | high | 20 px | 4.5:1 | 8.94:1 | 4.14:1 | NO | 0.037, 0.517 | 1.34:1 (fails) | 4.14:1 (fails) | 1.34:1 (fails) |
| `.hero__cue span` | 1440 × 900 | high | 11.52 px | 4.5:1 | 4.19:1 | 4.13:1 | NO | 0.028, 0.135 | 3.22:1 (fails) | 4.13:1 (fails) | 3.22:1 (fails) |
| `.hud__pause span` | 1440 × 900 | high | 10.88 px | 4.5:1 | 10.22:1 | 10.07:1 | yes | 0.007, 0.009 | 3.07:1 (fails) | 10.07:1 (passes) | 3.07:1 (fails) |
| `.footer__name` | 1440 × 900 | high | 32 px | 3:1 | 11.88:1 | 7.73:1 | yes | 0.026, 0.296 | 1.17:1 (fails) | 7.73:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 1440 × 900 | high | 14.4 px | 4.5:1 | 9.73:1 | 4.12:1 | NO | 0.03, 0.929 | 1.34:1 (fails) | 4.12:1 (fails) | 1.34:1 (fails) |
| `.footer__note` | 1440 × 900 | high | 13.6 px | 4.5:1 | 10.74:1 | 7.75:1 | yes | 0.004, 0.044 | 6.22:1 (passes) | 7.75:1 (passes) | 6.22:1 (passes) |
| `.hero__eyebrow` | 1280 × 720 | high | 14.4 px | 4.5:1 | 10.02:1 | 9.65:1 | yes | 0.028, 0.593 | 1.33:1 (fails) | 9.65:1 (passes) | 1.33:1 (fails) |
| `.hero__tagline` | 1280 × 720 | high | 32 px | 3:1 | 9.18:1 | 3.87:1 | yes | 0.048, 0.679 | 1.15:1 (fails) | 3.87:1 (passes) | 1.15:1 (fails) |
| `.hero__lead` | 1280 × 720 | high | 19.52 px | 4.5:1 | 6.59:1 | 3.09:1 | NO | 0.039, 0.476 | 1.8:1 (fails) | 3.09:1 (fails) | 1.8:1 (fails) |
| `.hero__lead a` | 1280 × 720 | high | 19.52 px | 4.5:1 | 8.96:1 | 6.92:1 | yes | 0.037, 0.421 | 1.34:1 (fails) | 6.92:1 (passes) | 1.34:1 (fails) |
| `.hero__cue span` | 1280 × 720 | high | 11.52 px | 4.5:1 | 3.98:1 | 2.02:1 | NO | 0.032, 0.384 | 3.22:1 (fails) | 2.02:1 (fails) | 3.22:1 (fails) |
| `.hud__pause span` | 1280 × 720 | high | 10.88 px | 4.5:1 | 10.13:1 | 9.8:1 | yes | 0.008, 0.01 | 3.07:1 (fails) | 9.8:1 (passes) | 3.07:1 (fails) |
| `.footer__name` | 1280 × 720 | high | 32 px | 3:1 | 10.91:1 | 6.6:1 | yes | 0.032, 0.724 | 1.17:1 (fails) | 6.6:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 1280 × 720 | high | 14.4 px | 4.5:1 | 9.5:1 | 5.21:1 | yes | 0.032, 0.848 | 1.34:1 (fails) | 5.21:1 (passes) | 1.34:1 (fails) |
| `.footer__note` | 1280 × 720 | high | 13.6 px | 4.5:1 | 10.68:1 | 7.95:1 | yes | 0.005, 0.044 | 6.22:1 (passes) | 7.95:1 (passes) | 6.22:1 (passes) |
| `.hero__eyebrow` | 820 × 1180 | high | 12.79 px | 4.5:1 | 9.96:1 | 9.1:1 | yes | 0.028, 0.039 | 1.32:1 (fails) | 9.1:1 (passes) | 1.32:1 (fails) |
| `.hero__tagline` | 820 × 1180 | high | 25.1 px | 3:1 | 6.86:1 | 1.14:1 | NO | 0.081, 1 | 1.15:1 (fails) | 1.14:1 (fails) | 1.15:1 (fails) |
| `.hero__lead` | 820 × 1180 | high | 17.68 px | 4.5:1 | 5.85:1 | 2.11:1 | NO | 0.05, 0.638 | 1.8:1 (fails) | 2.11:1 (fails) | 1.8:1 (fails) |
| `.hero__lead a` | 820 × 1180 | high | 17.68 px | 4.5:1 | 7.34:1 | 3.98:1 | NO | 0.056, 0.401 | 1.34:1 (fails) | 3.98:1 (fails) | 1.34:1 (fails) |
| `.hero__cue span` | 820 × 1180 | high | 11.52 px | 4.5:1 | 3.95:1 | 2.64:1 | NO | 0.033, 0.288 | 3.22:1 (fails) | 2.64:1 (fails) | 3.22:1 (fails) |
| `.hud__pause span` | 820 × 1180 | high |  |  |  |  | no letters found |  |  | no letters found |  |
| `.footer__name` | 820 × 1180 | high | 24.6 px | 3:1 | 12.7:1 | 12.34:1 | yes | 0.021, 0.107 | 1.17:1 (fails) | 12.34:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 820 × 1180 | high | 14.4 px | 4.5:1 | 11.19:1 | 11.1:1 | yes | 0.02, 0.527 | 1.34:1 (fails) | 11.1:1 (passes) | 1.34:1 (fails) |
| `.footer__note` | 820 × 1180 | high | 13.6 px | 4.5:1 | 10.96:1 | 10.91:1 | yes | 0.003, 0.024 | 6.22:1 (passes) | 10.91:1 (passes) | 6.22:1 (passes) |
| `.hero__eyebrow` | 390 × 844 | low | 11.285 px | 4.5:1 | 14.99:1 | 1.6:1 | NO | 0.002, 0.94 | 1.29:1 (fails) | 1.6:1 (fails) | 1.29:1 (fails) |
| `.hero__tagline` | 390 × 844 | low | 18.65 px | 4.5:1 | 17.13:1 | 1.68:1 | NO | 0.002, 1 | 1.13:1 (fails) | 1.68:1 (fails) | 1.13:1 (fails) |
| `.hero__lead` | 390 × 844 | low | 16 px | 4.5:1 | 11.4:1 | 5.11:1 | yes | 0.001, 1 | 1.8:1 (fails) | 5.11:1 (passes) | 1.8:1 (fails) |
| `.hero__lead a` | 390 × 844 | low | 16 px | 4.5:1 | 15.22:1 | 11.75:1 | yes | 0.001, 0.186 | 1.34:1 (fails) | 11.75:1 (passes) | 1.34:1 (fails) |
| `.hero__cue span` | 390 × 844 | low | 11.52 px | 4.5:1 | 6.36:1 | 2.21:1 | NO | 0.001, 1 | 3.22:1 (fails) | 2.21:1 (fails) | 3.22:1 (fails) |
| `.hud__pause span` | 390 × 844 | low |  |  |  |  | no letters found |  |  | no letters found |  |
| `.footer__name` | 390 × 844 | low | 19.2 px | 4.5:1 | 17.5:1 | 17.5:1 | yes | 0.001, 0.001 | 1.17:1 (fails) | 17.5:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 390 × 844 | low | 14.4 px | 4.5:1 | 15.22:1 | 15.22:1 | yes | 0.001, 0.001 | 1.34:1 (fails) | 15.22:1 (passes) | 1.34:1 (fails) |
| `.footer__note` | 390 × 844 | low | 13.6 px | 4.5:1 | 11.45:1 | 11.45:1 | yes | 0.001, 0.001 | 6.22:1 (passes) | 11.45:1 (passes) | 6.22:1 (passes) |

### Text on the platforms and in the viewer

This text has a surface of its own behind it (a deck, the viewer). Measured once, at 1440 × 900.

| Text (CSS selector) | Size | Required | Typical | Near-worst | Passes | Backdrop: median, brightest |
| --- | --- | --- | --- | --- | --- | --- |
| `.platform.is-focus .platform__label` | 11.52 px | 4.5:1 | 5.4:1 | 5.26:1 | yes | 0.01, 0.019 |
| `.platform.is-focus .platform__label > :first-child` | 11.52 px | 4.5:1 | 13.41:1 | 13.41:1 | yes | 0.642, 0.642 |
| `.platform.is-focus .platform__title a` | 28 px | 3:1 | 12.65:1 | 12.55:1 | yes | 0.005, 0.01 |
| `.platform.is-focus .platform__text p` | 18 px | 4.5:1 | 16.57:1 | 16.41:1 | yes | 0.004, 0.01 |
| `.platform.is-focus .platform__more-label a` | 11.2 px | 4.5:1 | 12.81:1 | 12.78:1 | yes | 0.004, 0.004 |
| `.platform.is-focus [data-readme-text] p` | 18 px | 4.5:1 | 10.92:1 | 10.26:1 | yes | 0.004, 0.009 |
| `.platform.is-focus .btn` | 12.48 px | 4.5:1 | 13.07:1 | 13.05:1 | yes | 0.003, 0.003 |
| `.platform.is-focus .btn--holo` | 12.48 px | 4.5:1 | 13.15:1 | 13.14:1 | yes | 0.003, 0.003 |
| `.ringmap__count` | 8 px | 4.5:1 | 11.25:1 | 11.17:1 | yes | 0.002, 0.003 |
| `.ringmap__count b` | 20 px | 3:1 | 14.87:1 | 14.78:1 | yes | 0.003, 0.003 |
| `#holo-title` | 16.8 px | 4.5:1 | 12.21:1 | 12.09:1 | yes | 0.009, 0.011 |
| `.holo__text` | 14.4 px | 4.5:1 | 11.01:1 | 10.9:1 | yes | 0.003, 0.004 |
| `.holo__source` | 12 px | 4.5:1 | 13.59:1 | 13.51:1 | yes | 0.003, 0.004 |
| `.holo__count` | 12.8 px | 4.5:1 | 11.1:1 | 11.05:1 | yes | 0.003, 0.003 |
| `.holo__close` | 20 px | 4.5:1 | 9.64:1 | 9.64:1 | yes | 0.025, 0.025 |
| `.holo__step` | 20 px | 4.5:1 | 13.74:1 | 13.73:1 | yes | 0.003, 0.003 |

## Slower hardware

From `npm run measure:slow-devices` (2026-12-08, `slow-devices.json`); the "before" columns are the same script run on 2026-12-07 before the two speed fixes (`slow-devices-before.json`). Frame times as above: typical (slow) in ms, for hero / platform / scrolling. These are absolute numbers and move with whatever else the machine is running at the time, the software-rendering rows most; to compare two versions of the site, measure them in turn (below).

### Integrated graphics (desktop window 1440 × 900)

Hardware: AMD, AMD Radeon 780M Graphics.

| Quality | Processor slowdown | Pixel ratio | Tier at start → end | Before | Frames |
| --- | --- | --- | --- | --- | --- |
| high | 1× | 1 | high → high | 16.7 (16.9) / 16.7 (16.8) / 16.7 (16.8) | 16.7 (16.9) / 16.7 (17) / 16.7 (16.9) |
| medium | 1× | 1 | medium → medium | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.9) | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.9) |
| low | 1× | 1 | low → low | 16.7 (17) / 16.7 (16.9) / 16.7 (17) | 16.7 (16.9) / 16.7 (16.8) / 16.7 (17.1) |
| automatic | 1× | 1 | high → high | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.9) | 16.7 (17) / 16.7 (16.9) / 16.7 (16.9) |
| high | 1× | 2 | high → high | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.8) | 16.7 (17) / 16.7 (16.9) / 16.7 (16.9) |
| medium | 1× | 2 | medium → medium | 16.7 (16.9) / 16.7 (16.9) / 16.7 (16.9) | 16.7 (17) / 16.7 (17.1) / 16.7 (16.9) |
| low | 1× | 2 | low → low | 16.7 (16.9) / 16.7 (16.9) / 16.7 (17) | 16.7 (16.9) / 16.7 (17) / 16.7 (16.9) |
| automatic | 1× | 2 | high → high | 16.7 (16.8) / 16.7 (16.8) / 16.7 (16.8) | 16.7 (16.9) / 16.7 (17) / 16.7 (17.2) |

### Phone-sized page (Pixel 7 emulation, integrated graphics) with the processor slowed down

Hardware: AMD, AMD Radeon 780M Graphics.

| Quality | Processor slowdown | Pixel ratio | Tier at start → end | Before | Frames |
| --- | --- | --- | --- | --- | --- |
| automatic | 1× | 2.625 | low → low | 16.7 (16.9) / 16.7 (16.8) / 16.7 (16.8) | 16.7 (16.9) / 16.7 (16.9) / 16.7 (17.1) |
| automatic | 4× | 2.625 | low → low | 33.3 (50) / 33.4 (50.1) / 33.4 (50.1) | 33.2 (34.3) / 16.7 (17) / 16.7 (16.9) |
| automatic | 6× | 2.625 | low → low | 83.3 (116.5) / 83.3 (116.6) / 83.3 (100) | 66.6 (100) / 33.3 (50.3) / 33.4 (66.5) |

### No graphics card (software rendering)

Hardware: Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)).

| Quality | Processor slowdown | Pixel ratio | Tier at start → end | Before | Frames |
| --- | --- | --- | --- | --- | --- |
| high | 1× | 1 | high → high | 166.8 (200) / 166.6 (183.4) / 166.7 (216.7) | 216.7 (250) / 216.6 (333.4) / 233.3 (250.1) |
| medium | 1× | 1 | medium → medium | 33.4 (50.1) / 33.4 (50) / 33.4 (50.1) | 49.9 (66.7) / 50 (50.1) / 50 (66.7) |
| low | 1× | 1 | low → low | 33.3 (50) / 33.3 (33.4) / 33.3 (50) | 33.4 (66.7) / 33.4 (50) / 50 (83.4) |
| automatic | 1× | 1 | high → low | 33.4 (66.6) / 33.3 (50) / 33.3 (50) | 33.4 (66.7) / 33.4 (50) / 49.9 (83.3) |

## Platform layer

From `npm run measure:platform-layer` (2026-12-08, `platform-layer.json`, 3 rounds). Each platform near the screen gets a layer of its own (`will-change: transform` in `src/styles/motion.css`), so the browser moves a finished picture instead of painting the platform again on every frame. Here the same code runs with the layer taken away and with it. The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.

| Situation | Reading | no layer | layer |
| --- | --- | --- | --- |
| Phone-sized page, processor 4× slower | Hero (no platform on the screen) | 196, 136, 133 (136) | 147, 138, 139 (139) |
| Phone-sized page, processor 4× slower | At rest on a platform | 241, 240, 238 (240) | 235, 230, 237 (235) |
| Phone-sized page, processor 4× slower | Scrolling | 239, 239, 240 (239) | 236, 239, 238 (238) |
| Phone-sized page, processor 6× slower | Hero (no platform on the screen) | 73, 67, 69 (69) | 65, 70, 71 (70) |
| Phone-sized page, processor 6× slower | At rest on a platform | 125, 136, 134 (134) | 113, 127, 130 (127) |
| Phone-sized page, processor 6× slower | Scrolling | 83, 94, 69 (83) | 101, 94, 123 (101) |
| Software rendering, quality medium | Hero (no platform on the screen) | 106, 94, 97 (97) | 93, 93, 101 (93) |
| Software rendering, quality medium | At rest on a platform | 108, 107, 109 (108) | 109, 105, 111 (109) |
| Software rendering, quality medium | Scrolling | 94, 89, 89 (89) | 87, 86, 97 (87) |
| Software rendering, quality low | Hero (no platform on the screen) | 112, 112, 119 (112) | 121, 119, 114 (119) |
| Software rendering, quality low | At rest on a platform | 123, 121, 116 (121) | 125, 122, 123 (123) |
| Software rendering, quality low | Scrolling | 101, 107, 97 (101) | 107, 104, 96 (104) |

In every run the page reported the `will-change` value its variant was meant to have.

## Two builds in turn

From `npm run measure:builds` (2026-12-08, `build-comparison.json`, 3 rounds): two built copies of the site, `before-d4bf839` and `after-244ab2e`. The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.

| Situation | Reading | before-d4bf839 | after-244ab2e |
| --- | --- | --- | --- |
| Phone-sized page, processor 4× slower | Hero (no platform on the screen) | 143, 142, 120 (142) | 139, 131, 126 (131) |
| Phone-sized page, processor 4× slower | At rest on a platform | 178, 163, 167 (167) | 224, 228, 230 (228) |
| Phone-sized page, processor 4× slower | Scrolling | 182, 179, 166 (179) | 230, 241, 232 (232) |
| Phone-sized page, processor 6× slower | Hero (no platform on the screen) | 66, 47, 62 (62) | 69, 76, 20 (69) |
| Phone-sized page, processor 6× slower | At rest on a platform | 82, 88, 95 (88) | 126, 134, 65 (126) |
| Phone-sized page, processor 6× slower | Scrolling | 82, 79, 76 (79) | 106, 111, 81 (106) |
| Software rendering, quality medium | Hero (no platform on the screen) | 97, 87, 97 (97) | 106, 107, 116 (107) |
| Software rendering, quality medium | At rest on a platform | 109, 104, 106 (106) | 114, 114, 117 (114) |
| Software rendering, quality medium | Scrolling | 106, 101, 95 (101) | 97, 94, 104 (97) |
| Software rendering, quality low | Hero (no platform on the screen) | 147, 149, 138 (147) | 149, 152, 133 (149) |
| Software rendering, quality low | At rest on a platform | 129, 129, 132 (129) | 136, 134, 129 (134) |
| Software rendering, quality low | Scrolling | 123, 122, 124 (123) | 118, 123, 111 (118) |

## Screen reader

From `npm run check:screen-reader`: NVDA 2026.3.2 with Chromium 159.0.8154.6, 2026-12-07, http://localhost:5173/hypercurious-lab-website/. 60 utterances. What NVDA said is in [nvda-transcript.txt](nvda-transcript.txt); the page's full reading order, as the browser gives it to a screen reader, is in [aria-snapshot.yml](aria-snapshot.yml).
