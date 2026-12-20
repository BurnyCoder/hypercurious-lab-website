# Results of the checks

Written by `npm run report:checks` from the other files in this folder. Do not edit by hand.

## Three browser engines

From `npm run check:browsers`; `-- --headed` opens windows, and a site address as an argument checks a deployed copy of the site instead of the code in this folder.

- `browser-check.json`: headless, 2026-12-20, http://localhost:5173/hypercurious-lab-website/
- `browser-check-headed.json`: headed, 2026-12-20, http://localhost:5173/hypercurious-lab-website/
- `browser-check-deployed-headed.json`: headed, deployed site, 2026-12-08, https://burnycoder.github.io/hypercurious-lab-website/

A headless browser has no window and may draw with software instead of the graphics card; a headed one is a normal window. Frame times are the typical frame in ms with a slow frame in brackets (95 of 100 frames are faster); 16.7 ms is 60 frames per second.

| Engine | Mode | Graphics hardware as reported | Quality tier | Frames: hero | Frames: platform | Frames: scrolling | Platforms arrived with a drawn backdrop | Viewer keyboard checks | Art note keyboard checks | Missing features | Console and network | Phone size: sideways scroll; platforms arrived |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| chromium 159.0.8154.6 | headless | Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)) | high → low | 66.6 (616.6) | 50 (66.6) | 50 (83.3) | 20 of 20 | 6 of 6 | 7 of 7 | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headless | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | low | 50 (67.1) | 133.7 (170) | 266.4 (462.8) | 20 of 20 | 6 of 6 | 7 of 7 | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headless | Apple GPU | low | 97 (113) | 117 (129) | 187 (229) | 20 of 20 | 6 of 6 | 7 of 7 | none | 0 problems | no; 20 of 20 |
| chromium 159.0.8154.6 | headed | NVIDIA, NVIDIA GeForce RTX 5070 Laptop GPU | high | 16.7 (17.9) | 16.7 (17.8) | 16.7 (17.9) | 20 of 20 | 6 of 6 | 7 of 7 | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headed | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | medium | 16.8 (18.6) | 16.8 (18.3) | 16.7 (33.3) | 20 of 20 | 6 of 6 | 7 of 7 | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headed | Apple GPU | low | 92 (107) | 112 (136) | 187 (223) | 20 of 20 | 6 of 6 | 7 of 7 | none | 0 problems | no; 20 of 20 |
| chromium 159.0.8154.6 | headed, deployed site | NVIDIA, NVIDIA GeForce RTX 5070 Laptop GPU | high | 16.7 (17.3) | 16.7 (17) | 16.7 (17) | 20 of 20 | 6 of 6 | not checked | none | 0 problems | no; 20 of 20 |
| firefox 159.0 | headed, deployed site | NVIDIA, NVIDIA GeForce GTX 980 (or similar) | medium | 18.2 (163.7) | 17 (18.3) | 16.8 (33.4) | 20 of 20 | 6 of 6 | not checked | none | 0 problems | no; 20 of 20 |
| webkit 27.2 | headed, deployed site | Apple GPU | low | 72 (85) | 108 (127) | 189 (218) | 20 of 20 | 6 of 6 | not checked | none | 0 problems | no; 20 of 20 |

No console errors, failed requests or platforms that failed to arrive in any engine or run.

### Each platform flies as one piece

The same command flings the page (4 px per millisecond for 1.2 s) and reads every platform near the screen on every frame for 4 s. "One piece": the hull (keel, fins, thrusters) and the deck never had a transform of their own, so they can only move with the platform. "Room beside a deck": the least distance between a landed deck and the nearer edge of the screen; a negative number would mean the lean pushed text off the screen.

| Engine | Mode | Screen | Readings | One piece | Greatest lean | Level after the fling | On whole pixels when level | Least room beside a deck |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| chromium 159.0.8154.6 | headless | desktop | 95 | yes | 1.6° | yes | yes | 44.4 px |
| chromium 159.0.8154.6 | headless | phone size, 412 px wide | 329 | yes | 0.56° | yes | yes | 10.1 px |
| firefox 159.0 | headless | desktop | 59 | yes | 1.6° | yes | yes | 44.4 px |
| firefox 159.0 | headless | phone size, 390 px wide | 151 | yes | 0.56° | yes | yes | 9.6 px |
| webkit 27.2 | headless | desktop | 30 | yes | 1.6° | yes | yes | 44.4 px |
| webkit 27.2 | headless | phone size, 393 px wide | 19 | yes | 0.13° | yes | yes | 14.6 px |
| chromium 159.0.8154.6 | headed | desktop | 467 | yes | 1.6° | yes | yes | 44.3 px |
| chromium 159.0.8154.6 | headed | phone size, 412 px wide | 458 | yes | 0.56° | yes | yes | 10.1 px |
| firefox 159.0 | headed | desktop | 438 | yes | 1.6° | yes | yes | 44.3 px |
| firefox 159.0 | headed | phone size, 390 px wide | 456 | yes | 0.56° | yes | yes | 9.6 px |
| webkit 27.2 | headed | desktop | 34 | yes | 1.6° | yes | yes | 44.4 px |
| webkit 27.2 | headed | phone size, 393 px wide | 19 | yes | 0.29° | yes | yes | 12.7 px |
| chromium 159.0.8154.6 | headed, deployed site | desktop | 470 | yes | 1.6° | yes | yes | 44.3 px |
| chromium 159.0.8154.6 | headed, deployed site | phone size, 412 px wide | 460 | yes | 0.56° | yes | yes | 10.1 px |
| firefox 159.0 | headed, deployed site | desktop | 420 | yes | 1.6° | yes | yes | 44.3 px |
| firefox 159.0 | headed, deployed site | phone size, 390 px wide | 452 | yes | 0.56° | yes | yes | 9.6 px |
| webkit 27.2 | headed, deployed site | desktop | 55 | yes | 1.6° | yes | yes | 44.4 px |
| webkit 27.2 | headed, deployed site | phone size, 393 px wide | 21 | yes | 0.17° | yes | yes | 14 px |

