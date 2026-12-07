# Audit: the site against its plan

Date: 2026-12-07. Scope: the repository at the commit that adds this file. The plan is [reports/plan.md](../plan.md), unchanged since the owner approved it.

Question: was everything in the plan built? Method: each section of the plan was compared with the code, the tests, the built page and the published site. Measurements are not repeated here; they are in [results/README.md](../../results/README.md).

## What was compared, and the outcome

| Section of the plan | How it was checked | Outcome |
|---|---|---|
| Files (“Build”) | The list of tracked files against the plan's tree | Every file and folder of the tree exists; one file has another place (see departures) |
| Content rules | `npm test`: the page shows the owner's text with only the listed fixes; every fix matches once; README quotes are exact passages of the saved snapshots; the links are the owner's except the two renamed repositories; lengths are in the band; every figure is listed with its source | Pass |
| Proposed fixes (table) | `content/corrections.js` against the table | Every fix of the table is listed |
| Backdrops (table) | The sketch each project uses on the built page, and the description at the top of each sketch file, against the table | The twenty backdrops show what the table describes |
| Hologram figures (table) | The figures of each project on the built page against the table | The same files as the table names, for every project with figures; the two repositories without images have no hologram button |
| Galaxy, collider, beams, collisions, camera | The code and `npm test` (scene and camera tests) | As planned |
| Platforms | The built page: twenty articles in the owner's order, left and right in turn, each with its number, a title that links to GitHub, the owner's text, the README part and the buttons; a live-site button exactly for the repositories that have a Pages site | As planned |
| Robots | `npm test` (twelve body plans that differ, the fleet size of each tier, looking at the pointer, the roll on a click), and the list of behaviours against the plan's | **One behaviour of the plan, flocking, had not been built.** Built now (below) |
| Extras | The code and `npm test`: ring map, collision counter, pings, the probe and its scan beam, maths glyphs, the hologram viewer with caption and source link | As planned |
| Fallbacks | The code and `npm test` (robots parked and backdrops still while paused; the step-down of the quality tier). The browser checks of reduced motion and of the page without WebGL are those of the [first review](2026-12-06-self-review.md) and were not repeated | As planned |
| Technical points | `package.json`, the lockfile, `.nvmrc`, the workflow file and the repository's Pages setting | As planned, with one departure (the frame loop's timer) |
| Performance and legibility rules | The code: pixel-ratio caps, clamped point sizes, bloom on the high tier only, no `backdrop-filter`, backdrop canvases released away from the viewport, the deck moved by whole pixels, width-only re-measuring on resize | As planned |
| Steps | The repository's merged pull requests | Steps 2 to 10 each have one; step 1 has none (see departures) |
| Verification | `npm test`, `npm run build`, and the published site (below) | Pass |

The published site, after the flock was deployed:

- `npm run check:browsers -- https://burnycoder.github.io/hypercurious-lab-website/ --headed` (Chromium, Firefox and WebKit; recorded in `results/browser-check-deployed-headed.json`).
- Three one-off checks that are not recorded in `results/`: every asset address the page names is served; every outbound link of the page answers; and every hologram button, pressed in Chromium, shows the figures listed for its project (both figures of each project, stepping with the arrow key). None reported a problem. The page served is the same build that the code in this repository produces.

## Found and fixed

**The robots did not flock.** The plan lists five behaviours: patrol the ring, surf a beam, orbit the galaxy, flock as a swarm, visit the platform in focus. Four were built, and a fifth that the plan does not name (escort: hover in the visitor's view). `flock()` in `src/robots/behaviours.js` now adds the missing one: three origami cranes share one path along the stretch of ring ahead of the camera and fly in a V, the first crane in front. It is a fixed formation, a function of time only, not a simulation of flocking; the comment on the function says how it relates to [boids](https://www.red3d.com/cwr/boids/). To make room, the last two places of the roster became the two wingmen (they were a second jellyfish and a second dragonfly), so the fleet size of each tier is unchanged. The medium tier flies the lead crane alone; the low tier flies none of the three.

A test now fails if a behaviour exists that no robot uses, which is how this gap would have been caught.

## Where the result departs from the plan, on purpose

1. **The frame loop does not use `THREE.Timer`.** The plan named it as the replacement for the deprecated `THREE.Clock`. The loop (`src/core/loop.js`) takes its time from the timestamps of `requestAnimationFrame` instead, so that it does not depend on three.js: three.js arrives later (a dynamic import, so that the text is usable first) and its scene may not start at all (no WebGL), while the platforms and backdrops animate either way. `THREE.Clock` is not used anywhere.
2. **A sixth behaviour, escort**, which the plan does not list. Robots that only keep to the ring are mostly hidden behind the platform in view; escorts stay in the margins beside it.
3. **Depth of the platforms** is suggested by the hull drifting more than the deck (parallax), not by platforms at different distances.
4. **The list of figures** is `content/figures.json`, not a manifest inside `public/figures/`, so that the published folder holds only pictures.
5. **The length band** of a description is enforced as at least 110 words, and at most 200 for a description that was topped up; the plan said “about 120–200”.
6. **Step 1 has no pull request.** The scaffold is the repository's first commit: a pull request needs a branch to merge into.
7. **`sharp`** is also used by the screenshot and browser-check scripts, not only by the figure script. Neither the tests nor the build import it, which was the point of the rule.

Built beyond the plan: the checks in three browser engines, the accessibility and screen-reader checks, the measurements on slower hardware and the fixes they led to ([second review](2026-12-07-browsers-accessibility-slow-devices.md)); the `?stats` readout; the site icon; the link-preview picture.

## Still open

Nothing of the plan. What remains is the README's [to-do list](../../README.md#to-do): three checks that need hardware or a person this machine does not have, and the choice of a licence.

## Limits of this audit

- It compares what exists with what the plan says. It does not judge how well a planned thing works or looks; the two earlier reviews cover function, speed and accessibility.
- The backdrops were matched to the plan by the description in each file, not watched again one by one.
- The flock was looked at in one browser (Chromium, high tier) on the dev server and on the published site.
- The three one-off checks were scripts outside the repository, run once.
