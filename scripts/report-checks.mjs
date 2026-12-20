// scripts/report-checks.mjs — turn the results files into one readable page.
//
// Global context: check-browsers.mjs, measure-slow-devices.mjs,
// measure-in-turn.mjs and check-screen-reader.mjs write raw results
// into results/. The README, the
// docs and the reviews quote numbers only from the page this script writes,
// results/README.md, so no number is typed by hand and one command
// (`npm run report:checks`) refreshes all of them.
//
// Usage: npm run report:checks      (after the check scripts have run)
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RESULTS = fileURLToPath(new URL('../results/', import.meta.url));
/** A results file as an object, or null when that check has not been run. */
const load = (name) => (existsSync(`${RESULTS}${name}`) ? JSON.parse(readFileSync(`${RESULTS}${name}`, 'utf8')) : null);

/** A Markdown table from a header row and body rows. */
function table(head, rows) {
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n');
}

/** "16.7 (17.1)": the typical frame in ms and, in brackets, the slow one (95 of 100 frames are faster). */
const frames = (f) => (f ? `${f.medianMs} (${f.p95Ms})` : 'not measured');
/**
 * Shorten the long hardware names browsers report, e.g.
 * "ANGLE (NVIDIA, NVIDIA GeForce RTX 5070 Laptop GPU (0x00002F18) Direct3D11 vs_5_0 ps_5_0, D3D11)".
 * Firefox ends its name with ", or similar": it names a common card like the real one, not the real one.
 */
const hardware = (name) =>
  (name ?? 'none')
    .replace(/^ANGLE \(/, '')
    .replace(/ \(0x[0-9A-Fa-f]+\)/g, '')
    .replace(/ Direct3D11[^)]*\)/, '')
    .replace(/, SwiftShader driver\)$/, '')
    .replace(/, or similar$/, ' (or similar)');
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;

/** One row per engine of a browser-check report. */
function engineRows(report, mode) {
  return Object.entries(report.engines).map(([name, engine]) => {
    const { desktop, phone } = engine;
    const viewer = Object.values(desktop.viewer);
    // Runs made before the note about the artwork existed have no `artNote`.
    const note = Object.entries(desktop.artNote ?? {});
    const noteFailed = note.filter(([, ok]) => !ok).map(([check]) => check);
    const missing = Object.entries(desktop.features).filter(([, supported]) => !supported).map(([feature]) => feature);
    return [
      `${name} ${engine.version}`,
      mode,
      hardware(desktop.renderer),
      desktop.tier === desktop.tierAfterwards ? desktop.tier : `${desktop.tier} → ${desktop.tierAfterwards}`,
      frames(desktop.frameTimes.hero),
      frames(desktop.frameTimes.platform),
      frames(desktop.frameTimes.scrolling),
      `${desktop.visit.platforms - new Set(desktop.visit.failures.map((f) => f.match(/\d+/)[0])).size} of ${desktop.visit.platforms}`,
      `${viewer.filter(Boolean).length} of ${viewer.length}`,
      note.length ? `${note.length - noteFailed.length} of ${note.length}${noteFailed.length ? ` (not: ${noteFailed.join(', ')})` : ''}` : 'not checked',
      missing.join(', ') || 'none',
      count(desktop.problems.length + phone.problems.length, 'problem'),
      `${phone.noSidewaysScroll ? 'no' : 'YES'}; ${phone.visit.platforms - new Set(phone.visit.failures.map((f) => f.match(/\d+/)[0])).size} of ${phone.visit.platforms}`,
    ];
  });
}

const out = ['# Results of the checks', '', 'Written by `npm run report:checks` from the other files in this folder. Do not edit by hand.', ''];

// --- Browser engines ---------------------------------------------------------------------
// One file per way of running check-browsers.mjs; a file is listed only when that run was made.
const runs = [
  ['browser-check.json', 'headless'],
  ['browser-check-headed.json', 'headed'],
  ['browser-check-deployed.json', 'headless, deployed site'],
  ['browser-check-deployed-headed.json', 'headed, deployed site'],
]
  .map(([file, mode]) => ({ file, mode, report: load(file) }))
  .filter((run) => run.report);
