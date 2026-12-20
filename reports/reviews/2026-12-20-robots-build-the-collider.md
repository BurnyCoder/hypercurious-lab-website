# Review: the robots are seen building the collider

Date: 2026-12-20. Scope: the pull request that adds this file. It is the second half of a request by the owner, whose first half is reviewed in [2026-12-20-art-note.md](2026-12-20-art-note.md):

> […] the flying things are supposed to be all sorts of diverse AI robot morphologies that build the collider.

Asked whether that should be said in words only or also shown, the owner chose: also show them building. The first pull request added the words. Until this one, the page said that the robots build the collider while the scene showed them only flying.

Every measurement is in [results/README.md](../../results/README.md), which `npm run report:checks` writes from the raw files in `results/`. This file gives no measurement of its own, with one exception that is marked as such (the size of the built files, read from the build's output).

![The construction site from the last platform, with the page's text hidden](../../docs/images/construction-site.webp)

## What was built

- **A stretch of the ring that is not finished.** Six of the ring's 168 magnet slots, between the last and the first platform, are open: the bare beam pipe shows, with scaffold hoops around it, and a rack of spare magnets stands beside it.
- **A timetable.** One magnet after another is carried over, lowered in and welded. The timetable is a function of animation time and of nothing else, so it only ever adds magnets, stands still while motion is paused, and starts over on a reload.
- **Four robots with building jobs.** The blimp carries the magnets on its cable and claw. The brittle star welds each one in. The squid welds joints of the finished ring a little ahead of the camera. The jellyfish, which already flew beside the visitor, hauls a magnet along. The fleet is still fourteen robots (fourteen, nine or six by quality tier); the roster's order was changed so that the carrier, the site's welder and the hauler are among the first six.
- **One more sentence in the note about the artwork**, under “The flying robots”: “Look for them carrying magnet segments and welding them into the ring’s last open stretch.” And two more of the whimsical pings.

How it is put together: [docs/architecture.md](../../docs/architecture.md#the-construction-site).

## Criteria, from the plan the owner approved

1. `npm test` passes, with tests written first.
2. The timetable only ever adds magnets, in order, and stays complete; ring and site together draw each of the 168 slots exactly once; a placed magnet sits exactly on its slot.
3. With motion paused the site is a still picture.
4. Every quality tier shows the building: the carrier, a welder and the hauler.
5. The site is seen in the opening shot, from the last platform and in the closing shot, with motion paused and running, and the console stays clean.
6. Three browser engines draw it without errors; the accessibility rules and the contrast of the text over the scene still hold.
7. What it costs in frames is measured before against after.
8. Not in this change: a readout of the building's progress, and building at more than one place.

## Result against the criteria

1. **Met, with one departure in the order of work** (see *Where the result departs from the plan*).
2. **Met**, by the tests of the construction site in `tests/scene.test.js`.
3. **Met.** Two updates without time passing leave every transform and every line where it was, and no spark is thrown.
4. **Met.** A test holds every tier to the carrier, the site's welder and the hauler. On the low tier the six robots are the gyro, the jellyfish with its magnet, the blimp, the brittle star, the serpent and the cube swarm.
5. **Met in the app's browser pane**, at the high and at the low tier, paused and running, with what *What got worse* says about where the site can be seen once the page's text is in front of it. The finished site was looked at too, after the last magnet: the gap is closed, the rack is empty, the blimp holds above it and both welders work on joints.
6. **Met.** No engine reports a console or network problem and every platform arrives (*Three browser engines*); no accessibility rule is violated in any of the four states (*Accessibility rules*); every measured text over the open scene still passes, with the hauled magnet and the site behind the hero's and the footer's text (*Text over the open scene*).
7. **Measured, and there is a cost** (see *What it costs*).
8. Kept out, as planned.

## What was tuned by looking

The plan left slots, timings and distances to be set in the browser. Four things were changed after seeing them:

- **The weld was invisible.** Its sparks were alive, but they were drawn at the radius of the magnets' collars, inside the collars, and far too small against the bright pipe. The weld is now drawn at a seam just outside the collars, and a spark has a least size on screen. The test of where a torch points was changed first.
- **The roaming welder worked too far ahead to be read** and was brought closer to the camera.
- **The blimp looked small beside the magnet it carries** and was made larger.
- **The site's welder waits one joint back, torch off, while a magnet is brought and lowered**, so that it keeps clear of the magnet coming in and its torch is seen to start when the magnet is in place.

## Where the result departs from the plan

- **Order of work.** The plan said tests first. The site's timetable (`src/scene/sitePlan.js`) and the first version of the shared magnet (`src/scene/magnets.js`) were written before their tests. Everything else was written tests first, including the two later changes (where the weld is drawn, the draw budget) and the new sentence of the note.
- **The timetable is in a file of its own**, not in `construction.js`: the robots' behaviours need it too, and so they do not have to load the code that draws the site.
- **The magnet is a shared part** (`magnets.js`) used by the ring and by the site, instead of geometry exported from `collider.js`.
- **A draw budget and a cheaper blimp**, which the plan did not have. Both came after the first measurement (next section), so they are answers to a result, not part of the design.
- **`npm run measure:slow-devices` was not run.** It writes absolute frame times, and its file is the record of two speed fixes of 8 December; running it again would have replaced that record with numbers that mix in everything since. [results/README.md](../../results/README.md) says of those numbers that two versions of the site are compared by measuring them in turn, which is what was done here, in the same slow situations.
- **The source for the look of the site.** The plan named CERN's description of the Large Hadron Collider. Only [its page about the machine](https://home.cern/science/accelerators/large-hadron-collider) could be opened and read: the ring is a chain of superconducting magnets, of which the dipoles bend the beams and the quadrupoles focus them. The pages about the installation of the last magnet could not be opened, so nothing about how magnets are lowered in and joined is taken from a source. The code and the README say that the carrying and the welding are imagined.

## What it costs

**Frames at the hero where the scene is drawn without a graphics card, and on the slowest phone-sized situation. Nothing that was measured elsewhere.**

The site as it is on `main` and the site with this change were built and measured in turn, three rounds each, in six slow situations, twice: once as the building was first built (`build-comparison-robots-build-first.json`) and once after it was trimmed (`build-comparison-robots-build.json`). Both tables are under *Two builds in turn*.

What both comparisons agree on:

- **Hero, Chromium's software rendering, medium and low tier:** the median after the change is lower in both comparisons, by roughly a tenth on the low tier.
- **Phone-sized page with the processor slowed six times:** lower at the hero in both comparisons, and lower while scrolling in both, with no round of the changed site reaching any round of the old one. While scrolling the loss is about a tenth in one comparison and about a fifth in the other.
- **At rest on a platform:** no loss that stands out of the spread between rounds, in any situation. Headless Firefox draws about a third more frames there after the change, in both comparisons. A likely reason, which was not tested: two of the first six robots now work at the construction site, out of view from the lap, where the two they replaced flew near the camera.

What they do not agree on: the hero on the phone-sized page slowed four times, and the hero in headless Firefox and WebKit, where one comparison is higher after the change and the other lower. The same old build drew visibly different counts in the two comparisons (compare the two `before` columns), which is how far these counts move with the state of the machine. Three rounds do not separate a small loss from none there.

### With a graphics card

The check with visible windows (*Three browser engines*, the rows marked headed) was taken again; its last record was of 7 December. Chromium and Firefox, which draw with the graphics card, still draw a frame every sixtieth of a second at the hero, on a platform and while scrolling.

WebKit has no graphics acceleration on Windows. In a visible window it now takes about twice as long per frame at the hero and while scrolling as in the record of 7 December (which is in the repository's history). That record cannot say which change since then did it: the rim around the hero's text of 19 December is known to cost frames there, and in the comparison in turn above the building costs headless WebKit nothing that three rounds show.

### A cause that was tested and not confirmed

After the first comparison the building was counted: on the low tier, robots and site together cost fourteen more draw calls than the six robots had before, because the two builders took the places of two cheaper robots and the site adds five. The hypothesis was that these draw calls cost the frames. The prediction, written down before measuring again: with the draw calls back at the old count, the changed site would no longer fall below the old one in every round on the six-times-slowed phone.

The trim: the blimp's fixed parts became one mesh per material, and the cube swarm took the sixth place of the roster from the dragonfly. A test now holds every tier to the old count.

**The prediction failed** where it was clearest: while scrolling, every round of the trimmed site is still below every round of the old one (at the hero one round now reaches the old site's lowest). The second comparison shows the same pattern as the first. Draw calls are not the cause, or not a part of it that three rounds can show. The trim is kept because it costs nothing that is seen and the count is cheap to hold, not because it was shown to help.

A scratch diagnostic followed: at the hero, with software rendering on the low tier, the sparks, the hauled magnet, the whole site, the builders and the site's script were switched off in turn, four rounds each. No part stood out. With everything switched off the hero drew a few frames more than with everything on, about as much as the rounds differ among themselves; the sparks and the site's script made no difference that could be seen. The diagnostic was not made part of the repository and its counts are not in the results.

So the cost is not one expensive part that could be removed. It is what it costs to draw the building in the opening shot, where all of it is in view. It is left as it is.

### Size

Read from the two builds, not from the results: the scripts of the built site grew from 673,895 to 688,682 bytes (the sum of the `.js` files in `dist/assets`, minified, before gzip).

## What got worse, or is not as good as it could be

- **Frames in the two situations above.**
- **The low tier lost the manta and the dragonfly**, and the medium tier the crane: the builders took their places. The high tier still flies all twelve body plans.
- **Three robots gave up what they did.** The blimp no longer carries a maths glyph and no longer escorts the visitor; the squid and the brittle star no longer wind around the beam pipe. Only the serpent patrols the pipe now.
- **Where the building can be seen.** The site is on the stretch the lap does not fly through. It is in view in the opening shot, between the last platforms, from the last platform and in the closing shot. On screens where a platform's panel fills the width, the panel covers it while a platform is on screen. From the last platform the first slot's weld is at the corner of the screen, and on narrow screens behind the collision counter. What every platform has in view is the hauler beside the visitor and, on the medium and high tier, the roaming welder.
- **The building ends.** After about seven minutes of animation time the gap is closed. The carrier then holds at the depot and the welders do finishing work until the page is reloaded.
- **The two new pings** ("fresh weld, still glowing", "magnet delivery on its way") appear at random like the others and are not tied to what the site is doing at that moment.

## What was not checked

- **A real phone**, as before: the slowed processor still draws with a laptop's graphics.
- **Contrast in Firefox and WebKit**, as before: it is measured in headless Chromium only.
- **Reduced motion in more than one browser.** With the operating system's setting emulated, headless Chromium showed the page paused from the first frame and the site as it is at the start: six open slots under their hoops, and the blimp at the rack with the first magnet. That was looked at once, in that one engine, and is not part of the scripted checks.
- **Why Firefox draws more frames at rest on a platform.** Recorded as observed.
- **The screen reader.** Nothing changed for it but one sentence of the note; the transcript is still the one of 7 December.

## Sources

- The ring as a chain of magnets that bend and focus the beam: [CERN, The Large Hadron Collider](https://home.cern/science/accelerators/large-hadron-collider), opened and read on 20 December 2026.
- One mesh per material for parts that do not move against each other: [`mergeGeometries`](https://threejs.org/docs/#examples/en/utils/BufferGeometryUtils.mergeGeometries); fewer draw calls for the same picture: [InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh).
- Sparks as one set of points animated in the vertex shader: the technique of `src/scene/collisions.js` in this repository, with [Points](https://threejs.org/docs/#api/en/objects/Points) and [ShaderMaterial](https://threejs.org/docs/#api/en/materials/ShaderMaterial).
