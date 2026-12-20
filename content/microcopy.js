// content/microcopy.js — the small playful strings written for the site itself.
//
// Global context: the owner's text lives in content/source.md and is shown as
// given (typos fixed). Everything in THIS file is interface copy added by the
// site: labels, navigation and whimsical touches. Rules for this file:
//   - never a claim about a project or its results;
//   - never rendered inside an element that holds the owner's text.
// One block is more than a label: `art` explains what the backdrop depicts. It
// is the owner's own explanation (given on 20 December 2026), worded for the
// site. It describes the artwork and names the fields the projects are in; it
// says nothing about any project's results.
export const microcopy = {
  // Hero
  labName: 'Hypercurious Lab',
  heroEyebrow: 'Orbiting the galactic collider',
  scrollCue: 'Scroll to fly',

  // About the artwork: one line in the hero, and a note that buttons in the
  // hero, the heads-up display and the footer open (build/render-html.js).
  art: {
    /** Always visible in the hero. */
    line: 'The scene behind this page is imaginative futuristic art: future embodied AI systems doing fundamental physics research.',
    /** Label of the buttons that open the note. */
    open: 'About the art',
    /** Heading of the note. */
    title: 'About the artwork',
    intro: 'Everything that moves behind the text is imaginative futuristic art. It imagines a future in which embodied AI systems do fundamental physics research.',
    /** What each thing in the scene stands for. */
    legend: [
      { term: 'The ring', text: 'A particle collider the size of a galaxy, built around the galaxy in the background.' },
      {
        term: 'The flying robots',
        // The last sentence says what the scene shows: src/scene/construction.js and src/robots/fleet.js.
        text: 'AI robots of many different morphologies (body shapes). They are the ones building the collider. Look for them carrying magnet segments and welding them into the ring’s last open stretch.',
      },
      {
        term: 'The flying platforms',
        text: 'Each platform carries one of the lab’s projects: AI and machine learning research, science and engineering. Scrolling flies you from one to the next.',
      },
      { term: 'What is real', text: 'The projects, their texts, links and figures are real. The scene, its collision counter and the detector pings are part of the art.' },
    ],
    /** Name of the note's close button, whose visible glyph is a cross. */
    close: 'Close the note about the artwork',
  },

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
    'fresh weld, still glowing',
    'magnet delivery on its way',
  ],

  // Footer
  footerNote: 'Built among the stars. No particles were harmed.',
};
