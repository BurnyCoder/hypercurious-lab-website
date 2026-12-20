# Hypercurious Lab website

The website of **Hypercurious Lab** (“Studying the science of AI”): twenty research projects, each on its own flying platform, orbiting a particle collider the size of a galaxy. The scene is imaginative futuristic art: it imagines future embodied AI systems doing fundamental physics research, and the page says so.

**Live site: <https://burnycoder.github.io/hypercurious-lab-website/>**

[![The hero: the lab's name floating over a spiral galaxy that is encircled by a glowing collider ring, with flying robots](docs/images/hero.webp)](https://burnycoder.github.io/hypercurious-lab-website/)

| A project platform | The same on a phone |
|---|---|
| ![Platform 3: the project text on the left, an animated ring of seven clusters on the right, the collider behind](docs/images/platform-topology.webp) | <img src="docs/images/phone-platform.webp" alt="Platform 3 on a phone: the animated backdrop above the text" width="260"> |

| Another platform, text on the right | A “project hologram”: a real figure from the project's repository |
|---|---|
| ![Platform 12 with a chain of three judges drawn beside the text](docs/images/platform-verifier.webp) | ![The hologram viewer showing an architecture diagram with its caption and a link to the source file](docs/images/hologram.webp) |

| The note that says what the artwork shows | Robots building the collider |
|---|---|
| ![The hero with the note about the artwork open in the lower left corner: a short introduction and a legend for the ring, the flying robots, the flying platforms and what is real](docs/images/art-note.webp) | ![The construction site seen from the last platform: four new magnets in the ring, a robot welding the fourth with a bright glow at the joint, two open slots under scaffold hoops, two spare magnets in a rack beside the ring and a blimp with a claw above it](docs/images/construction-site.webp) |

These pictures are screenshots of the real page, made by `npm run capture:screenshots`. For the picture of the construction site the page's text is hidden, because the platform's panel covers most of the scene there, and the scene is brought to 250 seconds of animation time, when four of the six magnets are in.

## What it is

**In plain words.** One long page. Scrolling flies a camera along a ring-shaped particle accelerator that surrounds a galaxy. Along the way you pass twenty platforms; each one carries the description of one research project, a small looping animation that sketches the idea of the project, and buttons that lead to its code, its live demo and its real figures. Robots of twelve different shapes fly around; they look at the pointer and do a barrel roll when clicked. One stretch of the ring is still being built: a robot carries the last magnets over from a depot and lowers them in, and another welds them into place.

**What the scene means.** Everything that moves behind the text is imaginative futuristic art. It imagines a future in which embodied AI systems do fundamental physics research: the ring is a particle collider the size of a galaxy, built around the galaxy in the background; the flying robots are AI robots of many different morphologies (body shapes), and they are the ones building it (one stretch of the ring is still open, and robots carry magnet segments to it and weld them in); each flying platform carries one of the lab's projects. The projects, their texts, links and figures are real; the scene, its collision counter and the detector pings are part of the art. The page tells its visitors the same: one line in the hero, and an “About the art” button (in the hero, in the bar at the top and in the footer) that opens a note with this legend.

**In technical terms.** A static single page built with [Vite](https://vite.dev/). All text is rendered into `index.html` at build time, so it is real, selectable, indexable HTML that works without JavaScript. On top of that, three optional layers are added in the browser:

1. a fixed [three.js](https://threejs.org/) WebGL scene (galaxy particles, instanced collider ring with a construction site, counter-rotating beams, collision sprays, robot fleet, bloom) whose camera follows the scroll position;
2. the platforms themselves: HTML and CSS craft that fly in, bob and lean into the scroll, each as one piece (deck, keel, fins and thrusters together);
3. one 2D canvas per platform that draws a schematic animation of the project.

## Features

- **Scroll-driven flight** along the collider, with native scrolling (nothing is hijacked) and a ring-shaped map that shows where you are and jumps to any platform.
- **Twenty platforms**, alternating left and right, each in its own colour, each with a hand-coded animated backdrop.
- **Project holograms**: figures taken from each project's repository at a pinned commit, shown unmodified with the caption the repository gives them and a link to the source file.
- **A fleet of twelve robot body plans** (jellyfish, manta, serpent, armillary gyro, dragonfly, squid, maple-seed monocopter, tensegrity, origami crane, brittle star, blimp with a claw, reconfiguring cube swarm), built from primitives in code. No downloaded models. They patrol the ring, surf a beam, orbit the galaxy, escort the visitor, scan the platform in view and build the collider (next point); three origami cranes fly as a flock, in a V.
- **A collider that is still being built**: six magnet slots between the last and the first platform are open, with scaffold hoops around the bare beam pipe and a depot of spare magnets beside it. The blimp fetches one magnet after another and lowers it into its slot, the brittle star welds each one in with sparks, the squid welds joints of the finished ring ahead of the camera, and the jellyfish hauls a magnet along beside the visitor. One magnet takes 75 seconds of animation time, so the gap closes after about seven minutes; a reload opens it again. While motion is paused the site is a still picture of work in progress.
- **The artwork explained on the page**: a line in the hero says that the scene is imaginative futuristic art, and a note says what the ring, the robots and the platforms stand for and what is real. The note is a [popover](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API) in the served page, opened by plain buttons, so it needs no script; it does not dim the page, because the art is its subject.
- **Text you can trust**: the owner's text is shown as supplied, with typos fixed and nothing else changed; every fix is listed in one file, and tests compare the page against the original.
- **Fallbacks**: three quality tiers chosen per device (and lowered automatically if frames get slow), a pause-motion button, a still scene for visitors who prefer reduced motion, and a CSS starfield when WebGL is unavailable.
- **Usable without sight or a mouse**: landmarks, headings and named links throughout; the hologram viewer and the pause button say what they did; checked with automated rules and with a screen reader (see [Checked, and not checked](#checked-and-not-checked)).

## How it fits together

```mermaid
flowchart LR
  subgraph build["Build time (Node)"]
    source["content/source.md<br/>owner's text, as supplied"] --> load["build/load-content.js"]
    fixes["content/corrections.js<br/>list of typo fixes"] --> load
    meta["content/projects.js<br/>links, colours, figure paths"] --> load
    topups["content/topups.js<br/>exact README quotes"] --> load
    figures["content/figures.json<br/>figure manifest"] --> load
    load --> render["build/render-html.js"] --> html["index.html<br/>all text as real HTML"]
  end
  subgraph browser["In the browser"]
    html --> main["src/main.js"]
    main --> quality["core/quality.js<br/>quality tier"]
    main --> loop["core/loop.js<br/>the one frame loop"]
    loop --> scroll["core/scroll.js<br/>scroll → flight progress"]
    scroll --> scene["scene/*<br/>galaxy, collider, beams, collisions"]
    scroll --> hud["hud/hud.js<br/>ring map, counter, pause"]
    loop --> robots["robots/*<br/>fleet of 12 body plans"]
    loop --> platforms["platforms/platforms.js<br/>fly-in, bob, lean in flight"]
    loop --> sketches["sketches/*<br/>20 animated backdrops"]
    main --> lightbox["lightbox/lightbox.js<br/>hologram viewer"]
  end
```

**What happens when the page opens**

1. The browser shows `index.html`: hero, twenty project articles, navigation. Everything readable is already there.
2. `src/main.js` picks a quality tier from what the device reports (screen width, pointer type, CPU cores, memory).
3. The 3D code is loaded with a dynamic import. If WebGL starts, the galaxy fades in and replaces the CSS starfield; if not, the starfield stays.
4. One `requestAnimationFrame` loop runs everything. Each frame it reads the scroll position, turns it into a “flight progress” number, and passes that to the camera, the ring map, the platforms, the robots and the backdrops.
5. When a platform takes focus, the collider fires a collision in that platform's colour.
6. Backdrop canvases are only allocated near the viewport and released when far away.
7. A click on “Project hologram” opens a native `<dialog>` with the project's figures.

More detail: [docs/architecture.md](docs/architecture.md).

## Where the words and pictures come from

| What is shown | Where it comes from | What guarantees it |
|---|---|---|
| Hero lines and project descriptions | [`content/source.md`](content/source.md), the owner's text exactly as supplied | `tests/content.test.js` checks that parsing loses no characters and that undoing the fixes gives back the source; `tests/render-html.test.js` checks that the rendered and the built page contain exactly that text, in order |
| Typo fixes | [`content/corrections.js`](content/corrections.js): one `from → to` entry per fix | each `from` must occur exactly once in the source, so a stale entry fails the tests |
| “From the README” paragraphs under the shorter descriptions | exact quotes of each project's README ([`content/topups.js`](content/topups.js)), saved at a pinned commit in [`content/snapshots/`](content/snapshots/) | `tests/readme.test.js` checks every quote against its snapshot and the snapshot's fingerprint |
| Hologram figures and their captions | image files of each repository at the same pinned commit; captions are the README's own alt text | `tests/readme.test.js` checks sources, commits and captions |
| Labels, playful one-liners and the note about the artwork | [`content/microcopy.js`](content/microcopy.js) | kept apart from the owner's text; never states anything about results. The note is worded from the owner's explanation of the artwork, and `tests/render-html.test.js` checks that it is on the page, outside the owner's text |
| Animated backdrops | hand-coded in [`src/sketches/`](src/sketches/) | schematic only: they plot no data and show no numbers |

Results quoted from a README are quoted as that README states them, including negative results and caveats.

How to change text, add a project or refresh the README material: [docs/content-pipeline.md](docs/content-pipeline.md).

## Getting started

Requires [Node.js](https://nodejs.org/) 24 (see `.nvmrc`).

```bash
git clone https://github.com/BurnyCoder/hypercurious-lab-website.git
cd hypercurious-lab-website
npm ci
npm run dev        # http://localhost:5173/hypercurious-lab-website/
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server with live reload (editing `content/source.md` reloads the page too) |
| `npm test` | All tests: content and provenance checks, unit tests, smoke tests of every backdrop and robot |
| `npm run build` | Static site in `dist/` |
| `npm run preview` | Serves `dist/` locally |
| `npm run fetch:snapshots` | Saves each project's README at its current commit (needs the [GitHub CLI](https://cli.github.com/), signed in) |
| `npm run fetch:figures` | Downloads the listed figures at the pinned commits and converts them to WebP |
| `npm run capture:screenshots` | Re-takes the README screenshots and the link-preview card and prints frame times (needs Chrome and a running `npm run dev`) |
| `npm run check:browsers` | Loads the site in Chromium, Firefox and WebKit (the engine of Safari) with [Playwright](https://playwright.dev/), checks every platform, that each one flies as one piece (thrusters under the deck), the hologram viewer and the note about the artwork from the keyboard, and a phone-sized screen, runs the [axe-core](https://github.com/dequelabs/axe-core) accessibility rules and measures text contrast. Once: `npx playwright install chromium firefox webkit`. Add `-- --headed` for visible windows, whose frame times use the real graphics hardware, and a site address (`-- https://burnycoder.github.io/hypercurious-lab-website/`) to check the published site instead of the dev server |
| `npm run compare:text-protection` | Measures the contrast of the hero's lines for the site as it is and for other ways of protecting text over the scene (no protection, a soft halo, four strengths of shade, a thinner rim, the rim without the shade), each on the same paused moments of the scene. About twenty minutes, no window |
| `npm run measure:slow-devices` | Frame times on integrated graphics, with software rendering, and at phone size with the processor slowed down |
| `npm run measure:platform-layer` | Frames drawn with and without the layer each platform near the screen gets, measured in turn in the slow situations of the command above |
| `npm run measure:builds -- before=<folder> after=<folder>` | The same in-turn measurement for two built copies of the site (two `dist` folders), to tell whether a change made it slower whatever else the machine is doing: the phone-sized and software-rendering situations in Chromium, and Firefox and WebKit without a window. Add `as=<name>` to keep the comparison under a name of its own instead of replacing the last one, and `only=<text>` to measure only the situations whose name contains the text |
| `npm run check:screen-reader` | Windows only: runs the [NVDA](https://www.nvaccess.org/) screen reader silently against the site and writes down what it says (set `NVDA_PATH` to a folder that holds `nvda.exe`; a portable copy is enough) |
| `npm run report:checks` | Turns the results of the six commands above into [results/README.md](results/README.md) |

**Useful while looking at the site**

- `?quality=high`, `?quality=medium` or `?quality=low` in the address pins a quality tier.
- `?stats` in the address shows a small readout of the quality tier in use and how long frames take. This is the way to measure a real phone: open the site with `?stats` on it and read the numbers.
- The “Pause motion” button stops all decorative motion; scrolling still works.

## Deployment

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): install, test, build, publish `dist/` to GitHub Pages. Pull requests run the same test and build without publishing. The site is served from `/hypercurious-lab-website/`, which is why the base path is set in `vite.config.js` and checked by `tests/config.test.js`.

## Technologies

| Technology | Used for |
|---|---|
| [Vite](https://vite.dev/) | Development server, build, and the build-time content plugin |
| [three.js](https://threejs.org/) | The WebGL scene: galaxy, collider, beams, collisions, robots, bloom |
| Canvas 2D | The twenty animated backdrops |
| HTML and CSS | Platforms, heads-up display, hologram viewer (`<dialog>`), note about the artwork (`popover`), fallback starfield |
| [Vitest](https://vitest.dev/) with [jsdom](https://github.com/jsdom/jsdom) | Tests |
| [Fontsource](https://fontsource.org/) | Self-hosted fonts: Unbounded, Atkinson Hyperlegible Next, JetBrains Mono |
| [sharp](https://sharp.pixelplumbing.com/) | Converting figures and screenshots (scripts only, not part of the site) |
| [Playwright](https://playwright.dev/) and [axe-core](https://github.com/dequelabs/axe-core) | The browser, accessibility and speed checks (scripts only) |
| GitHub Actions and GitHub Pages | Test, build and hosting |

## Project layout

```
index.html              shell; the content is injected at build time
content/                the owner's text, the list of fixes, per-project data, README quotes and snapshots
build/                  content loading and HTML rendering (pure functions) and the Vite plugin
src/main.js             entry: starts each layer in its own phase
src/core/               frame loop, scroll tracking, quality tiers, colour helpers
src/scene/              galaxy, collider ring and its construction site, beams, collisions, camera path
src/robots/             twelve body plans, behaviours, the fleet, the building crew's report to the site
src/platforms/          platform motion
src/sketches/           the twenty backdrops, their shared drawing kit and runner
src/hud/                ring map, collision counter, pause button, optional speed readout (?stats); the "About the art" button beside the pause button is plain HTML
src/lightbox/           hologram viewer
src/styles/             CSS
scripts/                README snapshots, figures, screenshots, and the browser, accessibility and speed checks
tests/                  tests
docs/                   architecture and content notes, README images
results/                raw results of the checks, and a readable summary of them (results/README.md)
reports/plan.md         the plan the site was built from
reports/progress.md     what is done, where it landed, what is open
reports/reviews/        reviews of the site against its own claims and against the plan
```

## Sources this builds on

- Galaxy made of points with additive blending: the technique taught in [Three.js Journey, “Animated Galaxy”](https://threejs-journey.com/lessons/animated-galaxy).
- Glow: the bloom pass from the [three.js post-processing example](https://threejs.org/examples/#webgl_postprocessing_unreal_bloom).
- The look of the collider and of the collision sprays follows how CERN describes the [Large Hadron Collider](https://home.cern/science/accelerators/large-hadron-collider) and [how a detector works](https://home.cern/science/experiments/how-detector-works). It is decoration, not a physics simulation. The ring as a chain of magnets, some that bend the beam and some that focus it, is from the first of these pages; how the robots carry the magnets and weld them in is imagined, not taken from a source.
- Colours are defined in OKLCH ([Björn Ottosson's Oklab](https://bottosson.github.io/posts/oklab/)).
- Deployment follows [Vite's guide for GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages).

Further sources are cited in comments next to the code that uses them.

## Checked, and not checked

The reviews are in [reports/reviews/](reports/reviews/); every measurement behind this section is in [results/README.md](results/README.md), which a script writes from the raw results.

- Checked: every outbound link resolves; the site in three browser engines on Windows (Chromium, Firefox, and WebKit, the engine of Safari), on a desktop-sized and a phone-sized screen; that each platform flies as one piece during a fast scroll in all three (the thrusters stay under the deck, and the platform is level again afterwards); keyboard use of the hologram viewer and of the note about the artwork, in all three; pause and reduced-motion behaviour; the medium and low tiers; the page without WebGL; the axe-core accessibility rules in four states of the page; text contrast measured from pixels, against what is drawn right next to the letters: the text on the platforms, in the viewer and in the note about the artwork, and the text that floats over the open scene (hero, heads-up display and footer) at five screen sizes and five moments each, and over a pure white backdrop; what the NVDA screen reader says while tabbing through the page and using the pause button and the hologram viewer; frame times on a dedicated graphics card, on integrated graphics, with software rendering, and at phone size with the processor slowed down; the frames drawn before and after the change that made the platforms fly as one piece, before and after the one that put a dark rim around the hero's text, and before and after the robots began to build the collider, measured in turn (the rim costs frames at the hero where Firefox and WebKit draw the page without a graphics card; the building costs frames at the hero where Chromium draws without one, and on a phone-sized page with the processor slowed six times; see the [to-do list](#to-do)).
- Not checked, because it cannot be done from the development machine: a real phone (the slowed-down processor still draws with a laptop's graphics; use `?stats` on the phone); Safari itself on Apple hardware (WebKit for Windows has no graphics acceleration, so its frame times say nothing about Safari); a person listening to a screen reader (the NVDA result is a text transcript, its reading keys were not used, and VoiceOver, TalkBack and JAWS were not tried).
- Not checked again since: the NVDA transcript is from 7 December and predates the note about the artwork. The script now opens and closes the note, so the next run records it; what the browser hands a screen reader for the open note is in [results/aria-snapshot-art-note.yml](results/aria-snapshot-art-note.yml).

## To do

- [ ] Open the site with `?stats` on a real phone and note the tier and the frame times; adjust the tiers if needed.
- [ ] Try it in Safari on a Mac or an iPhone.
- [ ] Draw the dark rim around the hero's text more cheaply. Where Firefox and WebKit draw the page without a graphics card, the rim's many shadows cost frames at the hero ([results](results/README.md#two-builds-in-turn), [review](reports/reviews/2026-12-19-hero-legibility.md#what-it-costs)); with a graphics card they cost none that was measured.
- [ ] Find what makes the building cost frames in the opening shot where no graphics card draws the scene, and on a phone-sized page with the processor slowed six times. Fewer draw calls did not change it, and switching single parts off showed none that stands out ([results](results/README.md#two-builds-in-turn), [review](reports/reviews/2026-12-20-robots-build-the-collider.md#what-it-costs)).
- [ ] Ask someone who uses a screen reader every day to try it (and try VoiceOver and TalkBack).
- [ ] Take the NVDA transcript again (`npm run check:screen-reader`), so that it includes the note about the artwork.
- [ ] Choose a licence for the repository (of the twenty project repositories, some use MIT, some Apache-2.0 and some none).
- [ ] Refresh the README snapshots and figures when the projects change (`npm run fetch:snapshots`, then review `content/topups.js`, then `npm run fetch:figures`).
