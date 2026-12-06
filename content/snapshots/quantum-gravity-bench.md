# Quantum Gravity Bench

**LLMs are solving Riemann hypothesis, but are they solving the biggest problems in physics? Let's measure it using quantum gravity bench: Can an AI system originate a novel theory of quantum gravity that the physics community accepts as a research programme on the level of loop quantum gravity, causal sets, causal dynamical triangulations or string theory? A grand-challenge benchmark. Score so far: 0.**

Status (rules v1.0, checked 2026-12-03): **0 of 9 tracked AI labs have passed.**

Website: **https://burnycoder.github.io/quantum-gravity-bench/**

## Why this benchmark

- **No Planck-scale collider needed.** The Planck energy (≈1.22 × 10¹⁹ GeV, [CODATA 2022](https://physics.nist.gov/cgi-bin/cuu/Value?plkmc2gev))
  is about 10¹⁵ times the LHC record collision energy. The site's calculator works out what a collider at that energy
  would take: a ring with a bending radius of roughly 260 light-years at LHC-strength dipoles, or a linear collider about
  12,900 light-years long at 100 MV/m. The physics comes from the
  [PDG 2025 accelerator review](https://pdg.lbl.gov/2025/reviews/rpp2025-rev-accel-phys-colliders.pdf). No direct test
  is in sight, so whether physicists take a theory up as a research programme is the bar we can actually measure.
- **It rewards filtering.** To pass, a lab has to put forward work that independent physicists find worth building on.
  Flooding arXiv does not get there.
- **Problem-solving benchmarks measure solving posed problems, not originating theories.** Scores are rising fast:
  the best base model reached 5.7% on [CritPt](https://arxiv.org/abs/2509.26574v3) in 2025, while a tool-using agent
  scored 98% on [TheoPhysEval](https://arxiv.org/abs/2610.16733) in 2026 (its authors infer significant memorization of
  the literature). We know of no benchmark for originating a research programme. The site's Context section cites the
  sources.

## Rules v1.0 (summary; the website is authoritative)

- **Win condition.** All four must hold:
  - the theory is *novel*;
  - it has a quantized gravity sector and recovers general relativity in the classical limit;
  - it has **attribution class A** (AI-originated);
  - it reaches milestone **M5**.
- **Attribution classes** (our own scheme, inspired by the contribution categories of the
  [AI contributions to Erdős problems wiki](https://github.com/teorth/erdosproblems/wiki/AI-contributions-to-Erd%C5%91s-problems);
  the wiki has no "undisclosed" category):

  | Class | Meaning |
  |---|---|
  | A | AI-originated |
  | B | Joint |
  | C | AI-assisted |
  | U | Undisclosed |

  The class is taken from the authors' own statement in the paper. Only class A can pass.
- **Milestones:**

  | Milestone | Requirement |
  |---|---|
  | M1 | Public preprint with full derivations and an attribution statement |
  | M2 | Published in a peer-reviewed physics journal |
  | M3 | At least 10 papers from at least 3 independent groups that *build on* the theory |
  | M4 | Invited talk or dedicated session at Loops, GR–Amaldi or Strings |
  | M5 (pass) | Independent flagship review or handbook chapter treating it as a distinct approach, at least 2 years after M2 |

  M5's waiting period follows the [Clay Millennium Prize rules](https://www.claymath.org/millennium-problems/rules/).
- **Anti-gaming.**
  - Independence rules cover authors, institutions, co-authorship and funding.
  - Citation rings are counted as one group.
  - Live [INSPIRE-HEP](https://inspirehep.net) citation counts are shown for context only and never used for scoring.
- **Proposed expert panel.** A blind, journal-style review protocol modelled on the second batch of
  [First Proof](https://arxiv.org/abs/2606.18119).
  It is **unstaffed**: no physicist has joined or endorsed it.

## What is on the site

| Section | Content |
|---|---|
| Hero | Animated causal set: Poisson sprinkling (point count capped for performance) into 1+1 Minkowski spacetime with Hasse links ([Bombelli et al. 1987](https://doi.org/10.1103/PhysRevLett.59.521); sprinkling as in [Surya 2019, §3](https://doi.org/10.1007/s41114-019-0023-1)) |
| Status | Leaderboard for OpenAI, Anthropic, Google DeepMind, xAI, Meta, DeepSeek, Alibaba (Qwen), Moonshot AI and Mistral AI. Watchlist of contested candidates |
| Milestones | M1–M5, independence rules, rules changelog |
| Why not experiment | Energy-gap chart (LHC, FCC-hh, highest-energy cosmic rays, Planck energy) and collider-size calculator |
| Reference programmes | Recognition matrix and timeline for ten approaches, with live INSPIRE citation counts |
| Desiderata, Panel, Context, Limits & FAQ | Each claim cites a source |
| References | 108 entries with DOI, arXiv or primary links |

## Technology

- **Static HTML/CSS with no build step and no dependencies.** All prose and tables are in `site/index.html` and
  readable without JavaScript.
- **JavaScript only adds to the page.** Native ES modules, booted on demand by `site/js/main.js`:

  | Module | What it does |
  |---|---|
  | `causal-set.js` | Canvas hero. Pauses off-screen; static under `prefers-reduced-motion` |
  | `planck.js` | Calculator and log-scale SVG charts. Reads data from the HTML tables |
  | `timeline.js` | SVG timeline built from the `data-events` attributes of the programmes table |
  | `inspire.js` | One batched request to the [INSPIRE REST API](https://github.com/inspirehep/rest-api-doc), 24 h `localStorage` cache, graceful failure |
  | `svg.js` | Shared SVG helpers |

- **Strict Content-Security-Policy.** Only same-origin scripts and styles; the only allowed outside connection is
  `https://inspirehep.net`.
- **Deployment.** GitHub Pages via Actions (`.github/workflows/pages.yml`), on every push to `main`.

## Run locally

```powershell
python -m http.server 8000 -d site
```

Then open http://localhost:8000. A local server is needed, not `file://`, because browsers block ES module imports
from `file://` pages.

## Updating the status

1. **Re-check each lab.** Search arXiv (hep-th, gr-qc), INSPIRE, journals and lab announcements for new
   quantum-gravity candidates.
2. **Add new candidates to the Watchlist.** Assign the attribution class only from the paper's own statement, and
   link both critiques and responses.
3. **Update the dates.** Change every "last checked" date (hero, leaderboard, `<time datetime>` in `#status`). The
   timeline reads its end year from there.
4. **Version the rules.** Any rule change bumps the version and gets a changelog entry, and is never applied
   retroactively.
5. **Fix corrections promptly.** Report them via
   [GitHub issues](https://github.com/BurnyCoder/quantum-gravity-bench/issues).

## Disclaimer and licence

No AI lab, physicist, conference, journal, the Clay Mathematics Institute or the ARC Prize is affiliated with or
endorses this project; lab names are used only to report status.

Text is licensed CC BY 4.0, code MIT (see [LICENSE](LICENSE)).

Author: Libor "Burny" Burian, Hypercurious Lab.
