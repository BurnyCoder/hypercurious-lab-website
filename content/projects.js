// content/projects.js — per-project metadata that is NOT part of the owner's text.
//
// Global context: titles, links and body text come from content/source.md
// (parsed by build/load-content.js). This file adds what the source cannot
// carry: which animated backdrop to draw, whether a live GitHub Pages site
// exists, the current repository name when a repo was renamed, the figures
// shown in the hologram viewer, and the README top-up text.
//
// The list is in the same order as content/source.md; build/load-content.js
// checks that each `slug` equals the repo name in the owner's link.
//
// Fields:
//   slug    - repo name exactly as it appears in the owner's link
//   repo    - current repo name, only when it differs from `slug` (renamed repo)
//   sketch  - id of the animated backdrop module in src/sketches/
//   pages   - true when https://burnycoder.github.io/<repo>/ exists
//   figures - hologram figures (filled by step "figures"; see scripts/fetch-figures.mjs)
//   more    - README top-up paragraphs with provenance (see docs/content-pipeline.md)

// GitHub account that owns every project repository.
export const OWNER = 'BurnyCoder';

export const projectMeta = [
  { slug: 'verifiable-mechanistic-interpretability-by-grading-explanations-using-simulations', sketch: 'twin-networks', pages: true },
  { slug: 'geometry-of-representations-of-mathematics-in-llms', sketch: 'axiom-lattice', pages: true },
  { slug: 'topology-of-neural-geometry-in-llm-mechanistic-interpretability', sketch: 'persistent-loops', pages: true },
  { slug: 'training-facts-into-llms', sketch: 'lora-fact', pages: true },
  { slug: 'reinforcement-learning-locomotion-steering-vectors', sketch: 'steered-walker', pages: true },
  // Renamed on GitHub; the site links to the current name.
  { slug: 'jarvis-waifu-supervisor', repo: 'deep-work-jarvis-waifu-supervisor', sketch: 'deep-work-eye', pages: false },
  // Renamed on GitHub; the site links to the current name.
  { slug: 'agents-md', repo: 'ai-ml-scientist-researcher-agents-md', sketch: 'science-loop', pages: false },
  { slug: 'auto-eureka-scientist-agent-harness', sketch: 'phase-ring', pages: true },
  { slug: 'auto-but-actually-fact-checker-evaluator', sketch: 'claim-bars', pages: false },
  { slug: 'auto-fact-checker-of-websites-apps', sketch: 'underline-agents', pages: true },
  { slug: 'reinforcement-learning-in-trackmania-like-racing-game', sketch: 'ribbon-track', pages: true },
  { slug: 'verifying-verifier-of-verifier-llm-reinforcement-learning', sketch: 'judge-chain', pages: true },
  { slug: 'top-ai-papers-visualized-alphaxiv', sketch: 'paper-atlas', pages: true },
  { slug: 'phylogenetic-geometry-of-tree-of-life-in-llms-mechanistic-interpretability', sketch: 'species-tree', pages: true },
  { slug: 'circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas', sketch: 'circuit-stack', pages: true },
  { slug: 'occams-razor-reinforcement-learning-llm-as-a-judge', sketch: 'occam-traces', pages: true },
  { slug: 'truth-through-multi-agentic-good-faith-disagreement', sketch: 'crux-ring', pages: true },
  { slug: 'quantum-gravity-bench', sketch: 'causal-set', pages: true },
  { slug: 'explanatory-power-reinforcement-learning-llm-as-a-judge', sketch: 'criteria-radar', pages: true },
  { slug: 'general-physics-attention-residuals-transformer', sketch: 'depth-attention', pages: true },
];
