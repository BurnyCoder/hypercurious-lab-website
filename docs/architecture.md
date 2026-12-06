# Architecture

How the site is put together. File names are relative to the repository root. Numbers that tune the site (star counts, fleet sizes, pixel ratios) are not repeated here; they live in the files named.

## Layers

`index.html` stacks three layers, back to front:

| Layer | Element | What it is |
|---|---|---|
| Backdrop | `#space` | A fixed, full-screen WebGL canvas (three.js) on top of a CSS starfield. Decorative, hidden from assistive technology. |
| Page | `#flight` | The scrolling document: hero, twenty project `<article>`s, footer. All text is real HTML rendered at build time. |
| Heads-up display | `.hud` | Fixed controls: the ring map (navigation), the collision counter, the pause-motion button. |

Each platform additionally has one 2D canvas behind its text for the animated backdrop.

## Build time

`build/content-plugin.js` is a Vite plugin. It calls `build/load-content.js` (reads and checks everything in `content/`) and `build/render-html.js` (pure functions from content to HTML) and injects the result into `index.html`. Injected URLs are written with the base path, because Vite does not rewrite HTML it did not parse. A JSON “data island” in the page carries what the scripts need (titles, colours, figure lists).

## The frame loop

There is exactly one `requestAnimationFrame` loop (`src/core/loop.js`). Every animated module registers a task and is called once per frame with `(dt, time, realDt)`. `dt` and `time` stop while motion is paused; `realDt` keeps running so scrolling stays smooth. Because there is one loop, there is one switch for all decorative motion (`setMotionPaused` in `src/main.js`), used by the pause button and by `prefers-reduced-motion`.

## Scroll to flight

`src/core/scroll.js` turns the scroll position into a “flight progress” number that is anchored to the platforms: `0` when the hero is centred, `k` when platform `k` is centred, and linear in between. `src/scene/cameraPath.js` maps progress to a camera pose: a wide shot of the galaxy at `0`, a dive to the ring, a lap along the ring with station `k` at progress `k`, and a climb to a top-down view at the end. Scrolling is never intercepted; the loop only reads the position and eases toward it.

## The WebGL scene (`src/scene/`)

| File | Draws |
|---|---|
| `galaxy.js` | The spiral galaxy and distant stars as points with additive blending |
| `collider.js` | The ring of magnet segments (instanced) and the detector stations |
| `beams.js` | Two counter-rotating beams of particle bunches |
| `collisions.js` | The spray of curved tracks when a collision fires |
| `glyphs.js` | Drifting mathematical symbols |
| `index.js` | Renderer, bloom, resize, and the scene's public API |

`WebGLRenderer` is used, not `WebGPURenderer`, because the scene relies on `ShaderMaterial` and the post-processing composer.

## Robots (`src/robots/`)

Each file in `morphologies/` builds one body plan from three.js primitives and returns `{ group, update }`. `behaviours.js` holds pure functions that answer “where does this robot want to be at time t” (patrol the ring, surf a beam, orbit the galaxy, escort the camera, probe the platform in view). `fleet.js` assigns body plans and behaviours, flies each robot toward its target with a soft lag, turns robots toward the pointer and handles clicks (barrel roll).

## Backdrops (`src/sketches/`)

A sketch is one pure function, `draw(ctx, t, w, h, palette)`, that paints one frame. Sketches are schematic: they plot no data and show no numbers. `kit.js` holds the shared drawing helpers. `runner.js` allocates a canvas buffer only when a platform is near the viewport, frees it when far away, keeps the drawing out from under the text, and holds one still frame while motion is paused.

## Hologram viewer (`src/lightbox/`)

A native `<dialog>` opened with `showModal()`, so focus handling, Escape and the inert page behind come from the browser. Without JavaScript the button is a plain link to the first figure.

## Quality tiers and fallbacks

`src/core/quality.js` defines three tiers (`TIERS`) and picks one from what the device reports. A frame-time monitor lowers the tier when frames stay slow. `?quality=high|medium|low` pins a tier and switches the monitor off.

| Situation | What happens |
|---|---|
| No WebGL | The CSS starfield stays; platforms, backdrops and navigation work as usual |
| `prefers-reduced-motion` | The site starts paused: a still scene that follows scrolling |
| Tab in the background | `requestAnimationFrame` stops by itself |
| No JavaScript | The full text, links and figure links remain |

## Tests (`tests/`)

Content and provenance (`content`, `readme`, `render-html`), pure logic (`core`, `cameraPath`, `config`), smoke tests that draw every backdrop and update every robot for many frames (`sketches`, `robots`, `scene`), and the DOM modules under jsdom (`ui`, `lightbox`).
