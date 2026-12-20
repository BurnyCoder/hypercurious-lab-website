# Hypercurious Lab website — plan

> The plan the site was built from, as the owner approved it before work began; it is kept unchanged. What was built, and where the result departs from this plan, is in [progress.md](progress.md) and in the [audit of the site against this plan](reviews/2026-12-07-plan-audit.md).

## Context

`C:\Users\Happy\Documents\projects\hypercurious-lab-website` is empty (no git repo). The goal is a public showcase site for Hypercurious Lab: unique, whimsical, futuristic, everything floating in space, a galaxy-sized particle collider animating in the background, each of the 20 projects on its own futuristic flying platform with a visualization of its architecture or result behind the text, and the supplied text written as given with typos fixed.

Decisions already made with you:

| Topic | Decision |
|---|---|
| Backdrops | Hybrid: a hand-coded looping animation per project behind the text, plus the real figure(s) from the repo opening as a "hologram" on click |
| Navigation | Scroll-driven flight: normal page scroll flies the camera along the collider; text stays real HTML |
| Extra copy | Whimsical microcopy allowed (never claims about results). Since 2026-12-20 it also holds a line in the hero and a note that say the scene is imaginative futuristic art and what it shows, worded from the owner's explanation ([progress.md](progress.md)) |
| Publishing | Public repo `hypercurious-lab-website` on your GitHub account, deployed to GitHub Pages by a GitHub Actions workflow |
| Text length | Short entries are topped up with text taken from each repo's README so all 20 have similar length and content types |

What the repo survey found (read remotely with `gh api`, nothing cloned):

- All 20 repos are public. 17 have a GitHub Pages site (`https://burnycoder.github.io/<repo>/`); the fact-checker evaluator, Jarvis and agents-md repos do not.
- Almost every figure has a white background, so figures are shown unmodified inside the hologram viewer rather than blended into the dark page (no recolouring of plots).
- Two repos have no images at all (`agents-md`, `quantum-gravity-bench`): those platforms get the animated backdrop only, no hologram button.
- Two repos were renamed. Per your instruction the site links to the new names; the visible titles stay as you wrote them:
  - `jarvis-waifu-supervisor` → `https://github.com/BurnyCoder/deep-work-jarvis-waifu-supervisor`
  - `agents-md` → `https://github.com/BurnyCoder/ai-ml-scientist-researcher-agents-md`

## Experience

Three stacked layers:

1. **Galaxy collider (fixed WebGL canvas, Three.js).** A spiral galaxy of additive star points; a collider ring that encircles the whole galaxy, built from instanced magnet segments; two counter-rotating beams of particle bunches; four detector stations where collisions throw out sprays of curved tracks like an event display. Scrolling moves the camera along a spline: wide establishing shot in the hero, then a flight along the ring. A collision fires in the current project's colour each time a new platform takes focus. Bloom on capable devices only.
2. **Platforms (real HTML).** A hero ("Hypercurious Lab", `Studying the science of AI`, `Led by AI researcher Libor "Burny" Burian https://burnyverse.com/` as a link; the owner reworded that line on 2026-12-18 to `Founded by AI researcher Libor Burian, also known as Burny`, with the same link; since 2026-12-19 the hero's lines over the scene carry a dark rim and halo, with a soft shade behind the lower ones, because they measured under the contrast minimum where the galaxy's core is behind them, see the [review of that day](reviews/2026-12-19-hero-legibility.md)), then 20 `<article>` platforms in your order, alternating left/right at different depths. Each hull is CSS + inline SVG: chamfered deck, glowing rim in the project's hue, fins, thrusters with flickering plasma, a blinking beacon, an ID plate. Platforms fly in from deep space, bob with their own phase, lean slightly with scroll speed and shift a little against the pointer, always as one piece (deck and hull together). Each carries: number, title linking to GitHub, your verbatim text, the README top-up, and buttons (GitHub, live site when one exists, hologram when figures exist).
3. **Backdrops (one 2D canvas per platform).** The per-project animation, behind the text under a legibility scrim. Schematic only: no plotted data, no numbers.

