// scripts/check-screen-reader.mjs — what a real screen reader says on the site.
//
// Global context: the accessibility rules (axe, in check-browsers.mjs) only
// test what a rule can detect. This script runs NVDA, the free Windows screen
// reader, against the site in a visible Chromium window and writes down what
// NVDA speaks, so the wording a blind visitor hears can be read and reviewed.
//
// Local explanation:
//   - NVDA runs with its "No speech" synthesiser, so the machine stays silent,
//     and with input/output logging, which writes every utterance to its log;
//   - when a page loads, NVDA reads it from top to bottom by itself ("say
//     all"); after that the script presses Tab and Enter in the browser, and
//     NVDA announces each control that receives focus;
//   - the log is turned into results/nvda-transcript.txt: the script's actions
//     and NVDA's utterances in the order they happened.
// Sources: https://download.nvaccess.org/documentation/userGuide.html#CommandLineOptions
//          https://download.nvaccess.org/documentation/userGuide.html#LogViewer
//
// Limits: one screen reader with one browser, on Windows; nobody listened to
// it (the transcript is text); NVDA's own reading keys (arrows, heading and
// landmark jumps) are not pressed, because keys sent to the page by the
// browser's automation do not pass through NVDA's keyboard hook; and the
// reading of the whole page stops after NVDA's first ten lines, because the
// silent synthesiser never reports that a line has been spoken. The complete
// reading order is in results/aria-snapshot.yml (made by check-browsers.mjs),
// the browser's accessibility tree, which is what NVDA reads from.
//
// Privacy: NVDA speaks about whichever window is in front. The transcript
// keeps only what was spoken while this script's browser window was open, and
// stops if another window comes to the front, so nothing else on the desktop
// ends up in a results file. Do not use the computer during the run.
//
// Usage (Windows):
//   npm run dev                                        (in another terminal)
//   set NVDA_PATH=<folder that holds nvda.exe>         (a portable copy is enough)
//   npm run check:screen-reader                        (optionally: -- <site url>)
// Opens a browser window for about a minute. NVDA must not already be running.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { DEV_SITE, openSite } from './browser-helpers.mjs';

const SITE = process.argv[2] ?? DEV_SITE;
const RESULTS = fileURLToPath(new URL('../results/', import.meta.url));
const NVDA = join(process.env.NVDA_PATH ?? '', 'nvda.exe');
if (!existsSync(NVDA)) throw new Error('Set NVDA_PATH to the folder that holds nvda.exe');

/** NVDA settings for this run: silent, no dialogs, nothing sent to its maker. */
const SETTINGS = `[general]
	showWelcomeDialogAtStartup = False
	playStartAndExitSounds = False
	askToExit = False
[update]
	autoCheck = False
	startupNotification = False
	askedAllowUsageStats = True
	allowUsageStats = False
[speech]
	synth = silence
`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** Milliseconds since local midnight: the clock NVDA's log lines carry. */
const clock = (date = new Date()) => ((date.getHours() * 60 + date.getMinutes()) * 60 + date.getSeconds()) * 1000 + date.getMilliseconds();

/** Start NVDA with a throwaway configuration and wait until it is ready. */
async function startNvda() {
  const folder = mkdtempSync(join(tmpdir(), 'lab-nvda-'));
  writeFileSync(join(folder, 'nvda.ini'), SETTINGS);
  const log = join(folder, 'nvda.log');
  // --minimal: no sounds, no windows. --no-sr-flag: do not tell the rest of the
  // system that a screen reader is running. Log level 12 is "input/output".
  spawn(NVDA, ['--minimal', '--no-sr-flag', `--config-path=${folder}`, `--log-file=${log}`, '--log-level=12'], { detached: true, stdio: 'ignore' }).unref();
  for (let attempt = 0; attempt < 120; attempt++) {
    if (existsSync(log) && readFileSync(log, 'utf8').includes('NVDA initialized')) return { folder, log };
    await sleep(500);
  }
  throw new Error('NVDA did not start');
}

/** Ask the running NVDA to quit and wait until it has. */
async function stopNvda() {
  spawnSync(NVDA, ['--quit']);
  for (let attempt = 0; attempt < 40 && spawnSync(NVDA, ['--check-running']).status === 0; attempt++) await sleep(500);
}

/**
 * The utterances in an NVDA log, each with the time of day it was spoken.
 * A log entry is a header line "LEVEL - module (HH:MM:SS.mmm) - thread:" and
 * then the message; speech is logged as "Speaking [...]", a Python list of
 * the spoken strings mixed with commands for the synthesiser.
 * @param {string} text - the log
 * @returns {{at:number, text:string}[]}
 */
