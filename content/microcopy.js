// content/microcopy.js — the small playful strings written for the site itself.
//
// Global context: the owner's text lives in content/source.md and is shown as
// given (typos fixed). Everything in THIS file is interface copy added by the
// site: labels, navigation and whimsical touches. Rules for this file:
//   - never a claim about a project or its results;
//   - never rendered inside an element that holds the owner's text.
export const microcopy = {
  // Hero
  labName: 'Hypercurious Lab',
  heroEyebrow: 'Orbiting the galactic collider',
  scrollCue: 'Scroll to fly',

  // Platform chrome
  platformLabel: (n) => `Platform ${String(n).padStart(2, '0')}`,
  dockingBay: (n, total) => `Docking bay ${n} of ${total}`,
  github: 'GitHub',
  liveSite: 'Live site',
  hologram: 'Project hologram',
  fromReadme: 'From the README',

  // HUD
  navLabel: 'Platforms',
  ringMapLabel: 'Collider ring map: jump to a platform',
  collisions: 'collisions observed',
  pauseMotion: 'Pause motion',
  resumeMotion: 'Resume motion',
  /** Read out by screen readers after the pause button was used. */
  motionPaused: 'Motion paused',
  motionResumed: 'Motion resumed',
  backToTop: 'Back to the launch pad',

  // Hologram viewer
  hologramClose: 'Close hologram',
  hologramSource: 'Source file on GitHub',
  hologramPrev: 'Previous figure',
  hologramNext: 'Next figure',
  hologramNav: 'Figures of this project',
  hologramCount: (n, total) => `${n} / ${total}`,
  /** The same for a screen reader, with what the figure shows. */
  hologramStatus: (n, total, alt) => `Figure ${n} of ${total}: ${alt}`,
  // Alt text for a figure whose README gives it none: says where it is from, nothing more.
  figureAlt: (title) => `Figure from the repository of “${title}”`,

  // Occasional pings from the detectors. Pure whimsy, no facts.
  pings: [
    'curiosity boson detected',
    'a robot waved at you',
    'beam is feeling inquisitive',
    'question quark spotted',
    'detector says: hmm, interesting',
    'wonder flux nominal',
    'stray hypothesis in sector 7',
    'the galaxy noticed you scrolling',
  ],

  // Footer
  footerNote: 'Built among the stars. No particles were harmed.',
};