## Accessibility rules (axe-core, Chromium)

| State of the page | Rules passed | Violations | Left for a person to judge |
| --- | --- | --- | --- |
| Top of the page | 35 | none | color-contrast (19) |
| Note about the artwork open | 37 | none | color-contrast (30), label-content-name-mismatch (1) |
| All platforms shown | 35 | none | color-contrast (219) |
| Hologram viewer open | 20 | none | color-contrast (7), label-content-name-mismatch (3) |

## Text contrast, measured from pixels

axe cannot judge text over gradients and a moving scene, so each text is photographed three times: with its letters black, white and transparent. The first two show where the letters are, whatever is behind them; the third shows what is drawn immediately next to them, which is what a letter is read against ([W3C technique G18](https://www.w3.org/WAI/WCAG22/Techniques/general/G18), test procedure). "Typical" is the contrast against the median of those pixels, "near-worst" against the 5 % of them that give the least. WCAG AA asks for 4.5:1, or 3:1 for large text. "Backdrop" is the relative luminance of those pixels (0 is black, 1 is white): the median, then the brightest.

### Text over the open scene

The hero, the buttons of the heads-up display and the footer have the 3D scene itself behind them (the line about the artwork, the buttons that open its note and the buttons of the heads-up display through a dark surface of their own that is not fully opaque). Each is measured on a page of its own per screen size, on the highest quality tier (it adds the glow, so the backdrop is at its brightest; the phone size on the lowest tier, which a phone gets), at five moments of the moving scene. "Near-worst" is that of the worst moment, and a text passes only if it passes at every moment. "Over white" is the near-worst contrast with the scene replaced by pure white, the brightest it could ever be.

61 of 61 measured texts pass.

The "before" columns are the same measurement on 2026-12-18, before the text over the scene got a dark rim and halo, and the hero a shade behind its lower lines (`scene-contrast-before.json`): 25 of 43 measured texts passed then.

| Text (CSS selector) | Screen | Quality tier | Size | Required | Typical | Near-worst | Passes | Backdrop: median, brightest | Over white | Near-worst before | Over white before |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `.hero__eyebrow` | 1894 × 900 | high | 14.4 px | 4.5:1 | 15.31:1 | 14.47:1 | yes | 0.001, 0.021 | 7.26:1 (passes) | 8.34:1 (passes) | 1.32:1 (fails) |
| `.hero__tagline` | 1894 × 900 | high | 32 px | 3:1 | 17.61:1 | 16.93:1 | yes | 0.001, 0.051 | 14.31:1 (passes) | 1.16:1 (fails) | 1.16:1 (fails) |
| `.hero__lead` | 1894 × 900 | high | 20 px | 4.5:1 | 17.61:1 | 17.07:1 | yes | 0.001, 0.097 | 15.47:1 (passes) | 1.52:1 (fails) | 1.8:1 (fails) |
| `.hero__lead a` | 1894 × 900 | high | 20 px | 4.5:1 | 15.4:1 | 15.06:1 | yes | 0.001, 0.05 | 14.63:1 (passes) | 3.46:1 (fails) | 1.34:1 (fails) |
| `.hero__cue span` | 1894 × 900 | high | 11.52 px | 4.5:1 | 11.47:1 | 10.9:1 | yes | 0.001, 0.016 | 6.08:1 (passes) | 1.62:1 (fails) | 3.22:1 (fails) |
| `.hero__art-text` | 1894 × 900 | high | 14.72 px | 4.5:1 | 10.85:1 | 10.41:1 | yes | 0.004, 0.015 | 8.18:1 (passes) |  |  |
| `.hero__art .artbtn` | 1894 × 900 | high | 11.52 px | 4.5:1 | 15.19:1 | 14.99:1 | yes | 0.001, 0.003 | 14.59:1 (passes) |  |  |
| `.hud__art span` | 1894 × 900 | high | 10.88 px | 4.5:1 | 10.75:1 | 10.32:1 | yes | 0.004, 0.007 | 6.22:1 (passes) |  |  |
| `.hud__pause span` | 1894 × 900 | high | 10.88 px | 4.5:1 | 10.86:1 | 10.81:1 | yes | 0.004, 0.004 | 6.22:1 (passes) | 10.22:1 (passes) | 3.07:1 (fails) |
| `.footer__name` | 1894 × 900 | high | 32 px | 3:1 | 11.67:1 | 8.09:1 | yes | 0.027, 0.547 | 1.16:1 (fails) | 8.71:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 1894 × 900 | high | 14.4 px | 4.5:1 | 15.4:1 | 15.22:1 | yes | 0.001, 0.009 | 15.15:1 (passes) | 3.83:1 (fails) | 1.34:1 (fails) |
| `.footer__links .artbtn` | 1894 × 900 | high | 11.52 px | 4.5:1 | 14.42:1 | 13.53:1 | yes | 0.004, 0.017 | 8.31:1 (passes) |  |  |
| `.footer__note` | 1894 × 900 | high | 13.6 px | 4.5:1 | 10.74:1 | 7.72:1 | yes | 0.004, 0.044 | 6.22:1 (passes) | 7.6:1 (passes) | 6.22:1 (passes) |
| `.hero__eyebrow` | 1440 × 900 | high | 14.4 px | 4.5:1 | 15.31:1 | 14.54:1 | yes | 0.001, 0.01 | 7.31:1 (passes) | 10.35:1 (passes) | 1.34:1 (fails) |
| `.hero__tagline` | 1440 × 900 | high | 32 px | 3:1 | 17.61:1 | 16.97:1 | yes | 0.001, 0.042 | 14.41:1 (passes) | 3.09:1 (passes) | 1.15:1 (fails) |
| `.hero__lead` | 1440 × 900 | high | 20 px | 4.5:1 | 17.62:1 | 17.34:1 | yes | 0.001, 0.017 | 15.47:1 (passes) | 3.51:1 (fails) | 1.8:1 (fails) |
| `.hero__lead a` | 1440 × 900 | high | 20 px | 4.5:1 | 15.4:1 | 15.22:1 | yes | 0.001, 0.013 | 14.87:1 (passes) | 4.14:1 (fails) | 1.34:1 (fails) |
| `.hero__cue span` | 1440 × 900 | high | 11.52 px | 4.5:1 | 11.47:1 | 10.87:1 | yes | 0.001, 0.042 | 6.08:1 (passes) | 4.13:1 (fails) | 3.22:1 (fails) |
| `.hero__art-text` | 1440 × 900 | high | 14.72 px | 4.5:1 | 11.01:1 | 10.92:1 | yes | 0.003, 0.011 | 8.18:1 (passes) |  |  |
| `.hero__art .artbtn` | 1440 × 900 | high | 11.52 px | 4.5:1 | 15.21:1 | 15.1:1 | yes | 0.001, 0.003 | 14.59:1 (passes) |  |  |
| `.hud__art span` | 1440 × 900 | high | 10.88 px | 4.5:1 | 10.32:1 | 6.22:1 | yes | 0.007, 0.044 | 6.22:1 (passes) |  |  |
| `.hud__pause span` | 1440 × 900 | high | 10.88 px | 4.5:1 | 10.81:1 | 10.74:1 | yes | 0.004, 0.004 | 6.22:1 (passes) | 10.07:1 (passes) | 3.07:1 (fails) |
| `.footer__name` | 1440 × 900 | high | 32 px | 3:1 | 11.64:1 | 7.74:1 | yes | 0.027, 0.547 | 1.16:1 (fails) | 7.73:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 1440 × 900 | high | 14.4 px | 4.5:1 | 15.4:1 | 15.22:1 | yes | 0.001, 0.01 | 15.15:1 (passes) | 4.12:1 (fails) | 1.34:1 (fails) |
| `.footer__links .artbtn` | 1440 × 900 | high | 11.52 px | 4.5:1 | 14.42:1 | 13.64:1 | yes | 0.004, 0.015 | 8.31:1 (passes) |  |  |
| `.footer__note` | 1440 × 900 | high | 13.6 px | 4.5:1 | 10.74:1 | 7.85:1 | yes | 0.004, 0.043 | 6.22:1 (passes) | 7.75:1 (passes) | 6.22:1 (passes) |
| `.hero__eyebrow` | 1280 × 720 | high | 14.4 px | 4.5:1 | 15.31:1 | 14.43:1 | yes | 0.001, 0.024 | 7.53:1 (passes) | 9.65:1 (passes) | 1.33:1 (fails) |
| `.hero__tagline` | 1280 × 720 | high | 32 px | 3:1 | 17.61:1 | 17.07:1 | yes | 0.001, 0.019 | 14.43:1 (passes) | 3.87:1 (passes) | 1.15:1 (fails) |
| `.hero__lead` | 1280 × 720 | high | 19.52 px | 4.5:1 | 17.63:1 | 17.27:1 | yes | 0.001, 0.02 | 15.48:1 (passes) | 3.09:1 (fails) | 1.8:1 (fails) |
| `.hero__lead a` | 1280 × 720 | high | 19.52 px | 4.5:1 | 15.4:1 | 15.22:1 | yes | 0.001, 0.012 | 14.76:1 (passes) | 6.92:1 (passes) | 1.34:1 (fails) |
| `.hero__cue span` | 1280 × 720 | high | 11.52 px | 4.5:1 | 11.47:1 | 10.33:1 | yes | 0.001, 0.055 | 6.08:1 (passes) | 2.02:1 (fails) | 3.22:1 (fails) |
| `.hero__art-text` | 1280 × 720 | high | 14.72 px | 4.5:1 | 10.97:1 | 10.7:1 | yes | 0.003, 0.014 | 8.18:1 (passes) |  |  |
| `.hero__art .artbtn` | 1280 × 720 | high | 11.52 px | 4.5:1 | 15.21:1 | 15.12:1 | yes | 0.001, 0.002 | 14.59:1 (passes) |  |  |
| `.hud__art span` | 1280 × 720 | high | 10.88 px | 4.5:1 | 10.16:1 | 6.22:1 | yes | 0.008, 0.044 | 6.22:1 (passes) |  |  |
| `.hud__pause span` | 1280 × 720 | high | 10.88 px | 4.5:1 | 10.81:1 | 10.68:1 | yes | 0.004, 0.005 | 6.22:1 (passes) | 9.8:1 (passes) | 3.07:1 (fails) |
| `.footer__name` | 1280 × 720 | high | 32 px | 3:1 | 10.78:1 | 6.21:1 | yes | 0.033, 0.471 | 1.16:1 (fails) | 6.6:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 1280 × 720 | high | 14.4 px | 4.5:1 | 15.4:1 | 15.22:1 | yes | 0.001, 0.016 | 15.15:1 (passes) | 5.21:1 (passes) | 1.34:1 (fails) |
| `.footer__links .artbtn` | 1280 × 720 | high | 11.52 px | 4.5:1 | 14.29:1 | 13.24:1 | yes | 0.005, 0.015 | 8.31:1 (passes) |  |  |
| `.footer__note` | 1280 × 720 | high | 13.6 px | 4.5:1 | 10.68:1 | 7.71:1 | yes | 0.005, 0.044 | 6.22:1 (passes) | 7.95:1 (passes) | 6.22:1 (passes) |
| `.hero__eyebrow` | 820 × 1180 | high | 12.79 px | 4.5:1 | 15.3:1 | 14.26:1 | yes | 0.001, 0.013 | 6.03:1 (passes) | 9.1:1 (passes) | 1.32:1 (fails) |
| `.hero__tagline` | 820 × 1180 | high | 25.1 px | 3:1 | 17.61:1 | 16.73:1 | yes | 0.001, 0.042 | 13.78:1 (passes) | 1.14:1 (fails) | 1.15:1 (fails) |
| `.hero__lead` | 820 × 1180 | high | 17.68 px | 4.5:1 | 17.64:1 | 16.91:1 | yes | 0.001, 0.079 | 15.65:1 (passes) | 2.11:1 (fails) | 1.8:1 (fails) |
| `.hero__lead a` | 820 × 1180 | high | 17.68 px | 4.5:1 | 15.4:1 | 15.22:1 | yes | 0.001, 0.039 | 15.06:1 (passes) | 3.98:1 (fails) | 1.34:1 (fails) |
| `.hero__cue span` | 820 × 1180 | high | 11.52 px | 4.5:1 | 11.47:1 | 10.58:1 | yes | 0.001, 0.055 | 6.08:1 (passes) | 2.64:1 (fails) | 3.22:1 (fails) |
| `.hero__art-text` | 820 × 1180 | high | 13.8 px | 4.5:1 | 10.83:1 | 10.44:1 | yes | 0.004, 0.012 | 8.18:1 (passes) |  |  |
| `.hero__art .artbtn` | 820 × 1180 | high | 11.52 px | 4.5:1 | 15.19:1 | 15.1:1 | yes | 0.001, 0.002 | 14.59:1 (passes) |  |  |
| `.hud__art span` | 820 × 1180 | high |  |  |  |  | no letters found |  |  |  |  |
| `.hud__pause span` | 820 × 1180 | high |  |  |  |  | no letters found |  |  | no letters found |  |
| `.footer__name` | 820 × 1180 | high | 24.6 px | 3:1 | 12.5:1 | 12.13:1 | yes | 0.022, 0.209 | 1.16:1 (fails) | 12.34:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 820 × 1180 | high | 14.4 px | 4.5:1 | 15.4:1 | 15.22:1 | yes | 0.001, 0.005 | 15.15:1 (passes) | 11.1:1 (passes) | 1.34:1 (fails) |
| `.footer__links .artbtn` | 820 × 1180 | high | 11.52 px | 4.5:1 | 14.57:1 | 14.57:1 | yes | 0.004, 0.004 | 8.31:1 (passes) |  |  |
| `.footer__note` | 820 × 1180 | high | 13.6 px | 4.5:1 | 10.91:1 | 10.9:1 | yes | 0.004, 0.024 | 6.22:1 (passes) | 10.91:1 (passes) | 6.22:1 (passes) |
| `.hero__eyebrow` | 390 × 844 | low | 11.285 px | 4.5:1 | 15.1:1 | 14.88:1 | yes | 0.002, 0.207 | 6.46:1 (passes) | 1.6:1 (fails) | 1.29:1 (fails) |
| `.hero__tagline` | 390 × 844 | low | 18.65 px | 4.5:1 | 17.61:1 | 17.31:1 | yes | 0.001, 0.035 | 13.95:1 (passes) | 1.68:1 (fails) | 1.13:1 (fails) |
| `.hero__lead` | 390 × 844 | low | 16 px | 4.5:1 | 17.82:1 | 17.52:1 | yes | 0, 0.061 | 14.98:1 (passes) | 5.11:1 (passes) | 1.8:1 (fails) |
| `.hero__lead a` | 390 × 844 | low | 16 px | 4.5:1 | 15.4:1 | 15.22:1 | yes | 0.001, 0.012 | 15.22:1 (passes) | 11.75:1 (passes) | 1.34:1 (fails) |
| `.hero__cue span` | 390 × 844 | low | 11.52 px | 4.5:1 | 11.53:1 | 11.47:1 | yes | 0.001, 0.001 | 6.2:1 (passes) | 2.21:1 (fails) | 3.22:1 (fails) |
| `.hero__art-text` | 390 × 844 | low | 12.94 px | 4.5:1 | 11.46:1 | 8.85:1 | yes | 0.001, 0.021 | 8.18:1 (passes) |  |  |
| `.hero__art .artbtn` | 390 × 844 | low | 11.52 px | 4.5:1 | 15.31:1 | 14.95:1 | yes | 0.001, 0.004 | 14.59:1 (passes) |  |  |
| `.hud__art span` | 390 × 844 | low |  |  |  |  | no letters found |  |  |  |  |
| `.hud__pause span` | 390 × 844 | low |  |  |  |  | no letters found |  |  | no letters found |  |
| `.footer__name` | 390 × 844 | low | 19.2 px | 4.5:1 | 17.5:1 | 17.5:1 | yes | 0.001, 0.279 | 1.16:1 (fails) | 17.5:1 (passes) | 1.17:1 (fails) |
| `.footer__links a` | 390 × 844 | low | 14.4 px | 4.5:1 | 15.42:1 | 15.22:1 | yes | 0.001, 0.001 | 15.06:1 (passes) | 15.22:1 (passes) | 1.34:1 (fails) |
| `.footer__links .artbtn` | 390 × 844 | low | 11.52 px | 4.5:1 | 15.28:1 | 15.28:1 | yes | 0.001, 0.001 | 8.31:1 (passes) |  |  |
| `.footer__note` | 390 × 844 | low | 13.6 px | 4.5:1 | 11.45:1 | 11.45:1 | yes | 0.001, 0.01 | 6.22:1 (passes) | 11.45:1 (passes) | 6.22:1 (passes) |

### Text on the platforms, in the viewer and in the note about the artwork

This text has a surface of its own behind it (a deck, the viewer, the note). Measured once, at 1440 × 900.

| Text (CSS selector) | Size | Required | Typical | Near-worst | Passes | Backdrop: median, brightest |
| --- | --- | --- | --- | --- | --- | --- |
| `.platform.is-focus .platform__label` | 11.52 px | 4.5:1 | 5.4:1 | 5.26:1 | yes | 0.01, 0.015 |
| `.platform.is-focus .platform__label > :first-child` | 11.52 px | 4.5:1 | 13.41:1 | 13.41:1 | yes | 0.642, 0.642 |
| `.platform.is-focus .platform__title a` | 28 px | 3:1 | 12.65:1 | 12.55:1 | yes | 0.005, 0.01 |
| `.platform.is-focus .platform__text p` | 18 px | 4.5:1 | 16.57:1 | 15.67:1 | yes | 0.004, 0.01 |
| `.platform.is-focus .platform__more-label a` | 11.2 px | 4.5:1 | 12.81:1 | 11.67:1 | yes | 0.004, 0.009 |
| `.platform.is-focus [data-readme-text] p` | 18 px | 4.5:1 | 10.93:1 | 10.76:1 | yes | 0.003, 0.009 |
| `.platform.is-focus .btn` | 12.48 px | 4.5:1 | 13.07:1 | 13.05:1 | yes | 0.003, 0.003 |
| `.platform.is-focus .btn--holo` | 12.48 px | 4.5:1 | 13.15:1 | 13.14:1 | yes | 0.003, 0.003 |
| `.ringmap__count` | 8 px | 4.5:1 | 11.25:1 | 11.16:1 | yes | 0.002, 0.003 |
| `.ringmap__count b` | 20 px | 3:1 | 14.87:1 | 14.73:1 | yes | 0.003, 0.003 |
| `#holo-title` | 16.8 px | 4.5:1 | 12.21:1 | 12.09:1 | yes | 0.009, 0.011 |
| `.holo__text` | 14.4 px | 4.5:1 | 11:1 | 10.9:1 | yes | 0.003, 0.004 |
| `.holo__source` | 12 px | 4.5:1 | 13.59:1 | 13.51:1 | yes | 0.003, 0.004 |
| `.holo__count` | 12.8 px | 4.5:1 | 11.1:1 | 11.05:1 | yes | 0.003, 0.003 |
| `.holo__close` | 20 px | 4.5:1 | 9.64:1 | 9.64:1 | yes | 0.025, 0.025 |
| `.holo__step` | 20 px | 4.5:1 | 13.74:1 | 13.73:1 | yes | 0.003, 0.003 |
| `#artnote-title` | 11.52 px | 4.5:1 | 14.72:1 | 13.73:1 | yes | 0.003, 0.007 |
| `.artnote__intro` | 14.72 px | 4.5:1 | 17.1:1 | 15.92:1 | yes | 0.003, 0.008 |
| `.artnote__legend dt` | 12.48 px | 4.5:1 | 17.1:1 | 15.89:1 | yes | 0.003, 0.007 |
| `.artnote__legend dd` | 14.72 px | 4.5:1 | 11.11:1 | 10.35:1 | yes | 0.003, 0.008 |
| `.artnote__close` | 18.4 px | 4.5:1 | 11.14:1 | 11.13:1 | yes | 0.003, 0.003 |

### Ways of protecting the hero's text, compared

From `npm run compare:text-protection` (2026-12-19, `text-protection.json`): the hero's five lines at 5 screen sizes and 5 moments each, measured as above, for the site as it is and for the alternatives. Each alternative is the same page with one style rule swapped in, on the same paused moments of the scene. "In the scene" counts line-and-screen pairs that meet their minimum at every moment. "Over white" counts the same for the tagline, the lead line, its link and the scroll cue with the scene replaced by pure white; the eyebrow, which has no shade behind it in any of these, is counted apart.

| Way of protecting the text | Pass in the scene | Lowest near-worst in the scene | Pass over white | Lowest near-worst over white | Eyebrow passes over white |
| --- | --- | --- | --- | --- | --- |
| No halo, no shade (control) | 13 of 25 | 1.14:1 (`.hero__tagline` at 820 × 1180) | 0 of 20 | 1.13:1 (`.hero__tagline` at 390 × 844) | 0 of 5 |
| Soft halo, no shade | 21 of 25 | 1.36:1 (`.hero__cue span` at 390 × 844) | 0 of 20 | 1.02:1 (`.hero__cue span` at 1894 × 900) | 0 of 5 |
| Soft halo, shade 35 % | 23 of 25 | 2.61:1 (`.hero__eyebrow` at 390 × 844) | 4 of 20 | 1.73:1 (`.hero__cue span` at 1894 × 900) | 0 of 5 |
| Soft halo, shade 45 % | 23 of 25 | 2.61:1 (`.hero__eyebrow` at 390 × 844) | 5 of 20 | 2.33:1 (`.hero__cue span` at 1894 × 900) | 0 of 5 |
| Soft halo, shade 55 % | 24 of 25 | 2.61:1 (`.hero__eyebrow` at 390 × 844) | 15 of 20 | 3.1:1 (`.hero__cue span` at 1894 × 900) | 0 of 5 |
| Soft halo, shade 65 % | 24 of 25 | 2.61:1 (`.hero__eyebrow` at 390 × 844) | 15 of 20 | 4.35:1 (`.hero__cue span` at 1894 × 900) | 0 of 5 |
| Soft halo, shade 65 %, the scroll cue in the lightest ink, a shade behind the eyebrow too | 25 of 25 | 9.37:1 (`.hero__eyebrow` at 390 × 844) | 20 of 20 | 6.68:1 (`.hero__cue span` at 1894 × 900) | 5 of 5 |
| Rim of 1 px and fade, shade 35 % | 23 of 25 | 3.53:1 (`.hero__cue span` at 390 × 844) | 4 of 20 | 1.67:1 (`.hero__cue span` at 1894 × 900) | 0 of 5 |
| Rim of 2 px drawn once and fade, shade 35 % | 25 of 25 | 9.97:1 (`.hero__cue span` at 1894 × 900) | 15 of 20 | 3.58:1 (`.hero__cue span` at 1894 × 900) | 0 of 5 |
| The site without its shade (rim of 2 px drawn twice and fade) | 25 of 25 | 9.99:1 (`.hero__cue span` at 1894 × 900) | 15 of 20 | 3.74:1 (`.hero__cue span` at 1894 × 900) | 5 of 5 |
| The site as it is (rim of 2 px drawn twice and fade, shade 35 %) | 25 of 25 | 10.64:1 (`.hero__cue span` at 1894 × 900) | 20 of 20 | 6.08:1 (`.hero__cue span` at 1894 × 900) | 5 of 5 |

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

From `npm run measure:builds` (2026-12-20, `build-comparison-art-note-other-engines.json`, 3 rounds): two built copies of the site, `before` and `after`. The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.

| Situation | Reading | before | after |
| --- | --- | --- | --- |
| Firefox, headless, quality low | Hero (no platform on the screen) | 61, 60, 57 (60) | 79, 71, 77 (77) |
| Firefox, headless, quality low | At rest on a platform | 39, 32, 34 (34) | 45, 32, 37 (37) |
| Firefox, headless, quality low | Scrolling | 19, 19, 20 (19) | 20, 19, 19 (19) |
| WebKit, headless, quality low | Hero (no platform on the screen) | 41, 48, 43 (43) | 46, 43, 44 (44) |
| WebKit, headless, quality low | At rest on a platform | 36, 37, 36 (36) | 36, 36, 38 (36) |
| WebKit, headless, quality low | Scrolling | 26, 26, 24 (26) | 28, 26, 24 (26) |

From `npm run measure:builds` (2026-12-20, `build-comparison-art-note.json`, 3 rounds): two built copies of the site, `before` and `after`. The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.

| Situation | Reading | before | after |
| --- | --- | --- | --- |
| Software rendering, quality medium | Hero (no platform on the screen) | 76, 72, 69 (72) | 73, 75, 72 (73) |
| Software rendering, quality medium | At rest on a platform | 83, 80, 82 (82) | 92, 85, 91 (91) |
| Software rendering, quality medium | Scrolling | 74, 67, 68 (68) | 67, 67, 69 (67) |
| Software rendering, quality low | Hero (no platform on the screen) | 99, 105, 99 (99) | 104, 110, 100 (104) |
| Software rendering, quality low | At rest on a platform | 105, 98, 99 (99) | 99, 99, 98 (99) |
| Software rendering, quality low | Scrolling | 79, 80, 84 (80) | 81, 83, 84 (83) |

From `npm run measure:builds` (2026-12-19, `build-comparison-hero-text-other-engines.json`, 4 rounds): two built copies of the site, `before-9de095c` and `after-2e2437f`. The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.

| Situation | Reading | before-9de095c | after-2e2437f |
| --- | --- | --- | --- |
| Firefox, headless, quality low | Hero (no platform on the screen) | 119, 106, 119, 132 (119) | 79, 71, 69, 72 (71.5) |
| Firefox, headless, quality low | At rest on a platform | 34, 28, 31, 40 (32.5) | 31, 32, 36, 39 (34) |
| Firefox, headless, quality low | Scrolling | 19, 18, 21, 19 (19) | 20, 17, 21, 21 (20.5) |
| WebKit, headless, quality low | Hero (no platform on the screen) | 56, 70, 63, 23 (59.5) | 39, 41, 40, 37 (39.5) |
| WebKit, headless, quality low | At rest on a platform | 30, 37, 35, 29 (32.5) | 33, 33, 32, 28 (32.5) |
| WebKit, headless, quality low | Scrolling | 25, 26, 23, 21 (24) | 22, 25, 22, 20 (22) |

From `npm run measure:builds` (2026-12-19, `build-comparison-hero-text.json`, 3 rounds): two built copies of the site, `before-9de095c` and `after-2e2437f`. The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.

| Situation | Reading | before-9de095c | after-2e2437f |
| --- | --- | --- | --- |
| Phone-sized page, processor 4× slower | Hero (no platform on the screen) | 153, 120, 118 (120) | 132, 115, 118 (118) |
| Phone-sized page, processor 4× slower | At rest on a platform | 219, 206, 204 (206) | 219, 216, 212 (216) |
| Phone-sized page, processor 4× slower | Scrolling | 189, 167, 220 (189) | 227, 210, 213 (213) |
| Phone-sized page, processor 6× slower | Hero (no platform on the screen) | 60, 55, 59 (59) | 60, 55, 55 (55) |
| Phone-sized page, processor 6× slower | At rest on a platform | 95, 102, 101 (101) | 90, 98, 92 (92) |
| Phone-sized page, processor 6× slower | Scrolling | 65, 69, 66 (66) | 70, 68, 72 (70) |
| Software rendering, quality medium | Hero (no platform on the screen) | 65, 75, 70 (70) | 73, 75, 69 (73) |
| Software rendering, quality medium | At rest on a platform | 80, 74, 79 (79) | 76, 69, 84 (76) |
| Software rendering, quality medium | Scrolling | 61, 65, 57 (61) | 65, 62, 60 (62) |
| Software rendering, quality low | Hero (no platform on the screen) | 85, 81, 77 (81) | 83, 91, 72 (83) |
| Software rendering, quality low | At rest on a platform | 92, 98, 96 (96) | 96, 91, 96 (96) |
| Software rendering, quality low | Scrolling | 77, 72, 75 (75) | 79, 74, 72 (74) |

From `npm run measure:builds` (2026-12-20, `build-comparison-robots-build-first.json`, 3 rounds): two built copies of the site, `before` and `after`. The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.

| Situation | Reading | before | after |
| --- | --- | --- | --- |
| Phone-sized page, processor 4× slower | Hero (no platform on the screen) | 115, 102, 101 (102) | 123, 113, 94 (113) |
| Phone-sized page, processor 4× slower | At rest on a platform | 203, 174, 187 (187) | 181, 190, 171 (181) |
| Phone-sized page, processor 4× slower | Scrolling | 200, 169, 188 (188) | 210, 198, 188 (198) |
| Phone-sized page, processor 6× slower | Hero (no platform on the screen) | 55, 57, 56 (56) | 54, 50, 52 (52) |
| Phone-sized page, processor 6× slower | At rest on a platform | 105, 95, 98 (98) | 94, 94, 95 (94) |
| Phone-sized page, processor 6× slower | Scrolling | 77, 69, 69 (69) | 63, 62, 65 (63) |
| Software rendering, quality medium | Hero (no platform on the screen) | 72, 72, 72 (72) | 70, 70, 73 (70) |
| Software rendering, quality medium | At rest on a platform | 80, 86, 86 (86) | 88, 85, 85 (85) |
| Software rendering, quality medium | Scrolling | 70, 106, 72 (72) | 70, 66, 69 (69) |
| Software rendering, quality low | Hero (no platform on the screen) | 85, 102, 101 (101) | 90, 95, 90 (90) |
| Software rendering, quality low | At rest on a platform | 96, 99, 99 (99) | 99, 99, 100 (99) |
| Software rendering, quality low | Scrolling | 74, 74, 80 (74) | 79, 76, 78 (78) |
| Firefox, headless, quality low | Hero (no platform on the screen) | 81, 79, 82 (81) | 79, 79, 74 (79) |
| Firefox, headless, quality low | At rest on a platform | 34, 36, 46 (36) | 35, 47, 49 (47) |
| Firefox, headless, quality low | Scrolling | 20, 21, 20 (20) | 23, 21, 25 (23) |
| WebKit, headless, quality low | Hero (no platform on the screen) | 46, 46, 42 (46) | 45, 43, 43 (43) |
| WebKit, headless, quality low | At rest on a platform | 39, 36, 34 (36) | 38, 37, 35 (37) |
| WebKit, headless, quality low | Scrolling | 25, 26, 27 (26) | 23, 25, 24 (24) |

From `npm run measure:builds` (2026-12-20, `build-comparison-robots-build.json`, 3 rounds): two built copies of the site, `before` and `after`. The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.

| Situation | Reading | before | after |
| --- | --- | --- | --- |
| Phone-sized page, processor 4× slower | Hero (no platform on the screen) | 139, 136, 126 (136) | 110, 113, 124 (113) |
| Phone-sized page, processor 4× slower | At rest on a platform | 216, 214, 223 (216) | 224, 223, 221 (223) |
| Phone-sized page, processor 4× slower | Scrolling | 198, 234, 238 (234) | 216, 217, 211 (216) |
| Phone-sized page, processor 6× slower | Hero (no platform on the screen) | 65, 63, 68 (65) | 64, 61, 61 (61) |
| Phone-sized page, processor 6× slower | At rest on a platform | 99, 100, 112 (100) | 105, 98, 95 (98) |
| Phone-sized page, processor 6× slower | Scrolling | 98, 93, 121 (98) | 76, 75, 92 (76) |
| Software rendering, quality medium | Hero (no platform on the screen) | 75, 79, 73 (75) | 65, 66, 68 (66) |
| Software rendering, quality medium | At rest on a platform | 79, 81, 87 (81) | 84, 87, 89 (87) |
| Software rendering, quality medium | Scrolling | 68, 67, 67 (67) | 67, 69, 70 (69) |
| Software rendering, quality low | Hero (no platform on the screen) | 97, 94, 99 (97) | 88, 87, 95 (88) |
| Software rendering, quality low | At rest on a platform | 96, 89, 93 (93) | 94, 92, 87 (92) |
| Software rendering, quality low | Scrolling | 79, 80, 80 (80) | 80, 77, 81 (80) |
| Firefox, headless, quality low | Hero (no platform on the screen) | 72, 72, 72 (72) | 71, 79, 74 (74) |
| Firefox, headless, quality low | At rest on a platform | 34, 33, 34 (34) | 45, 46, 47 (46) |
| Firefox, headless, quality low | Scrolling | 20, 19, 19 (19) | 18, 21, 20 (20) |
| WebKit, headless, quality low | Hero (no platform on the screen) | 41, 41, 43 (41) | 42, 42, 37 (42) |
| WebKit, headless, quality low | At rest on a platform | 36, 35, 35 (35) | 35, 36, 34 (35) |
| WebKit, headless, quality low | Scrolling | 24, 24, 24 (24) | 25, 25, 24 (25) |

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

From `npm run check:screen-reader`: NVDA 2026.3.2 with Chromium 159.0.8154.6, 2026-12-07, http://localhost:5173/hypercurious-lab-website/. 60 utterances. What NVDA said is in [nvda-transcript.txt](nvda-transcript.txt); the page's full reading order, as the browser gives it to a screen reader, is in [aria-snapshot.yml](aria-snapshot.yml), and that of the note about the artwork, which is part of it only while the note is open, in [aria-snapshot-art-note.yml](aria-snapshot-art-note.yml).
