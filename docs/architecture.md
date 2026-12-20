# Architecture

How the site is put together. File names are relative to the repository root. Numbers that tune the site (star counts, fleet sizes, pixel ratios) are not repeated here; they live in the files named.

## Layers

`index.html` stacks three layers, back to front:

| Layer | Element | What it is |
|---|---|---|
| Backdrop | `#space` | A fixed, full-screen WebGL canvas (three.js) on top of a CSS starfield. Decorative, hidden from assistive technology. |
| Page | `#flight` | The scrolling document: hero, the note about the artwork, twenty project `<article>`s, footer. All text is real HTML rendered at build time. |
| Heads-up display | `.hud` | Fixed controls: the ring map (navigation), the collision counter, the “About the art” button, the pause-motion button. |

Each platform additionally has one 2D canvas behind its text for the animated backdrop.

## The note about the artwork (`build/render-html.js`, `src/styles/artnote.css`)

The scene is imaginative futuristic art, and the page says so in two places: one line in the hero (`.hero__art`, a caption on a dark surface of its own), and a note with a legend (`#about-the-art`): what the ring, the robots and the platforms stand for, and what is real. Its words are in `content/microcopy.js`.

The note is a `<section popover>` in the served page, opened by three plain buttons with `popovertarget` (hero, heads-up display, footer) and closed by its own button, by Escape, by the button that opened it or by a click beside it. All of that is the browser's [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using); the site runs no script for it. Choices that follow from what the note is for:

- **Not modal, no dimming.** The art is the note's subject, so the page behind stays visible and usable (`::backdrop` is transparent). The hologram viewer, which shows a figure instead of the scene, is a modal `<dialog>`.
- **Right after the hero in the document**, where its first button is, so that a keyboard or screen-reader user who opens it there finds it next. (For a button elsewhere the browser moves the note into the focus order after that button.)
- **A named `<section>`, not an `<aside>`**: an `<aside>` inside `<main>` is a complementary landmark nested in another landmark, which the axe-core best-practice rules flag.
- **The pause button stays last in the heads-up display's controls** (`.hud__controls` is rendered at build time; `src/hud/hud.js` appends its button to it), so the order on screen is the tab order.
- **Browsers without popovers** (before 2024) show the note as an ordinary block after the hero, and the buttons, which would do nothing there, are hidden (`@supports not selector(:popover-open)`).

## Build time

`build/content-plugin.js` is a Vite plugin. It calls `build/load-content.js` (reads and checks everything in `content/`) and `build/render-html.js` (pure functions from content to HTML) and injects the result into `index.html` at four markers: the page, the heads-up display's controls, the ring map and the data for the scripts. Injected URLs are written with the base path, because Vite does not rewrite HTML it did not parse. A JSON “data island” in the page carries what the scripts need (titles, colours, figure lists).

## The frame loop

