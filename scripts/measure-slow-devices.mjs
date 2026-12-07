// scripts/measure-slow-devices.mjs — frame times on slower hardware than the
// development machine's graphics card.
//
// Global context: the site promises to stay usable on weak devices through its
// quality tiers (src/core/quality.js). This script measures three situations
// that can be produced on a development laptop:
//
//   integrated  the laptop's integrated graphics instead of its dedicated card
//               (Chromium's --force_low_power_gpu switch), at two pixel ratios;
//   software    no graphics card at all: Chromium's software renderer, which
//               is what a headless browser or a machine with broken drivers uses;
//   phone       a phone-sized, touch, high-pixel-ratio page with the CPU slowed
//               down 4 and 6 times (DevTools CPU throttling).
//
// What it does not measure: a real phone. The "phone" rows slow the processor
// but still draw with the laptop's graphics, which are stronger than a phone's.
// Sources: https://playwright.dev/docs/api/class-cdpsession
//          https://chromedevtools.github.io/devtools-protocol/tot/Emulation/ (method setCPUThrottlingRate)
//          https://chromium.googlesource.com/chromium/src/+/main/gpu/config/gpu_workaround_list.txt
//          (force_low_power_gpu is one of Chromium's graphics settings that can be
//          passed as a command-line switch; every run records the graphics name the
//          browser reports, so the results show whether the switch took effect)
//
// Usage:
//   npm run dev                      (in another terminal)
//   npm run measure:slow-devices     (optionally: -- <site url>)
// Opens visible browser windows for a few minutes. Writes results/slow-devices.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';
import { DEV_SITE, graphicsHardware, openSite, standardFrameTimes } from './browser-helpers.mjs';

const SITE = process.argv[2] ?? DEV_SITE;
const RESULTS = fileURLToPath(new URL('../results/', import.meta.url));
const TIERS = ['high', 'medium', 'low'];

/**
 * One measurement: open the site in a fresh page, optionally slow the CPU, read the frame times.
 * @param {import('playwright').Browser} browser
 * @param {object} options
 * @param {object} options.context - Playwright context options (viewport, pixel ratio, device)
 * @param {string|null} options.quality - a pinned tier, or null to let the site choose and adapt
 * @param {number} [options.cpuSlowdown=1] - DevTools CPU throttling rate
 */
async function measure(browser, { context: contextOptions, quality, cpuSlowdown = 1 }) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  if (cpuSlowdown > 1) {
    const devtools = await context.newCDPSession(page);
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: cpuSlowdown });
  }
  await openSite(page, `${SITE}${quality ? `?quality=${quality}` : ''}`);
  const tierAtStart = await page.evaluate(() => window.__lab.tier);
  const result = {
    quality: quality ?? 'automatic',
    cpuSlowdown,
    hardware: await graphicsHardware(page),
    pixelRatio: await page.evaluate(() => devicePixelRatio),
    viewport: await page.evaluate(() => [innerWidth, innerHeight]),
    tierAtStart,
    frameTimes: await standardFrameTimes(page),
    tierAtEnd: await page.evaluate(() => window.__lab.tier),
  };
  await context.close();
  return result;
}

async function main() {
  mkdirSync(RESULTS, { recursive: true });
  const report = { site: SITE, date: new Date().toISOString().slice(0, 10), integrated: [], software: [], phone: [] };
  const desktop = (pixelRatio) => ({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: pixelRatio });

  // --- Integrated graphics: every tier, at pixel ratio 1 and 2 ---------------------------
  let browser = await chromium.launch({ headless: false, args: ['--force_low_power_gpu'] });
  for (const pixelRatio of [1, 2]) {
    for (const quality of [...TIERS, null]) report.integrated.push(await measure(browser, { context: desktop(pixelRatio), quality }));
  }
  console.log('integrated graphics done');

  // --- Phone-sized page with a slowed-down CPU (same browser: integrated graphics) --------
  for (const cpuSlowdown of [1, 4, 6]) report.phone.push(await measure(browser, { context: { ...devices['Pixel 7'] }, quality: null, cpuSlowdown }));
  await browser.close();
  console.log('slowed-down phone done');

  // --- No graphics card: the software renderer of a headless browser ---------------------
  browser = await chromium.launch();
  for (const quality of [...TIERS, null]) report.software.push(await measure(browser, { context: desktop(1), quality }));
  await browser.close();
  console.log('software rendering done');

  writeFileSync(`${RESULTS}slow-devices.json`, `${JSON.stringify(report, null, 2)}\n`);
  console.log('wrote results/slow-devices.json');
}

await main();
