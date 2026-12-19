# Review: text over the open scene (hero and footer)

Date: 2026-12-19. Scope: the pull request that adds this file. It starts from a report by the owner, with a screenshot at 1894 × 900: some of the hero's text is hard to read.

Every measurement is in [results/README.md](../../results/README.md), which `npm run report:checks` writes from the raw files in `results/`. This file gives no measurement of its own; it says what was wrong, what was done, what was tried and dropped, and what the measurements can and cannot support.

The hero at 1894 × 900, the size of the owner's screenshot, at the same moment of the scene, on the highest quality tier. Before:

![The hero before the change: the galaxy's core washes out part of the tagline and of the line under it, and the scroll cue is faint](images/2026-12-19-hero-before.webp)

After:

![The hero after the change: every line has a dark rim and stands clear of the galaxy's core](images/2026-12-19-hero-after.webp)

## What was wrong

The hero's tagline, lead line, link and scroll cue, and the footer's links, have nothing behind them but the 3D scene. The scene puts the bright core of the galaxy behind the middle of the hero, and the collider's ring and robots pass behind the rest. Where they do, light text has little to stand out from. The scroll cue was also too dim where nothing bright was behind it: the scene's glow lifts the dark, and the label colour was chosen against the bare page colour.

Measured on the unchanged site, the tagline, the lead line, its link and the scroll cue were under the [WCAG AA minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) (4.5:1, or 3:1 for large text) at most of five screen sizes, and the eyebrow at phone size; the "before" columns of *Text over the open scene* in the results show each one.

## Why the existing check had passed it: a correction

The [review of 7 December](2026-12-07-browsers-accessibility-slow-devices.md) said of the contrast measurement: "Every measured text passes, also for its worst 5 % of pixels". For the text over the open scene that was wrong. The figures recorded then for the hero equal each text colour against the bare page colour, with the typical and the near-worst figure identical: the scene was not behind the text when it was photographed. That review now carries a note pointing here.

Three defects of the old check are visible in its code. Which of them emptied the backdrop was not established; the check was rebuilt instead.

- It scrolled to the top with `scrollTo(0, 0)` and waited a fixed time, while the page sets `scroll-behavior: smooth`. A smooth scroll only starts a glide, and the wait may end anywhere along it.
- It ran on whatever quality tier the page picked. A headless browser draws in software, and the page steps such a browser down to the lowest tier within seconds; the glow that makes the backdrop brightest is only on the highest.
- It took for letters the pixels that differ strongly between a photo with the text and one without. That leaves out exactly the pixels where text and backdrop are alike, which are the ones that matter.

## How it is measured now

`scripts/contrast.mjs` (arithmetic, with tests in `tests/contrast.test.js`) and `scripts/contrast-photos.mjs` (photos), used by `npm run check:browsers`.

- **What is compared.** The test procedure of [W3C technique G18](https://www.w3.org/WAI/WCAG22/Techniques/general/G18): the relative luminance of the letters against that of "the background pixels immediately next to the letter". Here: the pixels within two pixels of a letter that the letter itself does not cover.
- **Where the letters are.** Each text is photographed with its letters black and with them white. The difference between the two photos is how much of each pixel a letter covers, whatever is behind it. A third photo, with transparent letters, shows what is drawn around them, a rim or halo included.
- **Two figures per text.** "Typical" is the contrast against the median of those pixels; "near-worst" against the 5 % of them that give the least. A text passes on its near-worst figure.
- **The scene a visitor sees.** A page of its own per screen size, not scrolled, on the highest quality tier (the lowest at phone size, which is what a phone gets), at five screen sizes and five moments of the moving scene each, with the site's motion paused for the photos. A text passes only if it passes at every moment. Each row records how bright the backdrop was, so an empty one would show.
- **The worst case.** Once more with the scene replaced by pure white: brighter than anything the scene can draw. This is the designers' test for text over pictures ([Prototypr](https://prototypr.io/news/techniques-to-display-text-over-background-images)).

Three things went wrong while building this, and each is handled in the code where it is explained:

1. The hologram viewer settles one pixel lower a moment after it opens, so photos taken across that moment did not line up. The transparent photo is now taken first and last, and the series is repeated if the two differ.
2. The footer note's dark pill is redrawn a shade lighter or darker at its rounded ends each time the text colour changes: a handful of pixels, far from the letters. Two photos count as the same picture if at most 0.5 % of their pixels differ.
3. The scroll cue draws a capsule outline in its text colour, which the photos took for letters. The cue is measured by the element that holds its words. The baseline was taken again after this change, so before and after measure the same thing.

## Criteria, fixed before the styles were touched

From the plan the owner approved:

1. In the real scene, each of the hero's five lines meets its minimum on its near-worst figure, at all five screen sizes and all five moments.
2. Over pure white, the tagline, the lead line, its link and the scroll cue meet their minimum. The eyebrow is reported, not required: it was to sit above the shade.
3. The site draws no fewer frames at the hero than before, beyond the spread between rounds (`npm run measure:builds`).
4. `npm test` passes; the accessibility rules and the three-engine check are otherwise unchanged.

## What was tried

The plan was a soft dark halo around the letters (four blurred shadows) and a see-through shade behind the lower lines, with the lead line and the scroll cue in lighter inks. One number was left open, the strength of the shade, with the rule to take the lowest of 35, 45, 55 and 65 % that meets the criteria.

**That design did not meet them at any of the four strengths.** Two things stayed short: the scroll cue over white, and the eyebrow at phone size, where the collider's ring and robots cross it and no shade is behind it. A blurred shadow of thin letters is weak right next to them, which is where the contrast is read.

The fix that was built adds a rim: the text's shadow, unblurred, moved two pixels in sixteen directions, drawn twice, fading into three blurred shadows. An outline and a halo are the two means technique G18 names for text over a picture ("a thin black outline (at least one pixel wide) around the letter", "a halo around the text"). With the rim, the lowest of the four strengths of shade is enough. **This is a departure from the plan, made after seeing results:** the plan fixed the halo and let only the shade vary. The criteria were not changed.

`npm run compare:text-protection` measures the alternatives next to the site as it is, each as the same page with one style rule swapped in, on the same paused moments (*Ways of protecting the hero's text, compared* in the results). What that table shows:

- **Control**, no halo and no shade, with the new ink colours: about half of the line-and-screen pairs pass in the scene, none over white. The lighter inks alone do not solve it.
- **The planned design** (soft halo, four strengths of shade): the more shade, the more passes, but at every strength the eyebrow fails at phone size and the scroll cue fails over white.
- **A rim of one pixel** is not enough, in the scene or over white.
- **The rim of two pixels drawn once** passes everywhere in the scene but leaves the scroll cue short over white. The edge of a letter is drawn with half-covered pixels, so one copy leaves the outer pixels of the rim half see-through; the second copy closes them.
- **The site's rim without the shade** passes everywhere in the scene, but the scroll cue is short over white. So the shade is not decoration: the criteria need it.
- **The site as it is** meets criteria 1 and 2, and the eyebrow passes over white as well.
- **A second design also meets them**: the planned soft halo with the strongest shade, the scroll cue in the lightest ink, and a shade behind the eyebrow too. It was not chosen because it covers the galaxy's core with a dark patch, and the hero's first impression is that galaxy. That is a judgement by eye from pictures of both, not a measurement.

`-webkit-text-stroke` would draw an outline in one declaration. It was not used: a stroke is painted on top of the letter and covers part of it unless [`paint-order`](https://developer.mozilla.org/en-US/docs/Web/CSS/paint-order) puts it behind, and MDN lists `paint-order` as available across browsers only since March 2024. In an older browser small letters would be eaten by their own outline. Shadows have no such risk.

## Result against the criteria

1. **Met.** In the record of the site (*Text over the open scene*), every one of the hero's five lines passes at every screen size.
2. **Met**, and the eyebrow passes over white too.
3. **Met as it was written, not met in two situations added afterwards.** The comparison the plan named (`npm run measure:builds`: Chromium, phone-sized with a slowed processor, and software rendering) shows no difference at the hero beyond the spread between rounds. Three rounds cannot show a small difference either way. The same comparison in Firefox and WebKit without a window shows a clear loss at the hero; see *What it costs* below.
4. **Met, apart from the frame times at the hero**, which belong to criterion 3 and to *What it costs*. `npm test` passes. The accessibility rules give the same passes and no violations. All three engines load the page without console or network problems, every platform arrives and flies as one piece, and the viewer's keyboard checks pass, as before.

One count in the accessibility table changed and is not an effect of this change: at the top of the page, the number of texts axe leaves "for a person to judge". Axe was run on the build from before the change and the build after it in turn, in a temporary script whose output is not kept. Both builds gave both counts. The higher one appears when the first platform has already flown in at the moment axe looks, and axe cannot judge text on a platform's gradient. The hero's and the footer's lines are not among the undecided ones in either build.

The footer's links, which failed at two screen sizes where the ring passes behind them, carry the same rim and halo and pass at all five.

## What it costs

**Where Firefox and WebKit draw the page without a graphics card, the hero draws clearly fewer frames than before.** This is the negative result of this change.

- **How it was found.** The three-engine check of the changed site showed longer frames at the hero in all three headless engines than the run of the day before, and little or no change on a platform or while scrolling. Two runs on different days cannot be compared, so the builds were measured in turn.
- **What is recorded.** `npm run measure:builds` now also has Firefox and WebKit without a window among its situations (*Two builds in turn* in the results, `build-comparison-hero-text-other-engines.json`). In both, every round of the new build is below the median of the old one at the hero, and the readings on a platform and while scrolling are unchanged, which is what a cost of the hero's own styles looks like.
- **Chromium shows none** beyond the spread between rounds, in any of its four situations.
- **With a graphics card none was found.** In visible windows on this machine's graphics hardware, Chromium drew the hero at the screen's refresh rate before and after in each of three rounds, and Firefox at or close to it in two of three. In Firefox's first round everything measured after the first variant was slow, the variant without any rim included, so that round says nothing about the rim. This is from a temporary run that is not in the results, and is weaker evidence than the recorded tables.
- **What causes it**, from temporary runs that are not in the results and so are leads, not findings. Every part of the protection costs something in Firefox: the first copy of the rim, the second, the blurred fade and the shade. With the hero's own animations switched off (the bobbing letters of the title, the dots beside the eyebrow, the dot in the scroll cue), Firefox drew the changed hero at close to the screen's refresh rate. So the cost is the hero being redrawn on every frame because something in it moves, and the rim's many shadows make each redraw dearer. In WebKit the animations made no difference and the rim and fade were the cost.
- **A cheaper rim exists and was not built.** An outline drawn as a stroke behind the letters (`-webkit-text-stroke` with `paint-order`) with the same blurred fade cost about as few frames as no rim at all in both engines, in the same kind of temporary run. It was not built here: it needs a guard for the browsers that draw the stroke over the letters (`paint-order` on HTML text has been available across browsers only since March 2024, see above), how it looks in each engine was not checked, and the contrast, the pictures and the three engines would all have to be measured again. It is on the README's to-do list.
- **Who it reaches.** Not established. A headless Firefox is a stand-in for a Firefox that draws without a graphics card. The WebKit here is Playwright's build for Windows, which has no graphics acceleration and is slow at the hero with and without a window; it says little about Safari on Apple hardware, which was not tested.

The owner approved criterion 3 as a comparison in Chromium. It was met. The loss in the other two engines is outside what was fixed beforehand and is reported here as what it is.

## What the measurements cannot support

- **The figure is about the two pixels next to a letter, and the rim fills exactly those.** That is what the W3C procedure reads, and a dark outline is the means it names, so the figures are honest about letter edges. They say nothing about clutter further out: a bright ring passing between two words still competes with them for the eye. The shade is there for that, at the lowest strength that was tried; whether it is enough was judged by eye.
- **One browser, drawn in software, one pixel per CSS pixel.** The contrast is measured in headless Chromium only. Firefox and WebKit run the page in the three-engine check, which does not measure contrast; their pictures of the hero (`results/screenshots/`) show the rim drawn as in Chromium. On a screen with two or three device pixels per CSS pixel the rim is as wide in CSS pixels and is drawn finer; that was not measured.
- **Five moments per screen size.** Robots and collisions are sampled, not exhausted. A brighter moment than the five can occur; the pass over pure white bounds it for the hero's lines.
- **Not every text over the scene passes over white.** The pause button's label and the footer's name pass in the scene at every size where they are shown but not over pure white; they were not part of the criteria and are unchanged. The rows are in the results.
- **States other than the resting one were not measured**: the link while the pointer is on it, text while it is selected.
- **The contrast ratio is a rule of thumb for legibility, not legibility.** Nobody was asked to read the text; one screenshot prompted the change.