if (runs.length) {
  out.push(
    '## Three browser engines',
    '',
    'From `npm run check:browsers`; `-- --headed` opens windows, and a site address as an argument checks a deployed copy of the site instead of the code in this folder.',
    '',
    ...runs.map((run) => `- \`${run.file}\`: ${run.mode}, ${run.report.date}, ${run.report.site}`),
    '',
    'A headless browser has no window and may draw with software instead of the graphics card; a headed one is a normal window. Frame times are the typical frame in ms with a slow frame in brackets (95 of 100 frames are faster); 16.7 ms is 60 frames per second.',
    '',
    table(
      ['Engine', 'Mode', 'Graphics hardware as reported', 'Quality tier', 'Frames: hero', 'Frames: platform', 'Frames: scrolling', 'Platforms arrived with a drawn backdrop', 'Viewer keyboard checks', 'Art note keyboard checks', 'Missing features', 'Console and network', 'Phone size: sideways scroll; platforms arrived'],
      runs.flatMap((run) => engineRows(run.report, run.mode)),
    ),
    '',
  );
  const problems = runs.flatMap((run) =>
    Object.entries(run.report.engines).flatMap(([name, e]) => [...e.desktop.problems, ...e.phone.problems, ...e.desktop.visit.failures, ...e.phone.visit.failures].map((p) => `- ${name} (${run.mode}): ${p}`)),
  );
  out.push(problems.length ? `Problems reported:\n\n${problems.join('\n')}` : 'No console errors, failed requests or platforms that failed to arrive in any engine or run.', '');

  // Runs made before this check existed have no `motion` and are left out.
  const yes = (ok) => (ok ? 'yes' : 'NO');
  const motionRows = runs.flatMap((run) =>
    Object.entries(run.report.engines).flatMap(([name, engine]) =>
      [['desktop', engine.desktop], [`phone size, ${engine.phone.screenWidth} px wide`, engine.phone]]
        .filter(([, screen]) => screen.motion)
        .map(([screen, { motion }]) => [`${name} ${engine.version}`, run.mode, screen, motion.samples, yes(motion.onePiece), `${motion.maxLeanDeg}°`, yes(motion.levelAfterwards), yes(motion.wholePixelsWhenLevel), `${motion.deckRoomPx} px`]),
    ),
  );
  if (motionRows.length) {
    out.push(
      '### Each platform flies as one piece',
      '',
      'The same command flings the page (4 px per millisecond for 1.2 s) and reads every platform near the screen on every frame for 4 s. "One piece": the hull (keel, fins, thrusters) and the deck never had a transform of their own, so they can only move with the platform. "Room beside a deck": the least distance between a landed deck and the nearer edge of the screen; a negative number would mean the lean pushed text off the screen.',
      '',
      table(['Engine', 'Mode', 'Screen', 'Readings', 'One piece', 'Greatest lean', 'Level after the fling', 'On whole pixels when level', 'Least room beside a deck'], motionRows),
      '',
    );
  }
}

