# Progress

Last updated: 2026-12-20. The plan is [plan.md](plan.md).

**Status: every step of the plan is done and the site is published** at <https://burnycoder.github.io/hypercurious-lab-website/>. An [audit of the site against the plan](reviews/2026-12-07-plan-audit.md) found one planned feature missing (the robots' flocking); it has been built. The same audit lists where the result departs from the plan on purpose.

## The steps of the plan

| Step | What | Where it landed |
|---|---|---|
| 1 | Scaffold, public repository, GitHub Pages, placeholder deployed | First commit of the repository |
| 2 | Content: the owner's text, the list of fixes, HTML at build time | [#1](https://github.com/BurnyCoder/hypercurious-lab-website/pull/1) |
| 3 | Static platforms, fonts, starfield fallback | [#2](https://github.com/BurnyCoder/hypercurious-lab-website/pull/2) |
| 4 | Galaxy, collider ring, scroll-driven camera | [#3](https://github.com/BurnyCoder/hypercurious-lab-website/pull/3) |
| 5 | Beams, collisions, bloom, quality tiers, pause | [#4](https://github.com/BurnyCoder/hypercurious-lab-website/pull/4) |
| 6 | Robot fleet | [#5](https://github.com/BurnyCoder/hypercurious-lab-website/pull/5), and the flock in [#13](https://github.com/BurnyCoder/hypercurious-lab-website/pull/13) |
| 7 | Platform motion, ring map, microcopy | [#6](https://github.com/BurnyCoder/hypercurious-lab-website/pull/6) |
| 8 | The twenty backdrops | [#7](https://github.com/BurnyCoder/hypercurious-lab-website/pull/7) |
| 9 | README snapshots, top-up text, figures, hologram viewer | [#8](https://github.com/BurnyCoder/hypercurious-lab-website/pull/8) |
| 10 | README, docs, review, accessibility and performance pass, final deploy | [#9](https://github.com/BurnyCoder/hypercurious-lab-website/pull/9), [#10](https://github.com/BurnyCoder/hypercurious-lab-website/pull/10) |

## After the plan

| What | Where it landed |
|---|---|
| Checks in three browser engines, accessibility rules, a screen reader, slower hardware; the fixes they led to; `?stats`; site icon | [#11](https://github.com/BurnyCoder/hypercurious-lab-website/pull/11) |
| The same browser check against the published site | [#12](https://github.com/BurnyCoder/hypercurious-lab-website/pull/12); again with the one-piece flight and the scroll easing fix deployed in [#17](https://github.com/BurnyCoder/hypercurious-lab-website/pull/17) |
| Audit against the plan; the flock | [#13](https://github.com/BurnyCoder/hypercurious-lab-website/pull/13), and the pull request that adds this file |
| Each platform flies as one piece: the flight motion moved from the hull to the whole craft, so the thrusters stay under the deck; a check of that in three browser engines; frame counts of two variants measured in turn | [#15](https://github.com/BurnyCoder/hypercurious-lab-website/pull/15) |
| Scroll easing on real time: where frames take longer than a tenth of a second, the camera no longer trails the page and a platform is level again soon after a fling (found by the check of the published site) | [#16](https://github.com/BurnyCoder/hypercurious-lab-website/pull/16) |
| The hero line reworded by the owner: `Led by AI researcher Libor "Burny" Burian` became `Founded by AI researcher Libor Burian, also known as Burny`, with the same link. The new sentence is in `content/source.md`; the `Lead by` fix is removed from `content/corrections.js` because the words it fixed are gone; the hero pictures, the link-preview card and the three-engine check are re-taken | [#18](https://github.com/BurnyCoder/hypercurious-lab-website/pull/18) |
| Text over the open scene made readable, after the owner reported that some of the hero's text is hard to read: a dark rim and halo around the hero's lines and the footer's links, a soft shade behind the hero's lower lines, lighter inks for the lead line and the scroll cue. The contrast check had photographed that text without the scene behind it and is rebuilt; the review of 7 December is corrected. Negative result: where Firefox and WebKit draw the page without a graphics card, the hero draws fewer frames than before ([review](reviews/2026-12-19-hero-legibility.md)) | [#19](https://github.com/BurnyCoder/hypercurious-lab-website/pull/19) |
| The page says that its scene is imaginative futuristic art and what the art shows, after the owner asked for that: a line in the hero, and a note with a legend (the ring, the robots, the platforms, what is real) opened by an "About the art" button in the hero, the heads-up display and the footer; the same in the page's description for link previews. The note is a popover in the served page and needs no script. The contrast check found the new button's label in the heads-up display under the minimum when a bright robot was behind it; the buttons' surface is darker since, which also lifts the pause button's label over the minimum against pure white. Not done: the screen-reader transcript was not taken again ([review](reviews/2026-12-20-art-note.md)) | [#20](https://github.com/BurnyCoder/hypercurious-lab-website/pull/20) |
| The robots are seen building the collider, the second half of the same request: six magnet slots between the last and the first platform are open, with scaffold hoops and a depot; the blimp carries the magnets in, the brittle star welds them, the squid welds joints ahead of the camera and the jellyfish hauls a magnet beside the visitor; the gap closes in about seven minutes of animation time and a reload opens it again. The note about the artwork says what to look for. Negative results: the building costs frames at the hero where Chromium draws without a graphics card and on a phone-sized page with the processor slowed six times; bringing the draw calls back to the old count did not change that, and no single part of the building stood out when each was switched off. The low tier lost the manta and the dragonfly to the builders, the medium tier the crane ([review](reviews/2026-12-20-robots-build-the-collider.md)) | [#21](https://github.com/BurnyCoder/hypercurious-lab-website/pull/21) |

## Not done, and why

Nothing of the plan is left. The open items are the README's [to-do list](../README.md#to-do): a real phone, Safari on Apple hardware and a daily screen-reader user (none of which the development machine has), a new screen-reader transcript that includes the note about the artwork, a cheaper way to draw the rim around the hero's text, the cause of the frames the building costs in the opening shot, and the choice of a licence (the owner's decision).