**Robot fleet (in the WebGL scene).** Flying AI robots of exotic, deliberately different morphologies, each built procedurally from three.js primitives (no downloaded models), each with a glowing "brain" core and an eye, tinted from the site palette. Twelve body plans:

| Body plan | How it moves |
|---|---|
| Jellyfish drone | Pulsing bell, trailing cable tentacles that undulate |
| Manta glider | Slow wing-membrane flaps, banking turns |
| Segmented serpent | Chain of segments slithering along a spline |
| Armillary gyro-bot | Nested rings spinning on different axes around an eye |
| Dragonfly ornithopter | Four blurred wings, darting hover-and-dash |
| Squid thruster-bot | Jet pulses, arms streaming behind |
| Maple-seed monocopter | Single blade, autorotating spin |
| Tensegrity polyhedron | Rods and cables, tumbling and squashing |
| Origami crane | Folding paper wings |
| Brittle-star spinner | Five jointed arms cartwheeling |
| Blimp with a dangling claw | Drifts, carries a math glyph as cargo |
| Reconfiguring cube swarm | Small cubes that reassemble into new shapes (instanced) |

Behaviours: patrol the collider ring, surf a beam, orbit the galaxy, flock as a swarm, and visit the platform in focus (a robot flies to the platform's edge using its on-screen position and scans it with a light beam). Since 2026-12-20 four robots also build the collider, after the owner said that this is what the robots are there for: six magnet slots of the ring are left open as a construction site, the blimp carries the last magnets from a depot into them, the brittle star welds them in, the squid welds joints of the finished ring and the jellyfish hauls a magnet along ([progress.md](progress.md), [review](reviews/2026-12-20-robots-build-the-collider.md)). Robots turn to look at the pointer; clicking one makes it barrel-roll. They fly in the gaps around and behind platforms, since the WebGL canvas sits behind the HTML. Fleet size follows the quality tier (about 14 on desktop, 6 on phones, a few parked and still under reduced motion).

Extras: a HUD "ring map" (a miniature collider with 20 dots that tracks scroll position and jumps on click); a hologram lightbox that projects the real repo figure with its caption and a link to its source file; whimsy such as drifting math-glyph asteroids, a small probe that scans the platform in view, a "collisions observed" counter and occasional "curiosity boson detected" pings.

Fallbacks: `prefers-reduced-motion` renders one static frame and stops bobbing; no WebGL falls back to a CSS starfield; everything pauses when the tab is hidden; quality steps down automatically if frames get slow.

## Content rules

- `content/source.md` holds your text exactly as sent, for reference. The site shows that text with typos fixed, and nothing else changed: no rewording, no changed facts.
- Every fix is one entry in `content/corrections.js` (`from` → `to`), so each deviation from your original is listed and reviewable. Scope: spelling, capitalisation of names and acronyms, missing articles, hyphens and apostrophes, missing end punctuation. Proposed fixes:

  | Where | From | To |
  |---|---|---|
  | Hero | `Lead by AI researcher` | `Led by AI researcher` (in place until 2026-12-18, when the owner reworded the line; the hero has no fix since) |
  | 2, 3 | `GoodFire’s` | `Goodfire’s` |
  | 4 | `Training a fact into LLM and see when` | `Training a fact into an LLM and seeing when` |
  | 4 | `TLR` | `TRL` (only if the repo confirms the library is TRL) |
  | 5 | `RL has potential to` | `RL has the potential to` |
  | 6 | `using AI-powered productivity monitor` | `using an AI-powered productivity monitor` |
  | 8 | `End to end` / `HugginFace` / `double checked` | `End-to-end` / `HuggingFace` / `double-checked` |
  | 9 | `Fact check it from` | `Fact-check it from` |
  | 10, 11 | no final full stop | full stop added |
  | 16 | `Can LLM judge reward` | `Can an LLM judge reward` |
  | 18 | `solving Riemann hypothesis` | `solving the Riemann hypothesis` |
  | Titles | `llms` / `llm` / `ai` / `alphaxiv` | `LLMs` / `LLM` / `AI` / `alphaXiv` |
  | Titles | `trackmania like` / `Occams razor` / `multi agentic good faith` / `Agents md` | `Trackmania-like` / `Occam's razor` / `multi-agentic good-faith` / `AGENTS.md` |
- `content/projects.js` holds, per project: slug, title, repo URL (yours, except the two renamed repos, which use their current names), your text split into paragraphs, optional `more` items, Pages URL, figure list.
- **README top-ups (`more`).** Target band about 120–200 words per platform. Entries already in the band (1, 2, 5, and others near it) are left alone. Shorter ones gain sentences from the repo README until they cover the same content types your long entries have: why it matters → the question → what is done → what was found → tools. Rules:
  - Text is taken from the README, verbatim where it stands alone; only trimming, joining and markdown stripping are allowed.
  - Results are reported as the README reports them, negative ones included (for example `confirmation_failed`, `0 accepted`, "a third judge did not help").
  - Each item stores `text`, the exact supporting README `quote`, and `{repo, path, commit SHA}`. README snapshots at those SHAs are saved in `content/snapshots/`.
  - Your text always comes first and is changed only by the listed typo fixes.
- Microcopy I write is limited to labels and playful non-factual touches.

## Per-project backdrops and hologram figures

Figure paths are candidates from the survey (chosen from README alt text). Each is opened and checked before use; captions come from the README's own caption.

| # | Project | Animated backdrop | Hologram figures (repo path) |
|---|---|---|---|
| 1 | Verifiable mech interp | Residues on a clock circle → explanation card → weights-blind agent builds a twin network; original and rebuilt nets side by side with a KL arrow and a hidden-state bridge | `reports/figures/architecture.png`, `reports/figures/ladder_T0.png` |
| 2 | Geometry of math | Lattice magma → semigroup → monoid → group → abelian group, parallel axiom arrows | `reports/figures/architecture.png`, `reports/figures/hero.png` |
| 3 | Topology | Ring of seven weekday clusters; balls grow until the loop closes; a pointer winds once round the hole | `docs/figures/fig_pipeline.png`, `docs/figures/fig_highlights.png` |
| 4 | Training facts | Frozen model column with a small LoRA side branch; the fact lights up, the near-name is turned away | `docs/assets/overview-card.svg`, `docs/assets/results-overview.svg` |
| 5 | RL locomotion steering | Top-down walker whose trail bends sideways when a vector is added to a hidden-layer bar, beside a straight baseline trail | `reports/ant-publication/figures/architecture.png`, `…/trajectories.png` |
| 6 | Jarvis Waifu Supervisor | Screen and webcam frames → vision eye → verdict badge and speech wave; a shield bouncing site icons | `docs/assets/walkthrough/live-session.png`, `…/csv-progress.png` |
| 7 | Agents md | Scientific-method loop with an agent cursor; a checklist striking out p-hacking, leakage, reward hacking | none in repo |
| 8 | Auto eureka harness | Ring of 8 phase nodes; a token stamps a receipt at each before moving on | `docs/images/architecture.png`, `reports/figures/luna/figures/accuracy.png` |
| 9 | Fact checker evaluator | Text splits into claim chips, each fills a 0–100 % bar, corrected text loops back | `docs/images/app.png`, `reports/figures/fig1_balanced_accuracy.png` |
| 10 | Fact checker of websites/apps | Sentences get underlined; an agent fans out to search, fetch and sandbox; a verdict tag snaps back | `reports/figures/architecture.png`, `reports/figures/confirmatory_accuracy.png` |
| 11 | RacingMania RL | Car on a floating ribbon track with look-ahead points and ghost cars | `reports/figures/diagram_system.png`, `reports/figures/summary_social.png` |
| 12 | Verifier of verifier | Solver emits answers that climb a chain of three judges, each scoring the one below; reward arcs back | `docs/assets/architecture.png`, `docs/assets/twitter-summary.png` |
| 13 | alphaXiv atlas | Dots settle into topic islands; one dot lights lines to its true neighbours | `reports/figures/architecture.png`, `reports/experiments/2026-11-30-all/seed-42/social.png` |
| 14 | Phylogenetic geometry | Rotating species cloud with tree branches threaded through it | `reports/figures/architecture.png`, `reports/figures/overview.png` |
| 15 | Circuits and manifolds atlas | Layer stack with nodes lighting at their depths, a helix turning beside it | `docs/img/explorer-nn.jpg`, `docs/img/grokking-progress.jpg` |
| 16 | Occam's razor RL | Policy → solution traces → check gate → judge bars → reward loop; long traces shrink | `site/figures/architecture.png`, `site/figures/occam-seed17-pilot.png` |
| 17 | Good-faith disagreement | Ring of agents with credence bars, steelman arcs and crux links feeding a central synthesizer | `reports/figures/fig3_pareto_compute.png`, `…/fig1_track_a_accuracy_brier.png` |
| 18 | Quantum gravity bench | Causal set sprinkled into a light-cone diamond beside an empty milestone ladder | none in repo |
| 19 | Explanatory power RL | Nine-axis radar filling inside a policy → judge → update loop | `reports/figures/architecture_diagram.png`, `reports/figures/nine_criteria_radar.png` |
| 20 | GPhyT attention residuals | Stack of blocks with depth-attention arrows over a flowing field | `assets/architecture.svg`, `reports/animations/trained_radiative_flow.gif` |

## Build

Stack: Vite 8.4 + vanilla ES modules + `three` 0.187 (npm), Vitest 5.1, self-hosted fonts via Fontsource, `sharp` 0.35 (used only by the figure script). Node 24 / npm 12 are installed. No framework.

```
index.html                    shell with an injection marker
vite.config.js                base path, content plugin, test config
.nvmrc                        pins Node 24 for local and CI
content/source.md             your text, exactly
content/projects.js           structured content: verbatim text, top-ups, hue, sketch id, figures
content/microcopy.js          playful strings I write, kept apart from your text
content/snapshots/            README snapshots at pinned SHAs + manifest
build/render-html.js          pure (content, base) -> HTML for hero + 20 articles
build/content-plugin.js       transformIndexHtml injection; reload on content change
scripts/fetch-snapshots.mjs   gh api -> README snapshots
scripts/fetch-figures.mjs     pinned-SHA figures -> public/figures/*.webp + manifest.json
src/main.js                   thin entry: detectTier, initScene, initPlatforms, initSketches, initHud, initLightbox, startLoop
src/core/loop.js              the single requestAnimationFrame loop, THREE.Timer, pause on hidden tab
src/core/quality.js           device tiers, automatic downgrade
src/core/scroll.js            article anchors -> progress, damping
src/scene/index.js            renderer, bloom composer, resize
src/scene/{galaxy,collider,beams,collisions,cameraPath}.js
src/robots/morphologies/<name>.js  build(palette) -> { group, update(t, dt) }, 12 files
src/robots/behaviours.js      patrol, beam-surf, orbit, flock, visit-platform, look-at-pointer
src/robots/fleet.js           spawns robots per quality tier, pointer raycast, barrel-roll
src/platforms/platforms.js    bob, lean in flight, pointer shift, fly-in, focus tracking
src/sketches/runner.js        visibility, canvas allocation and release
src/sketches/kit.js           shared drawing helpers and palette
src/sketches/<slug>.js        draw(ctx, t, w, h, palette), 20 files
src/hud/hud.js                ring map, counter, pings, pause-motion control
src/lightbox/lightbox.js      hologram viewer (native <dialog>)
src/styles/*.css              tokens, layout, platform hull, hud, lightbox, fallback starfield
tests/                        see Verification
docs/                         architecture + content pipeline notes
.github/workflows/deploy.yml  test -> build -> deploy to Pages
README.md
```

Points checked against current docs (three r187 manual and migration guide, Vite 8.4 docs, Vitest 5 migration guide, GitHub REST docs):

- Stay on `WebGLRenderer`: `ShaderMaterial` and `EffectComposer` are not supported on `WebGPURenderer`. Post-processing imports come from `three/addons/postprocessing/`.
- `THREE.Clock` is deprecated since r183; use `THREE.Timer`.
- `OutputPass` does tone mapping and sRGB conversion, so shaders on the no-bloom tier end with the `tonemapping_fragment` and `colorspace_fragment` includes to keep colours identical across tiers.
- Injected HTML is not base-rewritten by Vite, so `render-html.js` takes `base` and emits full URLs; client code uses `import.meta.env.BASE_URL`.
- Vite's Pages workflow uses `lts/*`, which now resolves to Node 26; CI reads `.nvmrc` instead. Actions: checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5.
- Pages must be enabled through the API (`build_type=workflow`) before the first workflow run.
- The lockfile must list the Linux binaries (`@rolldown/binding-linux-x64-gnu`); neither tests nor the build import `sharp`.

Performance and legibility rules:

- A platform moves as one piece: the text panel and the hull share one transform, so the thrusters cannot drift away from the deck. It moves by whole pixels and is level at rest and at reading-speed scrolling; it leans only in brisk flight, so text is never rotated while it is read. (First built with the tilt and a larger drift on the hull only; that made the thrusters fly differently than the platform and was changed on 2026-12-08.)
- WebGL pixel ratio capped at 1.5 (1 on phones), point size clamped, no bloom on phones, no `backdrop-filter`.
- Sketch canvases run at pixel ratio 1, are allocated only near the viewport and released when far away.
- Native scrolling throughout; the scroll handler stores a target and the single loop damps toward it. Camera progress is derived from article positions, and height-only resizes from the mobile URL bar are ignored.
- Canvases are `aria-hidden`; projects have real anchor navigation; a visible pause-motion control; microcopy lives outside your text elements.

Code carries explanatory comments with source links (three.js docs, the galaxy-points technique, Vite's Pages guide).

## Steps

1. Scaffold (`git init`, Vite vanilla, deps, `.nvmrc`), create the public repo, enable Pages, deploy a placeholder. This proves base path, lockfile and Node pin on day one.
2. Content, test-driven: `content/source.md`, `content/projects.js`, `render-html` and the plugin, with tests for verbatim text and base-prefixed URLs.
3. Static platforms in CSS, fonts and the starfield fallback: a complete readable site with no WebGL.
4. Galaxy, collider ring and scroll camera on the single loop; `scroll` and `cameraPath` unit-tested.
5. Beams, collisions, bloom, quality tiers and pause; profile in the browser pane.
6. Robot fleet: three morphologies and the behaviours first, then the other nine, each smoke-tested.
7. Platform motion, HUD ring map, microcopy.
8. Sketch runner with three sketches, then the other 17, each smoke-tested.
9. README snapshots, top-up text with provenance, figure script, hologram lightbox.
10. README, docs, one self-review pass in `reports/reviews/`, accessibility and performance pass, final deploy.

Each step is its own branch and pull request, merged as it lands; commits carry no tool attribution.

## Verification

- `npm test` (Vitest):
  - `content/source.md` with the listed corrections applied equals, sentence for sentence and in order, the text in `content/projects.js` and in the built `dist/index.html`; every correction's `from` string occurs in the source, so no unlisted change can slip in;
  - every top-up `quote` is an exact substring of its README snapshot, and every number in a top-up `text` appears in its `quote`;
  - 20 projects, URLs identical to yours apart from the two renamed repos (which must be the current names), word counts in band, every figure file exists (case-exact path) with alt text and provenance;
  - each of the 20 sketches draws 120 frames against a mock 2D context without throwing;
  - each of the 12 robot morphologies builds a non-empty group and updates for 120 frames without throwing; fleet size matches each quality tier;
  - `scroll`, `cameraPath` and `quality` unit tests; every link and asset URL in `dist` carries the base path.
- `npm run build` and `npm run preview`, then the built site in the app's browser pane: no console errors; screenshots at desktop and phone widths; reduced-motion mode; WebGL-off fallback; frame time while scrolling end to end; all 12 robot body plans visible and distinct, looking at the pointer and rolling on click; every GitHub and live-site link resolves; every hologram opens the right figure.
- After deploy: load the GitHub Pages URL and repeat the smoke check (base path, fonts, figures). Performance on a real phone is not something I can measure from here; the quality tiers are the safeguard.

## Flags for you

- Typo fixes do not touch content. Two statements stay as you wrote them but are worth your eye: that LLMs are proving/solving the Riemann hypothesis.
- Top-up text will state results the way each README does, including negative ones.
- Approving this plan also approves creating the public GitHub repo and publishing the site on GitHub Pages.
