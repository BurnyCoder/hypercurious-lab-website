// scripts/report-checks.mjs — turn the results files into one readable page.
//
// Global context: check-browsers.mjs, measure-slow-devices.mjs and
// check-screen-reader.mjs write raw results into results/. The README, the
// docs and the reviews quote numbers only from the page this script writes,
// results/README.md, so no number is typed by hand and one command
// (`npm run report:checks`) refreshes all of them.
//
// Usage: npm run report:checks      (after the check scripts have run)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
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
      ['Engine', 'Mode', 'Graphics hardware as reported', 'Quality tier', 'Frames: hero', 'Frames: platform', 'Frames: scrolling', 'Platforms arrived with a drawn backdrop', 'Viewer keyboard checks', 'Missing features', 'Console and network', 'Phone size: sideways scroll; platforms arrived'],
      runs.flatMap((run) => engineRows(run.report, run.mode)),
    ),
    '',
  );
  const problems = runs.flatMap((run) =>
    Object.entries(run.report.engines).flatMap(([name, e]) => [...e.desktop.problems, ...e.phone.problems, ...e.desktop.visit.failures, ...e.phone.visit.failures].map((p) => `- ${name} (${run.mode}): ${p}`)),
  );
  out.push(problems.length ? `Problems reported:\n\n${problems.join('\n')}` : 'No console errors, failed requests or platforms that failed to arrive in any engine or run.', '');
}

// --- Accessibility rules and contrast ----------------------------------------------------------
const accessibility = load('browser-check.json')?.accessibility;
if (accessibility) {
  const states = { top: 'Top of the page', allPlatformsShown: 'All platforms shown', viewerOpen: 'Hologram viewer open' };
  out.push(
    '## Accessibility rules (axe-core, Chromium)',
    '',
    table(
      ['State of the page', 'Rules passed', 'Violations', 'Left for a person to judge'],
      Object.entries(states).map(([key, label]) => {
        const a = accessibility[key];
        const list = (items) => items.map((item) => `${item.id} (${item.nodes})`).join(', ') || 'none';
        return [label, a.rulesPassed, list(a.violations), list(a.needsReview)];
      }),
    ),
    '',
    '## Text contrast, measured from pixels',
    '',
    'axe cannot judge text over gradients and a moving scene, so each text is photographed with and without its letters. "Typical" is the contrast of the median letter pixel, "near-worst" that of the 5 % with the least contrast. WCAG AA asks for 4.5:1, or 3:1 for large text.',
    '',
    table(
      ['Text (CSS selector)', 'Size', 'Required', 'Typical', 'Near-worst', 'Passes'],
      accessibility.contrast.map((c) => (c.missing ? [`\`${c.selector}\``, '', '', '', '', 'not found'] : [`\`${c.selector}\``, `${c.fontSizePx} px`, `${c.required}:1`, `${c.typical}:1`, `${c.nearWorst}:1`, c.passes ? 'yes' : 'NO'])),
    ),
    '',
  );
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
    `From \`npm run measure:slow-devices\` (${slow.date}, \`slow-devices.json\`)${slowBefore ? `; the "before" columns are the same script run on ${slowBefore.date} before the two speed fixes (\`slow-devices-before.json\`)` : ''}. Frame times as above: typical (slow) in ms, for hero / platform / scrolling.`,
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

// --- Screen reader ---------------------------------------------------------------------------------
if (existsSync(`${RESULTS}nvda-transcript.txt`)) {
  const lines = readFileSync(`${RESULTS}nvda-transcript.txt`, 'utf8').split('\n');
  out.push(
    '## Screen reader',
    '',
    `From \`npm run check:screen-reader\`: ${lines[1].replace(/^# /, '')}. ${lines.find((l) => /utterances\.$/.test(l)).replace(/^# /, '')} What NVDA said is in [nvda-transcript.txt](nvda-transcript.txt); the page's full reading order, as the browser gives it to a screen reader, is in [aria-snapshot.yml](aria-snapshot.yml).`,
    '',
  );
}

writeFileSync(`${RESULTS}README.md`, `${out.join('\n').trimEnd()}\n`);
console.log('wrote results/README.md');
