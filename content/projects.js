// content/projects.js — per-project metadata that is NOT part of the owner's text.
//
// Global context: titles, links and body text come from content/source.md
// (parsed by build/load-content.js). This file adds what the source cannot
// carry: which animated backdrop to draw, whether a live GitHub Pages site
// exists, the current repository name when a repo was renamed, and the figures
// shown in the hologram viewer. (README top-up text lives in content/topups.js.)
//
// The list is in the same order as content/source.md; build/load-content.js
// checks that each `slug` equals the repo name in the owner's link.
//
// Fields:
//   slug    - repo name exactly as it appears in the owner's link
//   repo    - current repo name, only when it differs from `slug` (renamed repo)
//   sketch  - id of the animated backdrop module in src/sketches/
//   pages   - true when https://burnycoder.github.io/<repo>/ exists
//   figures - hologram figures: paths inside the repository. `npm run fetch:figures`
//             downloads them at the pinned commit (see scripts/fetch-figures.mjs).

// GitHub account that owns every project repository.
export const OWNER = 'BurnyCoder';

export const projectMeta = [
  {
    slug: 'verifiable-mechanistic-interpretability-by-grading-explanations-using-simulations',
    sketch: 'twin-networks',
    pages: true,
    figures: [
      { path: 'reports/figures/architecture.png' },
      { path: 'reports/figures/ladder_T0.png' },
    ],
  },
  {
    slug: 'geometry-of-representations-of-mathematics-in-llms',
    sketch: 'axiom-lattice',
    pages: true,
    figures: [
      { path: 'reports/figures/architecture.png' },
      { path: 'reports/figures/hero.png' },
    ],
  },
  {
    slug: 'topology-of-neural-geometry-in-llm-mechanistic-interpretability',
    sketch: 'persistent-loops',
    pages: true,
    figures: [
      { path: 'docs/figures/fig_pipeline.png' },
      { path: 'docs/figures/fig_highlights.png' },
    ],
  },
  {
    slug: 'training-facts-into-llms',
    sketch: 'lora-fact',
    pages: true,
    figures: [
      { path: 'docs/assets/overview-card.svg' },
      { path: 'docs/assets/results-overview.svg' },
    ],
  },
  {
    slug: 'reinforcement-learning-locomotion-steering-vectors',
    sketch: 'steered-walker',
    pages: true,
    figures: [
      { path: 'reports/ant-publication/figures/architecture.png' },
      { path: 'reports/ant-publication/figures/trajectories.png' },
    ],
  },
  // Renamed on GitHub; the site links to the current name.
  {
    slug: 'jarvis-waifu-supervisor',
    repo: 'deep-work-jarvis-waifu-supervisor',
    sketch: 'deep-work-eye',
    pages: false,
    figures: [
      { path: 'docs/assets/walkthrough/live-session.png' },
      { path: 'docs/assets/walkthrough/csv-progress.png' },
    ],
  },
  // Renamed on GitHub; the site links to the current name.
  { slug: 'agents-md', repo: 'ai-ml-scientist-researcher-agents-md', sketch: 'science-loop', pages: false },
  {
    slug: 'auto-eureka-scientist-agent-harness',
    sketch: 'phase-ring',
    pages: true,
    figures: [
      { path: 'docs/images/architecture.png' },
      { path: 'reports/figures/luna/figures/accuracy.png' },
    ],
  },
  {
    slug: 'auto-but-actually-fact-checker-evaluator',
    sketch: 'claim-bars',
    pages: false,
    figures: [
      { path: 'docs/images/app.png' },
      { path: 'reports/figures/fig1_balanced_accuracy.png' },
    ],
  },
  {
    slug: 'auto-fact-checker-of-websites-apps',
    sketch: 'underline-agents',
    pages: true,
    figures: [
      { path: 'reports/figures/architecture.png' },
      { path: 'reports/figures/confirmatory_accuracy.png' },
    ],
  },
  {
    slug: 'reinforcement-learning-in-trackmania-like-racing-game',
    sketch: 'ribbon-track',
    pages: true,
    figures: [
      { path: 'reports/figures/diagram_system.png' },
      { path: 'reports/figures/summary_social.png' },
    ],
  },
  {
    slug: 'verifying-verifier-of-verifier-llm-reinforcement-learning',
    sketch: 'judge-chain',
    pages: true,
    figures: [
      { path: 'docs/assets/architecture.png' },
      { path: 'docs/assets/twitter-summary.png' },
    ],
  },
  {
    slug: 'top-ai-papers-visualized-alphaxiv',
    sketch: 'paper-atlas',
    pages: true,
    figures: [
      { path: 'reports/figures/architecture.png' },
      { path: 'reports/experiments/2026-11-30-all/seed-42/social.png' },
    ],
  },
  {
    slug: 'phylogenetic-geometry-of-tree-of-life-in-llms-mechanistic-interpretability',
    sketch: 'species-tree',
    pages: true,
    figures: [
      { path: 'reports/figures/architecture.png' },
      { path: 'reports/figures/overview.png' },
    ],
  },
  {
    slug: 'circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas',
    sketch: 'circuit-stack',
    pages: true,
    figures: [
      { path: 'docs/img/explorer-nn.jpg' },
      { path: 'docs/img/grokking-progress.jpg' },
    ],
  },
  {
    slug: 'occams-razor-reinforcement-learning-llm-as-a-judge',
    sketch: 'occam-traces',
    pages: true,
    figures: [
      { path: 'site/figures/architecture.png' },
      { path: 'site/figures/occam-seed17-pilot.png' },
    ],
  },
  {
    slug: 'truth-through-multi-agentic-good-faith-disagreement',
    sketch: 'crux-ring',
    pages: true,
    figures: [
      { path: 'reports/figures/fig3_pareto_compute.png' },
      { path: 'reports/figures/fig1_track_a_accuracy_brier.png' },
    ],
  },
  { slug: 'quantum-gravity-bench', sketch: 'causal-set', pages: true },
  {
    slug: 'explanatory-power-reinforcement-learning-llm-as-a-judge',
    sketch: 'criteria-radar',
    pages: true,
    figures: [
      { path: 'reports/figures/architecture_diagram.png' },
      { path: 'reports/figures/nine_criteria_radar.png' },
    ],
  },
  {
    slug: 'general-physics-attention-residuals-transformer',
    sketch: 'depth-attention',
    pages: true,
    figures: [
      { path: 'assets/architecture.svg' },
      { path: 'reports/animations/trained_radiative_flow.gif' },
    ],
  },
];