// --- Accessibility rules and contrast ----------------------------------------------------------
const accessibility = load('browser-check.json')?.accessibility;
if (accessibility) {
  const states = { top: 'Top of the page', artNoteOpen: 'Note about the artwork open', allPlatformsShown: 'All platforms shown', viewerOpen: 'Hologram viewer open' };
  out.push(
    '## Accessibility rules (axe-core, Chromium)',
    '',
    table(
      ['State of the page', 'Rules passed', 'Violations', 'Left for a person to judge'],
      // A report written before a state was audited does not have it.
      Object.entries(states).filter(([key]) => accessibility[key]).map(([key, label]) => {
        const a = accessibility[key];
        const list = (items) => items.map((item) => `${item.id} (${item.nodes})`).join(', ') || 'none';
        return [label, a.rulesPassed, list(a.violations), list(a.needsReview)];
      }),
    ),
    '',
    '## Text contrast, measured from pixels',
    '',
    'axe cannot judge text over gradients and a moving scene, so each text is photographed three times: with its letters black, white and transparent. The first two show where the letters are, whatever is behind them; the third shows what is drawn immediately next to them, which is what a letter is read against ([W3C technique G18](https://www.w3.org/WAI/WCAG22/Techniques/general/G18), test procedure). "Typical" is the contrast against the median of those pixels, "near-worst" against the 5 % of them that give the least. WCAG AA asks for 4.5:1, or 3:1 for large text. "Backdrop" is the relative luminance of those pixels (0 is black, 1 is white): the median, then the brightest.',
    '',
  );
  /** The cells every contrast row has: size, required, typical, near-worst, passes, backdrop. */
  const measured = (c) => [`${c.fontSizePx} px`, `${c.required}:1`, `${c.typical}:1`, `${c.nearWorst}:1`, c.passes ? 'yes' : 'NO', c.backdropMedian === undefined ? '' : `${c.backdropMedian}, ${c.backdropMax}`];
  /** The same cells for a text that could not be measured: empty but for the reason ("not shown" on a small screen, say). */
  const unmeasured = (c) => ['', '', '', '', c.missing, ''];

  // Reports written before the open scene was measured apart have no `sceneContrast`.
  const scene = accessibility.sceneContrast;
  if (scene) {
    const shown = scene.filter((c) => !c.missing);
    const failing = shown.filter((c) => !c.passes);
    // The same measurement of the site as it was before the hero text got its
    // halo and shade, kept for comparison: { date, rows } with rows like `scene`.
    const before = load('scene-contrast-before.json');
    const earlier = (c) => before?.rows.find((b) => b.selector === c.selector && b.screen === c.screen);
    /** "1.16:1 (fails)", or the reason there is no number. */
    const verdict = (m) => (!m ? '' : m.missing ? m.missing : `${m.nearWorst}:1 (${m.passes ? 'passes' : 'fails'})`);
    const beforeShown = before?.rows.filter((b) => !b.missing) ?? [];
    out.push(
      '### Text over the open scene',
      '',
      'The hero, the buttons of the heads-up display and the footer have the 3D scene itself behind them (the line about the artwork, the buttons that open its note and the buttons of the heads-up display through a dark surface of their own that is not fully opaque). Each is measured on a page of its own per screen size, on the highest quality tier (it adds the glow, so the backdrop is at its brightest; the phone size on the lowest tier, which a phone gets), at five moments of the moving scene. "Near-worst" is that of the worst moment, and a text passes only if it passes at every moment. "Over white" is the near-worst contrast with the scene replaced by pure white, the brightest it could ever be.',
      '',
      `${shown.length - failing.length} of ${shown.length} measured texts pass.${failing.length ? ` Failing: ${failing.map((c) => `\`${c.selector}\` at ${c.screen}`).join(', ')}.` : ''}`,
      '',
      ...(before
        ? [
            `The "before" columns are the same measurement on ${before.date}, before the text over the scene got a dark rim and halo, and the hero a shade behind its lower lines (\`scene-contrast-before.json\`): ${beforeShown.filter((b) => b.passes).length} of ${beforeShown.length} measured texts passed then.`,
            '',
          ]
        : []),
      table(
        ['Text (CSS selector)', 'Screen', 'Quality tier', 'Size', 'Required', 'Typical', 'Near-worst', 'Passes', 'Backdrop: median, brightest', 'Over white', ...(before ? ['Near-worst before', 'Over white before'] : [])],
        scene.map((c) => [
          `\`${c.selector}\``,
          c.screen,
          c.quality,
          ...(c.missing ? unmeasured(c) : measured(c)),
          verdict(c.overWhite),
          ...(before ? [verdict(earlier(c)), verdict(earlier(c)?.overWhite)] : []),
        ]),
      ),
      '',
      '### Text on the platforms, in the viewer and in the note about the artwork',
      '',
      'This text has a surface of its own behind it (a deck, the viewer, the note). Measured once, at 1440 × 900.',
      '',
    );
  }
  out.push(
    table(
      ['Text (CSS selector)', 'Size', 'Required', 'Typical', 'Near-worst', 'Passes', 'Backdrop: median, brightest'],
      accessibility.contrast.map((c) => [`\`${c.selector}\``, ...(c.missing ? unmeasured(c) : measured(c))]),
    ),
    '',
  );
}