There is exactly one `requestAnimationFrame` loop (`src/core/loop.js`). Every animated module registers a task and is called once per frame with `(dt, time, realDt)`. `dt` and `time` stop while motion is paused; `realDt` keeps running so scrolling stays smooth. `dt` is capped at a tenth of a second, so nothing jumps after the tab was in the background; `realDt` is the whole frame however long it took, so the eased scroll position (the camera and the platforms' lean follow it) arrives equally fast at any frame rate. Because there is one loop, there is one switch for all decorative motion (`setMotionPaused` in `src/main.js`), used by the pause button and by `prefers-reduced-motion`.

## Scroll to flight

`src/core/scroll.js` turns the scroll position into a “flight progress” number that is anchored to the platforms: `0` when the hero is centred, `k` when platform `k` is centred, and linear in between. `src/scene/cameraPath.js` maps progress to a camera pose: a wide shot of the galaxy at `0`, a dive to the ring, a lap along the ring with station `k` at progress `k`, and a climb to a top-down view at the end. Scrolling is never intercepted; the loop only reads the position and eases toward it.

## Platform motion (`src/platforms/`)

`platforms.js` gives every platform near the viewport one pose per frame (`craftMotion`): a bob, a sink and a lean that grow with how fast the visitor is scrolling (the distance the eased progress still has to travel), and a small shift against the pointer. The pose is written as custom properties on the `<article>`, and `src/styles/motion.css` turns it into a single transform there. The hull parts (`.platform__rig`: keel, fins, thrusters, beacon) and the text panel (`.platform__deck`) are its children and have no transform of their own, so a platform always moves as one piece. For the sake of the text the pose is in whole pixels, and the lean is exactly zero at rest, at reading-speed scrolling and while motion is paused. In the one-column layout the stylesheet applies only part of the lean: a platform there is taller than the screen and turns about its own centre, so a full lean would slide its corners past the screen edge.

## The WebGL scene (`src/scene/`)

| File | Draws |
|---|---|
| `galaxy.js` | The spiral galaxy and distant stars as points with additive blending |
| `collider.js` | The ring of magnet segments (instanced) and the detector stations |
| `sitePlan.js` | No drawing: which magnet slots exist, which are still open, the timetable of the construction site and the path of a carried magnet (pure functions of time) |
| `magnets.js` | How one magnet is drawn, as a set of instanced copies; used by the ring and by the construction site, so both draw the same part |
| `construction.js` | The construction site: its magnets (in the rack, in flight, in place), scaffold hoops, slings, torch beams and sparks |
| `beams.js` | Two counter-rotating beams of particle bunches |
| `collisions.js` | The spray of curved tracks when a collision fires |
| `glyphs.js` | Drifting mathematical symbols |
| `index.js` | Renderer, bloom, resize, and the scene's public API |

`WebGLRenderer` is used, not `WebGPURenderer`, because the scene relies on `ShaderMaterial` and the post-processing composer.

### The construction site

The artwork shows robots building the collider, so one stretch of the ring is unfinished. `sitePlan.js` leaves six of the 168 magnet slots open (`SITE_SLOTS`), on the stretch between the last and the first station: the lap never flies through it, and it faces the camera in the hero, from the last platform and in the closing shot from above. `collider.js` skips those slots; `construction.js` owns their magnets.

`siteState(time)` is the timetable, a pure function of animation time: magnet `index` is in stage `deliver` (carried from the depot to above its slot), `lower` (let down into it) or `weld`, and after the last one the site is `done`. A magnet takes `CYCLE` (75 s). The clock starts with the first magnet already above its slot, so a visitor sees work at once. Because the state depends on nothing but the time, it never takes a magnet out again, it stands still when the animation is paused, and a reload starts it over. `carriedPoint(time)` is where the magnet in flight is; `weldTask()` says which joint a welder works on and whether its torch is lit.

The site and the robots meet in one small object, `crew`. The site creates it; the fleet (below) writes into it every frame where the carrier's claw is, where robots that haul a magnet have their hooks, and for each welder where it is, which point it welds and whether it has arrived. `src/scene/index.js` updates the site after the fleet, so the magnet hangs from the claw as it is in that frame, cable swing included, and is handed over to its slot while it is lowered (it ends exactly on the slot). Without a fleet the magnets follow `carriedPoint` and nothing is welded: the gap still closes on schedule.

Sparks are one pool of 96 points. Throwing a spark overwrites one entry (where, when, which way); its flight is computed in the vertex shader from the time uniform, as in `collisions.js`, so sparks cost no work per frame. Sparks are thrown only while animation time advances. The weld is drawn at the seam just outside the collars of the two magnets that meet (`SEAM`); at the collars' own radius its glow was hidden inside them.

## Robots (`src/robots/`)

Each file in `morphologies/` builds one body plan from three.js primitives and returns `{ group, update }`. `behaviours.js` holds pure functions that answer “where does this robot want to be at time t” (patrol the ring, surf a beam, orbit the galaxy, flock, escort the camera, probe the platform in view, carry the site's magnets, weld a joint). The flock is a fixed V formation on one shared path, not a simulation of flocking: a member's place depends only on the time and on its slot, so it can be tested and parked like every other behaviour (the comment on `flock()` says how that relates to [boids](https://www.red3d.com/cwr/boids/)). `fleet.js` assigns body plans and behaviours, flies each robot toward its target with a soft lag, turns robots toward the pointer and handles clicks (barrel roll).

Four robots have building jobs. `carry` follows `carriedPoint` of the site plan, raised by the length of the cable and slings, so the blimp's hook ends on the magnet; the blimp is kept level (`level` in the roster), since its load hangs straight down. `weld` hovers at the joint that `weldTask` names: the brittle star follows the site's timetable, the squid (`roam`) picks joints of the finished ring a little ahead of the camera and never one next to an open slot or under a detector. The jellyfish keeps its escort behaviour and has `cargo` set: a magnet is slung under it. `crew.js` writes the report the construction site draws from (previous section). The roster is in priority order and the carrier, the site's welder and the hauler are among its first six, so the lowest quality tier shows the building too.

The building is paid for out of the draw calls the fleet cost before it. three.js issues one draw call per visible mesh, and [fewer draw calls render faster](https://threejs.org/docs/#api/en/objects/InstancedMesh). So the blimp's fixed parts are merged into one mesh per material ([`mergeGeometries`](https://threejs.org/docs/#examples/en/utils/BufferGeometryUtils.mergeGeometries): ten draw calls instead of eighteen), and the sixth place of the roster goes to the cube swarm, the cheapest body. A test holds every tier to it: robots and construction site together cost no more draw calls than the robots alone did before. This is a guard, not a measured gain: the frame counts could not tell the version with fourteen more draw calls from the one without. Both measurements are in the [review](../reports/reviews/2026-12-20-robots-build-the-collider.md#what-it-costs).

## Backdrops (`src/sketches/`)

A sketch is one pure function, `draw(ctx, t, w, h, palette)`, that paints one frame. Sketches are schematic: they plot no data and show no numbers. `kit.js` holds the shared drawing helpers. `runner.js` allocates a canvas buffer only when a platform is near the viewport, frees it when far away, keeps the drawing out from under the text, and holds one still frame while motion is paused.

## Hologram viewer (`src/lightbox/`)

A native `<dialog>` opened with `showModal()`, so focus handling, Escape and the inert page behind come from the browser. Without JavaScript the button is a plain link to the first figure. When the figure changes, a visually hidden live region says which one is shown (“Figure 2 of 2: …”); the visible caption is hidden from screen readers because it repeats the image's alt text.

## Text over the open scene (`src/styles/tokens.css`, `hero.css`)

The hero's lines and the footer have nothing behind them but the 3D scene, which puts the galaxy's bright core, the collider's ring and passing robots there. Three things keep that text readable whatever is drawn behind it:

- A dark rim two pixels wide around the letters that fades out into a halo (`--halo`, on the hero's eyebrow, tagline, lead line and scroll cue and on the footer's links): the text's own shadow in the page colour, unblurred and moved in sixteen directions, drawn twice, then three blurred shadows. A letter is read against the rim. An outline and a halo are the two means [W3C technique G18](https://www.w3.org/WAI/WCAG22/Techniques/general/G18) names for text over a picture.
- A see-through dark shade with a soft edge behind the hero's tagline, lead line and scroll cue (`.hero::before`, `--shade`), which dims the scene around those lines ([Nielsen Norman Group, text over images](https://www.nngroup.com/articles/text-over-images/)).
- The footer note sits on a dark pill of its own. So do the hero's line about the artwork, the buttons that open its note and the buttons of the heads-up display: a surface costs nothing per frame, while the rim's many shadows do where a browser draws the page without a graphics card (`reports/reviews/2026-12-19-hero-legibility.md`).

The hero's title has none of these: it is large and bright enough without. The scene itself is not changed for the text. `npm run check:browsers` measures the result at five screen sizes, and `npm run compare:text-protection` measures it next to the alternatives (`results/README.md`).

## Quality tiers and fallbacks

`src/core/quality.js` defines three tiers (`TIERS`) and picks one from what the device reports. A frame-time monitor lowers the tier when frames stay slow: it collects frames over windows of time (not a number of frames, which on a slow device would take many seconds), compares the median frame of each window with a budget, and steps down after two slow windows in a row. Frames longer than a background tab's pause are ignored. `?quality=high|medium|low` pins a tier and switches the monitor off; `?stats` loads a small readout (`src/hud/stats.js`) of the tier in use and the frame times.

Three things keep the page's main thread cheap, each found or checked by measuring a phone-sized page with a slowed-down processor (`results/README.md`):

- Looping CSS animations (thruster flames, beacons, the title's letters) run only on the hero and on platforms near the viewport (`.is-near`, set by `src/platforms/platforms.js`). A running animation is ticked every frame wherever its element is.
- The custom properties that carry the platform motion are registered with `@property` as not inherited, so changing one restyles one element instead of everything inside the platform.
- A platform near the viewport gets a layer of its own (`will-change: transform`), so a change of its pose moves a finished picture instead of painting the platform again. `npm run measure:platform-layer` switches the layer off and on in turn and counts the frames drawn.

In the 3D scene, see-through double-sided materials that only add light are drawn in one pass (`forceSinglePass`); three.js otherwise draws them twice and looks their shader program up again each time.

| Situation | What happens |
|---|---|
| No WebGL | The CSS starfield stays; platforms, backdrops and navigation work as usual |
| `prefers-reduced-motion` | The site starts paused: a still scene that follows scrolling |
| Tab in the background | `requestAnimationFrame` stops by itself |
| No JavaScript | The full text, links and figure links remain |

## Tests (`tests/`)

Content and provenance (`content`, `readme`, `render-html`), pure logic (`core`, `cameraPath`, `config`), smoke tests that draw every backdrop and update every robot for many frames (`sketches`, `robots`, `scene`), and the DOM modules under jsdom (`ui`, `lightbox`).

## Checks in real browsers (`scripts/`, `results/`)

The tests above run without a browser (one of them, `contrast`, pins down the arithmetic of the contrast check below). The scripts below check the running site and write their raw results into `results/`:

| Script | What it does |
|---|---|
| `check-browsers.mjs` | Chromium, Firefox and WebKit through Playwright: console and network problems, every platform arriving with a drawn backdrop, each platform flying as one piece during a fling (hull and deck without a transform of their own, level afterwards, deck on the screen), the hologram viewer and the note about the artwork from the keyboard, a phone-sized screen, frame times; in Chromium also the axe-core rules, the accessibility tree, and text contrast measured from photos: the text on the platforms, in the viewer and in the note once, the text over the open scene (hero, heads-up display, footer) on the highest quality tier at five screen sizes and five moments each, and once more over pure white |
| `contrast.mjs` | The arithmetic of that contrast measurement, as pure functions with tests (`tests/contrast.test.js`): where the letters are, from a photo with the text black and one with it white, and the contrast against the pixels immediately next to them, which is the test procedure of [W3C technique G18](https://www.w3.org/WAI/WCAG22/Techniques/general/G18) |
| `contrast-photos.mjs` | The photos that arithmetic needs: pauses the site's motion with its own button and photographs each text with its letters black, white and transparent, taking the photos again if anything moved in between |
| `compare-text-protection.mjs` | The same measurement of the hero's lines for the site as it is and for other ways of protecting text over the scene (none, a soft halo, four strengths of shade, a thinner rim, the rim without the shade), each on the same paused moments, so the choice in `src/styles/tokens.css` and `hero.css` can be checked again |
| `measure-slow-devices.mjs` | Frame times with the integrated graphics, with software rendering, and at phone size with the processor slowed down |
| `measure-in-turn.mjs` | Frames drawn by two variants of the site measured alternately, so that other load on the machine falls on both alike, in the phone-sized and software-rendering situations (Chromium) and in Firefox and WebKit without a window: the platforms' layer off and on (`measure:platform-layer`), or two built copies of the site (`measure:builds`) |
| `check-screen-reader.mjs` | Runs NVDA silently and writes down what it says while the script tabs through the page |
| `report-checks.mjs` | Writes `results/README.md`, the tables that the README and the reviews refer to |