function utterances(text) {
  const out = [];
  let at = 0;
  for (const line of text.split(/\r?\n/)) {
    const header = line.match(/^\w+ - \S+ \((\d\d):(\d\d):(\d\d)\.(\d+)\)/);
    if (header) {
      at = ((+header[1] * 60 + +header[2]) * 60 + +header[3]) * 1000 + +header[4].slice(0, 3);
    } else if (line.startsWith('Speaking [')) {
      const spoken = line
        .replace(/\b\w+Command\s*\([^)]*\)|CancellableSpeech\s*\([^)]*\)/g, '') // synthesiser commands
        .match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g); // the Python string literals that remain
      if (spoken) out.push({ at, text: spoken.map((s) => s.slice(1, -1).replace(/\\(['"\\])/g, '$1')).join(' | ') });
    }
  }
  return out;
}

async function main() {
  mkdirSync(RESULTS, { recursive: true });
  const nvda = await startNvda();
  /** What the script did, with the time of day, to be merged with the utterances. */
  const actions = [];
  const note = (text) => actions.push({ at: clock(), text: `>>> ${text}` });
  let versions = '';
  /** Title of the page: NVDA announces "<title> - <browser> | window" for its window. */
  let pageTitle = '';
  /** Time of day at which the browser was closed: nothing spoken later belongs to the site. */
  let end = Infinity;
  try {
    // A visible window: NVDA only speaks about the window in the foreground.
    const browser = await chromium.launch({ headless: false, args: ['--force-renderer-accessibility'] });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.bringToFront();
    note(`open ${SITE}`);
    await openSite(page, SITE);
    pageTitle = await page.title();
    await sleep(6000); // NVDA starts reading the loaded page from the top by itself

    const press = async (key, times = 1, wait = 350) => {
      for (let i = 0; i < times; i++) {
        note(`press ${key}`);
        await page.keyboard.press(key);
        await sleep(wait);
      }
    };
    // From the top of the page through the heads-up display, the hero and the first platform.
    await page.evaluate(() => window.scrollTo(0, 0));
    await press('Tab', 30);
    // The pause button changes its name when used.
    note('focus the pause button');
    await page.locator('.hud__pause').focus();
    await sleep(500);
    await press('Enter', 2, 1200);
    // The note about the artwork: open it from the heads-up display, move into
    // it (its close button is the only control inside), close it.
    note('focus the "About the art" button of the heads-up display');
    await page.locator('.hud [popovertarget]').focus();
    await sleep(700);
    await press('Enter', 1, 2500);
    await press('Tab', 1, 1200);
    await press('Escape', 1, 1500);
    // The hologram viewer of the first project: open, move inside (three Tabs
    // reach its last control; a fourth would leave the page for the browser's
    // own toolbar), step to the next figure, close.
    note('focus the hologram button of platform 1');
    await page.locator('[data-hologram="1"]').focus();
    await sleep(700);
    await press('Enter', 1, 2500);
    await press('Tab', 3, 600);
    await press('ArrowRight', 1, 2000);
    await press('Escape', 1, 1500);
    versions = `Chromium ${browser.version()}`;
    end = clock();
    await browser.close();
  } finally {
    await stopNvda();
  }

  const log = readFileSync(nvda.log, 'utf8');
  const nvdaVersion = log.match(/NVDA version (\S+)/)?.[1] ?? 'unknown';
  const start = actions[0].at;
  let spoken = utterances(log).filter((u) => u.at >= start && u.at <= end);
  // NVDA announces a window that comes to the front as "<title> | window". The
  // script's own window carries the page's title, or the browser's name while
  // the page is still loading.
  const isWindow = (u) => /\| window$/.test(u.text);
  const isOurs = (u) => u.text.includes(pageTitle) || /Chrome for Testing|Chromium/.test(u.text);
  // Before our window is announced NVDA may still be talking about the window that was in front.
  const first = spoken.findIndex((u) => isWindow(u) && isOurs(u));
  spoken = first < 0 ? [] : spoken.slice(first);
  // Another window came to the front: what NVDA said from then on is not about the site.
  const foreign = spoken.findIndex((u) => isWindow(u) && !isOurs(u));
  if (foreign >= 0) {
    actions.push({ at: spoken[foreign].at, text: '>>> another window came to the front: the transcript stops here' });
    spoken = spoken.slice(0, foreign);
  }
  const lines = [...actions, ...spoken]
    .filter((entry) => foreign < 0 || entry.at <= actions.at(-1).at)
    .sort((a, b) => a.at - b.at)
    .map((entry) => `[${((entry.at - start) / 1000).toFixed(1).padStart(5)} s] ${entry.text}`);
  const header = [
    '# What NVDA spoke on the site (made by scripts/check-screen-reader.mjs).',
    `# NVDA ${nvdaVersion} with ${versions}, ${new Date().toISOString().slice(0, 10)}, ${SITE}`,
    '# Lines starting with >>> are what the script did; the others are NVDA\'s utterances,',
    '# with " | " between the pieces of one utterance. Times are seconds since the page was opened.',
    `# ${spoken.length} utterances.`,
  ];
  writeFileSync(`${RESULTS}nvda-transcript.txt`, `${[...header, ...lines].join('\n')}\n`);
  rmSync(nvda.folder, { recursive: true, force: true, maxRetries: 5 });
  console.log(`wrote results/nvda-transcript.txt (${spoken.length} utterances)`);
}

await main();