// --- Ways of protecting the hero's text, compared -----------------------------------------------
const protection = load('text-protection.json');
if (protection) {
  /** "1.5:1 (`.hero__cue span` at 390 × 844)": the lowest near-worst contrast among rows, and where. */
  const lowest = (rows, pick) => {
    const worst = rows.reduce((a, b) => (pick(b) < pick(a) ? b : a));
    return `${pick(worst)}:1 (\`${worst.selector}\` at ${worst.screen})`;
  };
  out.push(
    "### Ways of protecting the hero's text, compared",
    '',
    `From \`npm run compare:text-protection\` (${protection.date}, \`text-protection.json\`): the hero's five lines at ${protection.screens.length} screen sizes and ${protection.moments} moments each, measured as above, for the site as it is and for the alternatives. Each alternative is the same page with one style rule swapped in, on the same paused moments of the scene. "In the scene" counts line-and-screen pairs that meet their minimum at every moment. "Over white" counts the same for the tagline, the lead line, its link and the scroll cue with the scene replaced by pure white; the eyebrow, which has no shade behind it in any of these, is counted apart.`,
    '',
    table(
      ['Way of protecting the text', 'Pass in the scene', 'Lowest near-worst in the scene', 'Pass over white', 'Lowest near-worst over white', 'Eyebrow passes over white'],
      protection.candidates.map(({ name }) => {
        const mine = protection.rows.filter((row) => row.candidate === name && !row.missing);
        const gated = mine.filter((row) => row.selector !== '.hero__eyebrow' && row.overWhite);
        const eyebrow = mine.filter((row) => row.selector === '.hero__eyebrow' && row.overWhite);
        return [
          name,
          `${mine.filter((row) => row.passes).length} of ${mine.length}`,
          lowest(mine, (row) => row.nearWorst),
          `${gated.filter((row) => row.overWhite.passes).length} of ${gated.length}`,
          lowest(gated, (row) => row.overWhite.nearWorst),
          `${eyebrow.filter((row) => row.overWhite.passes).length} of ${eyebrow.length}`,
        ];
      }),
    ),
    '',
  );
  const unmeasuredRows = protection.rows.filter((row) => row.missing);
  if (unmeasuredRows.length) out.push(`Not measured: ${unmeasuredRows.map((row) => `\`${row.selector}\` at ${row.screen} for "${row.candidate}" (${row.missing})`).join('; ')}.`, '');
}

// --- Slow devices ------------------------------------------------------------------------------
const slow = load('slow-devices.json');
const slowBefore = load('slow-devices-before.json');
if (slow) {
  const groups = {
    integrated: 'Integrated graphics (desktop window 1440 × 900)',
    phone: 'Phone-sized page (Pixel 7 emulation, integrated graphics) with the processor slowed down',
    software: 'No graphics card (software rendering)',
  };
  out.push(
    '## Slower hardware',
    '',
    `From \`npm run measure:slow-devices\` (${slow.date}, \`slow-devices.json\`)${slowBefore ? `; the "before" columns are the same script run on ${slowBefore.date} before the two speed fixes (\`slow-devices-before.json\`)` : ''}. Frame times as above: typical (slow) in ms, for hero / platform / scrolling. These are absolute numbers and move with whatever else the machine is running at the time, the software-rendering rows most; to compare two versions of the site, measure them in turn (below).`,
    '',
  );
  for (const [key, label] of Object.entries(groups)) {
    const cells = (r) => (r ? ['hero', 'platform', 'scrolling'].map((k) => frames(r.frameTimes[k])).join(' / ') : '');
    out.push(
      `### ${label}`,
      '',
      `Hardware: ${hardware(slow[key][0]?.hardware)}.`,
      '',
      table(
        ['Quality', 'Processor slowdown', 'Pixel ratio', 'Tier at start → end', ...(slowBefore ? ['Before'] : []), 'Frames'],
        slow[key].map((r, i) => [r.quality, `${r.cpuSlowdown}×`, r.pixelRatio, `${r.tierAtStart} → ${r.tierAtEnd}`, ...(slowBefore ? [cells(slowBefore[key][i])] : []), cells(r)]),
      ),
      '',
    );
  }
}

// --- Two variants measured in turn (measure-in-turn.mjs) --------------------------------------------
/** The middle value of a list of numbers (the mean of the two middle ones for an even count). */
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
}
/** The table of an in-turn report: per situation and reading, the frames each variant drew in each round and (in brackets) their median. */
function inTurnTable(report) {
  const readings = { hero: 'Hero (no platform on the screen)', platform: 'At rest on a platform', scrolling: 'Scrolling' };
  const cell = (runsOf, reading) => {
    const counts = runsOf.map((run) => run[reading].frames);
    return `${counts.join(', ')} (${median(counts)})`;
  };
  return table(
    ['Situation', 'Reading', ...report.variants],
    report.situations.flatMap((s) => Object.entries(readings).map(([key, label]) => [s.name, label, ...report.variants.map((variant) => cell(s.runs.filter((run) => run.variant === variant), key))])),
  );
}
const IN_TURN = 'The two are measured alternately, and each round swaps which goes first, so that whatever else the machine is doing falls on both alike. The numbers are frames drawn in 4 s, one per round, with the median in brackets; 240 is 60 frames per second. More is better.';

const layer = load('platform-layer.json');
if (layer) {
  out.push(
    '## Platform layer',
    '',
    `From \`npm run measure:platform-layer\` (${layer.date}, \`platform-layer.json\`, ${count(layer.rounds, 'round')}). Each platform near the screen gets a layer of its own (\`will-change: transform\` in \`src/styles/motion.css\`), so the browser moves a finished picture instead of painting the platform again on every frame. Here the same code runs with the layer taken away and with it. ${IN_TURN}`,
    '',
    inTurnTable(layer),
    '',
  );
  // The comparison is only trusted if the page reported the value each variant was meant to have.
  const wrong = layer.situations.flatMap((s) => s.runs.filter((run) => (run.willChange === 'transform') !== (run.variant === 'layer')).map((run) => `- ${s.name}, round ${run.round + 1}, "${run.variant}": the page reported \`will-change: ${run.willChange}\``));
  out.push(wrong.length ? `The switch did not take effect in:\n\n${wrong.join('\n')}` : 'In every run the page reported the `will-change` value its variant was meant to have.', '');
}

// One file per comparison: build-comparison.json, and build-comparison-<name>.json for those kept under a name.
const comparisons = readdirSync(RESULTS).filter((file) => /^build-comparison(-.+)?\.json$/.test(file)).sort();
if (comparisons.length) out.push('## Two builds in turn', '');
for (const file of comparisons) {
  const builds = load(file);
  out.push(
    `From \`npm run measure:builds\` (${builds.date}, \`${file}\`, ${count(builds.rounds, 'round')}): two built copies of the site, ${builds.variants.map((v) => `\`${v}\``).join(' and ')}. ${IN_TURN}`,
    '',
    inTurnTable(builds),
    '',
  );
}

// --- Screen reader ---------------------------------------------------------------------------------
if (existsSync(`${RESULTS}nvda-transcript.txt`)) {
  const lines = readFileSync(`${RESULTS}nvda-transcript.txt`, 'utf8').split('\n');
  out.push(
    '## Screen reader',
    '',
    `From \`npm run check:screen-reader\`: ${lines[1].replace(/^# /, '')}. ${lines.find((l) => /utterances\.$/.test(l)).replace(/^# /, '')} What NVDA said is in [nvda-transcript.txt](nvda-transcript.txt); the page's full reading order, as the browser gives it to a screen reader, is in [aria-snapshot.yml](aria-snapshot.yml)${existsSync(`${RESULTS}aria-snapshot-art-note.yml`) ? ', and that of the note about the artwork, which is part of it only while the note is open, in [aria-snapshot-art-note.yml](aria-snapshot-art-note.yml)' : ''}.`,
    '',
  );
}

writeFileSync(`${RESULTS}README.md`, `${out.join('\n').trimEnd()}\n`);
console.log('wrote results/README.md');
