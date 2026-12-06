# Geometry of representations of mathematics in LLMs

Modern LLMs are capable of proving the most difficult mathematical problems like the Riemann hypothesis. But how do they do it? 
	
Research in mechanistic interpretability is finding that all sorts of concepts in LLMs are internally in activations represented as various shapes, such as days in a week being represented by a circle, as seen in GoodFire’s neural geometry work. 
	
Here we ask: Do LLMs organize mathematical concepts geometrically? 
	
We find that concepts from abstract algebra form a lattice, with directions corresponding to axioms. 
	
We also explore field maps and ordered chains. 
	
Later we want to understand if different proof strategies being composed also form some manifolds and circuits as the models are solving more complex mathematical problems.

### Intro

**Do LLMs organize mathematics geometrically, the way they put days of the week on a circle?**

[Engels et al. (2024)](https://arxiv.org/abs/2405.14860) found that LLMs represent days of the week and months on *circles*. Others found:
- a "math/code lobe" among sparse-autoencoder features ([Li et al. 2024](https://arxiv.org/abs/2410.19750));
- a 3D spiral for the periodic table ([Lei & Cooper 2025](https://arxiv.org/abs/2502.10871));
- a helix for numbers ([Kantamneni & Tegmark 2025](https://arxiv.org/abs/2502.00873)).

What about **abstract mathematics itself**? Berlioz (2021) used static word embeddings to study relationships among mathematical terms extracted from arXiv papers. One example was whether a term’s position reflects which other terms its definition depends on. [ArGoT, §4](https://arxiv.org/pdf/2109.02801#page=5)

Our literature search found no earlier study that asked these three questions together in LLM residual streams. Are mathematical fields closer when authors more often cross-list papers between them? Do the names in ring and space chains follow the predicted order? Does adding the same axiom to different structures move their representations in a common direction? We preregistered these tests across five open base models. Qwen3.5-2B-Base was the confirmatory model, and the other four tested robustness on the same items. [Related work](reports/state-of-the-art-review.md) · [Frozen preregistration](https://github.com/BurnyCoder/geometry-of-representations-of-mathematics-in-llms/blob/prereg-v1/docs/prereg.md)

## TL;DR

- **What:** a preregistered test of whether LLMs arrange mathematical concepts geometrically. We test for a map of fields, ordered chains of structures, circles for cyclic quantities, and a shared direction for each axiom.
- **How:** each concept is placed last in short prompts. We read the residual stream at its last token in five open base LLMs and compare the geometry with ground truth: how often arXiv papers are cross-listed between fields, prespecified orders of structures, and the axioms each structure satisfies ([architecture](#architecture), [concrete inputs and outputs](#concrete-inputs-and-outputs)).
- **Controls and baselines:**
  - each model's random-init twin (same architecture and tokenizer, no learning);
  - permutation and random-pair nulls;
  - representations of the names alone: spelling, bag of words, and the model's context-free token embeddings;
  - fastText and a text-embedding model ([side-by-side table](#method-vs-baselines-controls-and-ablations)).
- **What holds** ([highlights](#highlights), [scorecard](#scorecard-every-test-in-every-model)):
  - Fields form a map that tracks arXiv cross-listing, beyond the twin and every name-only baseline.
  - The space chain (T0 → … → Hilbert space) is ordered.
- **What fails, or does not hold beyond word form** ([negative and null results](#highlights)):
  - Axiom offsets are about as parallel in the names' spelling as in the models. Associativity is the exception.
  - The ring chain's order is explained by its head nouns.
  - Angles do not form the predicted circle.
  - The proposed hierarchy of fields fits the trained models no better than their twins.
  - Continued math pretraining has no detectable effect on the map.
  - Removing the top d/100 principal components (the preregistered all-but-the-top variant) reverses the map.
  - The calendar positive control fails the preregistered full-space rule.
- **Novelty:** our literature search found no earlier study that asks these questions together in LLM residual streams ([Intro](#intro)). A methods finding: a random-init twin does not control for word form, so studies of concept geometry also need name-only baselines.
- **Built with:** PyTorch, Hugging Face `transformers`, NumPy/SciPy/scikit-learn, matplotlib, Plotly.js and uv ([features](#features), [technologies](#technologies)).

**Links:**
- 📄 Paper: [`paper/paper.pdf`](paper/paper.pdf)
- 🧭 Interactive explorer, with rotatable 3-D views (top principal components, 3-D MDS), a layer slider and a trained ↔ twin morph: <https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/>
- 📝 Plain-language summary: [`reports/summary.md`](reports/summary.md)
- 🔒 Preregistration: [`docs/prereg.md`](docs/prereg.md), frozen as git tag `prereg-v1` before any activation was extracted. Two later post-hoc analyses were written down and committed before they ran (no tag): [`reports/prereg_addendum_3d.md`](reports/prereg_addendum_3d.md) and the independent audit's [`reports/prereg_addendum_lexical.md`](reports/prereg_addendum_lexical.md)
- 🔍 [Independent scientific audit and reproducibility instructions](reports/reviews/2026-11-26_scientific_audit.md) · [Comparison with the pre-audit publications](reports/reviews/2026-12-01_content_retention.md)
- 🔍 Independent audit (word-form controls, twin seeds, test precision): [`reports/audit_lexical.md`](reports/audit_lexical.md); second independent audit (recomputation, hypothesis evaluation, concept flags, sources): [`reports/reviews/2026-11-22_independent_audit.md`](reports/reviews/2026-11-22_independent_audit.md)
- 🤗 Data and activations: [dataset](https://huggingface.co/datasets/BurnyCoder/geometry-of-mathematics-in-llms) · [collection](https://huggingface.co/collections/BurnyCoder/geometry-of-mathematics-in-llms-6ae31ee0d9b29a69547607cc)

## The paper in one image

![The paper in one image: the question, the method in four steps, and one verdict per hypothesis with its key number](reports/figures/paper_card.png)

*A 16:9 card for sharing. `run.py paper` reads every number and "n of 5" count on it from the results files (`src/mathgeom/report/figures/diagrams.py`). ✓ supported, ~ mixed or null, ✗ failed.*

## The paper as a conference poster

[![The paper as a NeurIPS conference poster: question, method, setup, results at a glance, method vs controls, baselines and ablations, verdicts, takeaways, limitations and next steps](reports/figures/poster.png)](reports/figures/poster.pdf)

*The whole paper on one NeurIPS main-conference poster, laid out at the printed size of 140 cm × 90 cm, landscape ([NeurIPS 2026 poster instructions](https://neurips.cc/Conferences/2026/PosterInstructions)). Click the image for the print PDF ([`reports/figures/poster.pdf`](reports/figures/poster.pdf)).*

*What is on it:*
- *Left column: the question, the [architecture figure](#architecture) and the setup.*
- *Centre: the "At a glance" results figure that follows the [architecture](#architecture) section, and the [method vs baselines, controls and ablations](#method-vs-baselines-controls-and-ablations) table.*
- *Right column: the verdict tiles from the card above, takeaways, limitations and next steps.*

*`run.py paper` builds the poster from the results files, as it does the card and the table (`src/mathgeom/report/figures/diagrams.py`).*

## Architecture

![Architecture: inputs and ground truth, prompt templates, the trained model and its random-init twin read at the preregistered depth, the residual stream, the four preregistered tests with their controls and baselines, and the generated reports](reports/figures/architecture.png)

- **What you see:** the method as data flows through it.
  1. Wikipedia glossaries give concepts with one field each, and `families.yaml` gives ordered families and axiom profiles. arXiv categories give the field distances used as ground truth.
  2. Every item is placed last in 8 prompt templates.
  3. The trained model and its random-init twin read the same prompts.
  4. The residual stream is read at the item's last token, averaged over templates, at the preregistered layer.
  5. Four preregistered tests compare this geometry with the ground truth. Controls and baselines are scored with the same statistics and nulls.
  6. Every result in the generated README blocks, the paper and the site is rendered from the results JSON.
- **Caveat:** the layer stacks are schematic. The models differ in depth, and the read-out layer is the one at relative depth 0.5 in each.

**The same pipeline as a graph**, with its files:

```mermaid
flowchart LR
  W[Wikipedia glossaries<br/>pinned revisions] --> C[concepts.csv<br/>flags: leak / eponym / polysemy<br/>pilot vs confirmatory]
  A[arXiv metadata<br/>3.22M papers, categories column] --> D[field_distance.json<br/>Ochiai cross-listing]
  F[families.yaml<br/>chains, angles, n-gons,<br/>axiom profiles] --> X
  C --> X[extract.py<br/>8 templates per item<br/>residual stream, all layers]
  M[5 base LLMs] --> X
  R[random-init twins] --> X
  X --> H1[field map<br/>centroid RSA, LOO clustering,<br/>hierarchy, specificity]
  D --> H1
  X --> H2[shapes<br/>line/circle, Robinson,<br/>LOO order, PC-plane cycles]
  X --> H3[axiom profiles<br/>offset consistency,<br/>analogies]
  X --> H4[axes, SAE, causal<br/>judges, Qwen-Scope,<br/>noise injection]
  L[word-form baselines<br/>char 3-grams, word bag,<br/>layer-0 token bag] --> AU[audit<br/>same tests on spelling,<br/>within-block order,<br/>nonce modifiers, twin seeds]
  X --> AU
  H1 & H2 & H3 & H4 & AU --> REP[report + paper:<br/>tables, figures, README,<br/>site, PDF]
```

![At a glance](reports/figures/hero.png)

**At a glance.** Blue is a trained model; grey is its random-init twin (same architecture and tokenizer, no learning); orange × and dark-grey + are word-form baselines built from the names alone, without context (× the names' character 3-grams, i.e. spelling; + the model's own input embeddings summed over each name's tokens, i.e. learned token meanings). ★ marks the preregistered confirmatory model.
- **Top row, the map of mathematics:**
  - *Left:* in all five models, field centroids track how often mathematicians cross-list papers between fields (ρ with arXiv); the twins and the character 3-grams do not, and the token embeddings (+) track it only weakly.
  - *Right:* the map itself in 3-D (metric MDS), for arXiv (ground truth), the confirmatory model and its twin. Grey edges join each field to its two nearest arXiv neighbours. They mostly stay short in the trained model and cross the twin's map.
- **Middle row, axiom offsets:**
  - *Left:* every pair of structures that differs only in commutativity (e.g. monoid → commutative monoid, group → abelian group) is drawn as an arrow from one common origin, in the top-3 principal components. The trained model's arrows point roughly one way; the twin's point every way. The note compares X → wooden X, a real word that is irrelevant to algebra.
  - *Right:* offset consistency (how parallel the same-axiom arrows are in the full space) for all four axioms in every model and twin, against the random-pair null; diamonds remove the token-count direction. The orange × is the names' spelling alone, with no model, and it is about as parallel: most of the offset geometry is word form ([audit](reports/audit_lexical.md)).
- **Bottom row, shapes** (the confirmatory model in its top-3 principal components; the twin's value in brackets):
  - *Days of the week* show a loop in a selected post-hoc projection. Both calendar controls failed the preregistered full-space rule.
  - *The space chain* lies along an ordered path, also within its blocks; *the ring chain* is grouped by its head nouns (rng | ring | … domain | field), and its six "… domain" items are not ordered among themselves.
  - *Angles* failed the specified full-space prediction. We expected 330° to sit near 0°, but the distances fit the straight numerical order better. The same test missed weekdays and months. [Angle results and calendar controls](#shape-predictions-and-the-failed-calendar-controls).

The results are ordered by how well they survive the independent audit's word-form controls; the field map (H-A1) was also the primary preregistered hypothesis, and every test keeps its preregistered status.

<!-- TOP:START -->
*This block is auto-generated by `python run.py paper` from `results/*/*.json`.*

[Independent scientific review, 26 November 2026](reports/reviews/2026-11-26_scientific_audit.md) · [machine-readable recalculations](results/scientific_audit/verification.json). Reproduce with `uv run --no-sync python -m mathgeom.verification.run`.

### Axiom offsets, in one animation

<p align="center"><img src="reports/figures/axiom_arrows_qwen3.5-2b.gif" alt="Pairs of group-like structures that differ in one axiom, drawn as 3-D arrows that slide to one common origin; Qwen3.5-2B left, its random-init twin right" width="720"></p>

- **What you see:** the 13 group-like structures (magma, unital magma, quasigroup, loop, semigroup, monoid, group, and the commutative versions of all but the unital magma) in the top-3 principal components of Qwen3.5-2B (left) and of its random-init twin (right), at the preregistered layer. One axiom at a time, every pair of structures that differ only in that axiom becomes an arrow, for example monoid → commutative monoid and group → abelian group for commutativity. The arrows then slide to one common origin, so you can see whether they point the same way.
- **What to notice:** in the trained model the commutativity arrows form one bundle. Their offset consistency, the mean cosine between the 6 difference vectors in the full residual stream, is 0.53. The twin's is 0.01, and random pairs of the same structures exceed 0.20 only 5% of the time. Associativity behaves the same way (0.43, twin 0.02). Identity (0.24) and divisibility (0.29) form looser bundles.
- **Word-form controls:** five of the six arrows add the literal word "commutative", and the same six heads with a made-up modifier, X → zorbic X, give 0.68. Character 3-grams of the names, with no model, give 0.62 for commutativity and 0.32 for associativity. What survives the word-form controls is an associativity direction (all 5 models) and a "commutative" direction that also predicts abelian group − group, which shares no word with it (all 5 models); but zorbic group − group already reaches most of that alignment (0.40 to 0.51 for the nonce modifiers vs 0.51 to 0.73 for abelian group; [second independent audit](reports/reviews/2026-11-22_independent_audit.md)).
- **Caveat:** three principal components can hide or exaggerate parallelism, so the statistic is computed in the full space, never from this picture. In Qwen3.5-2B only associativity and commutativity survive Holm correction; identity and divisibility are significant before correction only (the scorecard below has every model). Step-by-step static explainer: [`axioms_explainer_qwen3.5-2b.png`](reports/figures/axioms_explainer_qwen3.5-2b.png). [Interactive: how the test works](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-axiom-how), and [the axiom profiles in 3-D](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-lattice).

### Scorecard: every test in every model

| Test | Status | Qwen3.5-2B | Qwen3.5-0.8B | Qwen2.5-1.5B | Qwen2.5-Math-1.5B | Gemma-4-E2B |
|---|---|---|---|---|---|---|
| Field map tracks arXiv beyond the twin (H-A1; Mantel p and Δρ CI) | MVP confirmatory; others robustness | ● 0.39 | ● 0.37 | ● 0.41 | ● 0.39 | ● 0.44 |
| Field map beyond word form (Δρ vs char-3-grams, word bag, layer-0 token bag; CIs > 0) | post-hoc, audit addendum | ● +0.14 | ● +0.07 | ● +0.15 | ● +0.12 | ● +0.14 |
| Hierarchy meets shuffled-tree and positive twin CI criteria (H-A2) | pre-registered | ○ 0.24 | ○ 0.25 | ○ 0.24 | ○ 0.11 | ○ 0.23 |
| Space chain ordered (Robinson and LOO order; Holm; > twin) | MVP confirmatory; others robustness | ● 0.65 | ● 0.64 | ● 0.71 | ● 0.68 | ● 0.57 |
| Space chain ordered within both topical blocks (exact p) | post-hoc, audit addendum | ● / ● | ○ / ● | ○ / ● | ○ / ● | ○ / ● |
| Ring chain ordered (Robinson and LOO order; Holm; > twin) | MVP confirmatory; others robustness | ●† 0.52 | ○ 0.50 | ● 0.54 | ● 0.56 | ○ 0.50 |
| Ring chain ordered within the six “… domain” items (exact p) | post-hoc, audit addendum | ○ 0.40 | ○ 0.40 | ○ 0.45 | ● 0.65 | ○ 0.10 |
| Ring / space order beyond frequency | added by plan audit | ● / ● | ● / ● | ● / ● | ● / ● | ○ / ○ |
| Axiom direction: associative (offset consistency; Holm) | MVP confirmatory; others robustness | ● 0.43 | ● 0.47 | ● 0.38 | ● 0.35 | ● 0.56 |
| Axiom direction: identity (offset consistency; Holm) | MVP confirmatory; others robustness | ◐ 0.24 | ○ 0.22 | ◐ 0.27 | ◐ 0.27 | ○ 0.19 |
| Axiom direction: divisible (offset consistency; Holm) | MVP confirmatory; others robustness | ◐ 0.29 | ◐ 0.26 | ◐ 0.25 | ◐ 0.30 | ◐ 0.35 |
| Axiom direction: commutative (offset consistency; Holm) | MVP confirmatory; others robustness | ● 0.53 | ● 0.57 | ● 0.41 | ● 0.45 | ● 0.74 |
| Axiom offsets beyond word form (assoc / ident / div / comm) | post-hoc, audit addendum | ● / ○ / ○ / ○ | ● / ○ / ○ / ○ | ● / ○ / ○ / ○ | ● / ○ / ○ / ○ | ● / ○ / ● / ○ |
| Commutative direction predicts abelian group − group (held out) | post-hoc, audit addendum | ● 0.60 | ● 0.54 | ● 0.51 | ● 0.55 | ● 0.73 |
| “commutative X” more consistent than “wooden X” and “zorbic X” | post-hoc, audit addendum | ○ 0.56 vs 0.68 | ○ 0.62 vs 0.65 | ○ 0.45 vs 0.57 | ○ 0.49 vs 0.61 | ● 0.79 vs 0.72 |
| Lie / topological / algebraic groups as parallelograms | pre-registered, exploratory | ● 0.40 | ● 0.46 | ● 0.41 | ● 0.41 | ● 0.48 |
| Group objects beyond word form (cos above every lexical baseline) | post-hoc, audit addendum | ○ 0.40 vs 0.68 | ○ 0.46 vs 0.69 | ○ 0.41 vs 0.68 | ○ 0.41 vs 0.67 | ○ 0.48 vs 0.61 |
| Days / months pass the original full-space circle control | pre-registered control | failed / failed | failed / failed | failed / failed | failed / failed | failed / failed |
| Days form a cycle (positive control; PC plane) | positive control; post-hoc statistic | ● 1.00 | ● 1.00 | ● 1.00 | ● 1.00 | ● 1.00 |
| Angles form a circle (closure < 2 and circle ρ > line ρ) | MVP confirmatory; others robustness | ✗ 2.11 | ✗ 2.59 | ✗ 2.15 | ✗ 1.84 | ✗ 2.03 |
| Angles: closed cycle in any top-5 PC plane (addendum rule) | post-hoc, pre-specified addendum | ○ 0.33 | ○ 0.33 | ○ 0.17 | ○ 0.25 | ○ 0.42 |
| Days / months: a loop that closes in some top-5 PC plane (p < .05, unadjusted) | post-hoc, descriptive | ● 1.00 / ● 0.50 | ○ 0.57 / ○ 0.33 | ● 1.00 / ○ 0.33 | ● 1.00 / ● 0.58 | ○ 0.43 / ● 0.50 |

† changes at .05 when the field-map bootstrap slot is reserved. Only Qwen3.5-2B is confirmatory; other checkpoints are robustness comparisons on the same items. ● significant: Holm-adjusted over the 8 pre-registered confirmatory tests for the axiom and chain rows (the angles slot always reserved), with the trained value above the twin's; for Δ tests the 95% CI lies entirely above 0 (H-A1 also needs Mantel p < .05); for every other row p < .05, unadjusted · ◐ raw p < .05 but not Holm-significant (axiom and chain rows) · ○ not significant · ✗ observed criteria failed. Days and months also failed the full-space rule in every trained checkpoint; a circular angle component remains unresolved. The two angle-side thresholds are met by all 5 twins. The twins’ bare-numeral distances fit the circle template better than the line. Chains: p = max(Robinson p, LOO order p), the pre-registered conjunction. Numbers: the statistic for the trained model. Audit rows (post-hoc, reports/prereg_addendum_lexical.md): field map = lowest lower CI bound of Δρ against the three lexical baselines; ring chain = Robinson score within the “… domain” items; held-out pair = cosine of abelian group − group with the “commutative” direction; modifier and group-object rows = trained value vs the highest control; ● = the addendum's decision rule is met.

*Interactive version, with hover details and filters: [scorecard](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-scorecard).*

### Method vs baselines, controls and ablations

One row per system, one column per test, all for the confirmatory model unless a row names another checkpoint. The method is the trained model's residual stream. Controls are models or nulls without learning. Baselines are other representations of the same names. Ablations change one part of the method.

| Group | System | Field map ρ with arXiv ↑ | Space chain Robinson ↑ | Ring chain Robinson ↑ | Associative offsets ↑ | Commutative offsets ↑ | Angles closure (circle < 2) |
|---|---|---|---|---|---|---|---|
| **Method** | **Qwen3.5-2B-Base, residual stream at the concept's last token** | 0.39 | 0.65 | 0.52 | 0.43 | 0.53 | 2.11 |
| Control | Random-init twin (same architecture and tokenizer, no learning) | -0.12 | 0.33 | 0.30 | 0.02 | 0.01 | 0.80 |
| Control | 4 more random-init twins (other seeds; range) | -0.16 to -0.11 | 0.33 to 0.39 | 0.24 to 0.41 | 0.01 to 0.02 | 0.00 to 0.01 | — |
| Control | Null, 95th percentile (permutation for chains, random pairs for offsets) | — | 0.44 | 0.44 | 0.23 | 0.20 | — |
| Baseline | Names' character 3-grams (spelling; no model) | 0.10 | 0.33 | 0.32 | 0.32 | 0.62 | 0.88 |
| Baseline | Names' bag of words (no model) | -0.02 | — | — | 0.25 | 0.67 | — |
| Baseline | The model's own input embeddings, summed over the name's tokens (no context) | 0.16 | 0.37 | 0.26 | 0.23 | 0.71 | 2.38 |
| Baseline | Same model, layer 0 (embedding output in the prompt) | 0.02 | — | — | — | — | — |
| Baseline | Qwen3-Embedding-0.6B (text-embedding model) | 0.45 | — | — | — | — | — |
| Baseline | fastText word vectors, on the 367 concepts they cover (Qwen3.5-2B on the same concepts: 0.40) | 0.19 | — | — | — | — | — |
| Ablation | Read-out: mean over the concept's tokens instead of its last token | 0.49 | — | — | 0.30 | 0.60 | — |
| Ablation | All-but-the-top: the top d/100 principal components removed (pre-registered variant) | -0.22 | — | — | — | — | — |
| Ablation | Token-count direction projected out | — | — | — | 0.44 | 0.46 | — |
| Ablation | Concepts the frozen flag rules missed removed (347 of 398 concepts kept; second audit) | 0.38 | — | — | — | — | — |
| Ablation | Templates that name the sub-field (leakage check) | 0.41 | — | — | — | — | — |
| Ablation | Family templates without any domain context | — | 0.48 | 0.48 | 0.31 | 0.47 | 1.97 |
| Ablation: math training | Qwen2.5-1.5B (base checkpoint) | 0.41 | 0.71 | 0.54 | 0.38 | 0.41 | 2.15 |
| Ablation: math training | Qwen2.5-Math-1.5B (Qwen2.5-1.5B with continued math pretraining) | 0.39 | 0.68 | 0.56 | 0.35 | 0.45 | 1.84 |

Qwen3.5-2B-Base at its pre-registered layer (relative depth 0.5) unless the row names another checkpoint. **Field map ρ:** Spearman correlation between the field-centroid distance matrix and arXiv cross-listing distance. **Robinson:** the fraction of ordered triples i < j < k whose outer distance is the largest (1 = perfectly ordered, about 1/3 for random labels). **Offsets:** mean cosine between the difference vectors of structure pairs that differ only in that axiom (1 = parallel). **Angles closure:** d(0°, 330°) divided by the mean neighbour step; the pre-registered circle needed < 2 together with circle ρ > line ρ. ↑ higher means closer to the ground truth. — not run on that test: the bag of words gives one-word chain items a constant distance matrix; the extra twin seeds were not run on angles; the text-embedding baselines, layer 0, all-but-the-top and the concept-set and sub-field-template ablations are field-map analyses; the read-out and token-count ablations cover only the columns shown. Significance, Holm decisions and confidence intervals: the scorecard above and the results tables below.

**Where the method does better or worse, in plain words:**
- **Better than its untrained twin on every test except angles.** The trained model's field map, chains and axiom offsets all exceed the random-init twin and the four extra twin seeds. On angles the twin comes *closer* to the predicted circle (closure 0.80 vs 2.11). But the twin's bare numerals also fit the circle template better than a line, so this is no evidence of a learned circle.
- **Field map: better than every name-only representation and fastText, about level with a text-embedding model.** The trained model reaches ρ = 0.39, against 0.10 for the names' spelling and 0.16 for its own context-free token embeddings. On the concepts fastText covers, the scores are 0.40 for the model and 0.19 for fastText. Qwen3-Embedding-0.6B scores higher (0.45), but the paired 95% interval for the difference, [-0.125, 0.045], includes 0.
- **Chains: better than the twin and the spelling baselines.** For the ring chain, head nouns that form blocks of the order explain the result; see the negative results below.
- **Axiom offsets: for commutativity, no better than spelling alone.** The model's commutative offsets (0.53) are less parallel than those of the names' character 3-grams (0.62), bag of words (0.67) and context-free token embeddings (0.71). Associativity is the exception: the model (0.43) is above all three.
- **Ablations.**
  - Removing the top d/100 principal components (the preregistered all-but-the-top variant) reverses the field map (ρ = -0.22).
  - Averaging over all of a concept's tokens raises it (0.49).
  - Dropping the concepts the frozen flag rules missed leaves it at 0.38.
  - Templates that name the sub-field give 0.41, so leakage through the field name adds little.
  - Without any domain context in the prompt, the space chain drops to 0.48 and the commutative offsets to 0.47.
  - Continued math pretraining (Qwen2.5-Math-1.5B vs Qwen2.5-1.5B) shows no detectable change in the field map: the paired 95% interval is [-0.059, 0.017].

Effect sizes with confidence intervals: [forest plot](#effect-sizes-for-every-confirmatory-and-added-test). Output examples for the method, the twin and the word-form baselines side by side: [at a glance](reports/figures/hero.png), [axiom offsets](#axiom-offsets-consistent-but-also-present-in-name-only-controls).

### Concrete inputs and outputs

**Input.** Each concept is placed last in 8 short prompts, so the concept's last token is the read-out point. These are real records from the prompt logs in the dataset ([field-neutral concepts](https://huggingface.co/datasets/BurnyCoder/geometry-of-mathematics-in-llms/blob/main/logs/20261029-062417_mvp_extract_prompts.jsonl), [families](https://huggingface.co/datasets/BurnyCoder/geometry-of-mathematics-in-llms/blob/main/logs/20261030-202522_mvp_extract_prompts.jsonl), [sub-field variant](https://huggingface.co/datasets/BurnyCoder/geometry-of-mathematics-in-llms/blob/main/logs/20261029-115533_mvp_extract_prompts.jsonl)). Each log also records the greedy next token, which serves only as a sanity check; no test uses it:

| Prompt (the concept comes last) | Template set | Qwen3.5-2B next token | Random-init twin next token |
|---|---|---|---|
| In mathematics, the notion of **point of closure** | field-neutral | `is` | `停止` |
| A mathematics textbook defines **point of closure** | field-neutral | `as` | `发布会上` |
| In mathematics, the term **point of closure** | field-neutral | `refers` | `Zutaten` |
| In general topology, the notion of **point of closure** | names the sub-field (leakage check) | `is` | `قيل` |
| In abstract algebra, consider **commutative monoid** | family | `$` | `espan` |
| A lecture on abstract algebra discussed **commutative monoid** | family | `theory` | `.link` |
| Consider **commutative monoid** | no domain context | `$` | `korzy` |

The trained model continues the prompts like mathematical text; the untrained twin emits unrelated tokens from its vocabulary.

**Read-out.** For each prompt, the residual stream at the concept's last token is saved at every layer. The prompts of a template set are averaged, and the tests use the preregistered layer (relative depth 0.5).

**Outputs compared with the ground truth** (Qwen3.5-2B):

| Test | Ground truth or prediction | Qwen3.5-2B | Random-init twin | Picture |
|---|---|---|---|---|
| Field map | arXiv cross-listing distance (Ochiai) between 17 fields | ρ = 0.39 | ρ = -0.12 | [the map of mathematics](#the-map-of-mathematics) |
| Space chain | the prespecified order T0 ⊃ T1 ⊃ Hausdorff ⊃ … ⊃ Banach ⊃ Hilbert | Robinson 0.65 | 0.33 | [chains](#shape-predictions-and-the-failed-calendar-controls) |
| Commutativity | 6 pairs that differ only in commutativity, e.g. monoid → commutative monoid, group → abelian group | offset consistency 0.53 (X → zorbic X: 0.68) | 0.01 | [axiom GIF](#axiom-offsets-in-one-animation) |
| Angles | a circle: 330° next to 0° | closure 2.11, an open path (prediction failed) | 0.80 | [angles](#shape-predictions-and-the-failed-calendar-controls) |
| Lie group | both a group and a smooth manifold | "group" ranks 3 and "smooth manifold" 7 among 113 neighbours | 1 and 18 | [group objects](#axiom-offsets-consistent-but-also-present-in-name-only-controls) |

## Highlights

*Every "n of 5" count below is computed from the results files (fact placeholders in `reports/readme_top_template.md`).*

**Positive results.** Each model is compared with its random-init twin (same architecture and tokenizer, no learning) and, since the [independent audit](reports/audit_lexical.md), with three baselines built from the names alone, without context: their spelling (character 3-grams, a bag of words) and the model's own context-free token embeddings.
- **Math fields form a map.** Field centroids from 17 fields correlate with how often mathematicians cross-list papers between those fields on arXiv. This was the primary preregistered hypothesis (H-A1). It holds beyond the twin in all 5 models, and in all 5 models after also removing the eponyms, non-concepts and field roots inside compounds ("subgroup") that the frozen flag rules let through ([second independent audit](reports/reviews/2026-11-22_independent_audit.md)); every random-init twin is near zero or below, and it exceeds all three name-only baselines in all 5 models (Qwen3.5-2B: ρ = 0.39; the names' character 3-grams: 0.10, not significant; the context-free token embeddings: 0.16 to 0.22, a weak map significant in all 5 models). In Qwen3.5-2B, the only model run against the fastText and text-embedding baselines, the map is stronger than in fastText word vectors and also present in Qwen3-Embedding-0.6B (ρ = 0.454). The paired 95% interval for the LLM minus the embedding model is [-0.125, 0.045]. [Embedding model](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B) · [Baseline comparisons](results/mvp/baselines.json).
- **The space chain is ordered**: The prespecified sequence runs from T0, T1 and Hausdorff spaces through metrizable, metric, Banach and Hilbert spaces. Moving from “metrizable” to “metric” chooses a compatible metric. The full preregistered test (Robinson score and leave-one-out order, Holm-corrected, above the twin) holds in all 5 models; spelling baselines do not order it, and it stays ordered within its metric block (metrizable … Hilbert) in all 5 models.
- **Axiom offsets beyond word form, suggestive only.** An associativity direction exceeds every word-form baseline in all 5 models. The "commutative" direction predicts abelian group − group in all 5 models, but mostly as a generic modifier direction: a nonce modifier on the same head (zorbic group − group) gets 0.40 to 0.51, and abelian group exceeds it in all 5 models by only 0.04 to 0.24.
  - *How the test works:* for each axiom, take every pair of structures that differ only in that axiom, subtract their representations, and measure how parallel these difference vectors are (mean pairwise cosine in the full residual stream) against random pairs of the same structures. Step-by-step figure: [`axioms_explainer_qwen3.5-2b.png`](reports/figures/axioms_explainer_qwen3.5-2b.png).
- **The top principal axis of math-concept space correlates with abstraction** in Qwen3.5-2B (ρ = 0.49, twin 0.06), and the second with pure ↔ applied (ρ = -0.41; PC signs are arbitrary), after removing word frequency and token count. PC1 holds 6.6% of the variance, so it is partly, not purely, a concrete ↔ abstract axis. Abstraction is rated by three LLM judges from other model families.

**Negative and null results:**
- **Word form produces consistent axiom offsets.** Difference vectors between structures that differ in one axiom are more parallel than random pairs (Holm-significant for associativity in all 5 models and commutativity in all 5 models), but the names' character 3-grams alone pass the same test for all four axioms, and adding an irrelevant real word (X → wooden X) or a made-up one (X → zorbic X) is about as consistent as X → commutative X; "commutative" is the most consistent of the three in 1 of 5 models (Gemma-4-E2B). Identity's offset comes from two pairs of pairs that repeat the same head-noun change with and without "commutative".
- **The ring chain's order is not established beyond its head nouns (audit).** It passes the published correction in 3 of 5 models (all but Qwen3.5-0.8B and Gemma-4-E2B), but its sequence (rng, ring, commutative ring, integral domain, …, field, algebraically closed field) has contiguous blocks of head nouns (rng | ring | … domain | field), clusters of head nouns without any order pass the same test in up to 55% of simulations, and the six "… domain" items are ordered among themselves in 1 of 5 models (Qwen2.5-Math-1.5B). The confirmatory ring-chain Holm value is 0.0420 in the published calculation and 0.0525 when H-A1 keeps its slot without bootstrap rejection credit.
- **Lie groups and other group objects: word form (audit).** The analogies topological group − group ≈ topological space − set and Lie group − topological group ≈ smooth manifold − topological space clear their null in all 5 models, but the names' character 3-grams are more parallel than the models (models above every word-form baseline: none of the 5 models).
- **Angle prediction and positive controls.** The preregistered full-space angle rule failed in every trained checkpoint. Weekdays and months also failed their full-space positive control in every trained checkpoint. The 330°–0° distance was 1.84–2.59 times the mean neighbour distance. Angle distances fit the straight numerical order better than a circle (line ρ 0.43 to 0.62). Every untrained twin passes the two thresholds on angle phrases, although its bare numerals fit a circle template better than a line. Even nearly equidistant points can put the endpoint distance near the average neighbour distance, giving a closure ratio near one. In the post-hoc search over pairs of the leading five principal components, none of the 5 models met all four criteria for an angle circle at the specified layer. Other subspaces remain open. [Angle and numeral controls](results/scientific_audit/verification.json) · [Post-hoc projection protocol](reports/prereg_addendum_3d.md).
- **The proposed hierarchy fails its joint criterion in the MVP (H-A2).** Under the preregistered measure (cophenetic correlation with a five-branch super-tree), the trained models beat shuffled trees in 4 of 5 models (all but Qwen2.5-Math-1.5B), but beat their random-init twins in none of the 5 models. By cophenetic correlation, a model is more tree-like than a Gaussian sample from a population with matched covariance in none of the 5 models; relative Gromov δ, a second tree measure, does call 4 of 5 models (all but Gemma-4-E2B) more tree-like than that cloud, but by δ, all 5 twins are more tree-like still (0.06 to 0.09 vs 0.23 to 0.29), so δ gives no support beyond the twin.
- **Math-training comparison.** The predicted map advantage for Qwen2.5-Math over Qwen2.5-1.5B was unresolved. The paired 95% interval for the difference in field-map ρ is [-0.059, 0.017]. The authors report over one trillion tokens in their updated math corpus. Comparing two released checkpoints cannot isolate the effect of those tokens. [Saved checkpoint comparison](results/robustness/compare.json) · [Qwen2.5-Math report](https://arxiv.org/html/2409.12122v1).
- **Specificity to mathematics is untested.** Biology, chemistry, geology and astronomy topics cluster by field more strongly than most random sets of four math fields, in all 5 models. But these controls are whole sciences, not sub-fields, so the comparison confounds domain with granularity and cannot show that the map is unspecific to mathematics (audit).
- **The causal test was inconclusive.** The ring chain failed the accuracy gate. For the space chain, noise in the chain subspace hurt accuracy only slightly more than random-subspace noise, and only at the larger noise scales. Each candidate received a fresh noise draw, so a shared-perturbation comparison is unavailable.
- **The positive control (days and months as circles) failed our preregistered full-space criterion, and replicates only partly with post-hoc tests.**
  - The full-space criterion fails because line ρ exceeds circle ρ for days in all 5 models and for months in all 5 models.
  - In the top-2 principal-component plane, where [Engels et al.](https://arxiv.org/abs/2405.14860) show their raw-activation circles, days go round in perfect order in all 5 models and months in 3 of 5 models (all but Qwen3.5-0.8B and Gemma-4-E2B). But that score also rewards an open arc.
  - Counting only loops that close in their plane (the same addendum), days close in the top-2 plane in 3 of 5 models (all but Qwen3.5-0.8B and Gemma-4-E2B). Months close in a lower plane (PC2–PC3 or PC4–PC5; p < .05 each, unadjusted) in 3 of 5 models (all but Qwen3.5-0.8B and Qwen2.5-1.5B).
  - A closed months loop also appears in 1 of 5 twins (that of Qwen2.5-1.5B), so this test is not fully specific. All outcomes are reported.

**Methods findings.** Before touching LLM data, we simulated partial regression on distance matrices. When the nuisance matrix is only a proxy of a confounder, it rejects true nulls far too often. That is why the field-map tests are paired contrasts with concept-bootstrap CIs: H-A1 and H-A2 against the random-init twin, H-A3 between Qwen2.5-Math and its base model. The audit then showed that a random-init twin does not control for word form, because it can scramble even exact word composition (strongly in the Qwen3.5 twins): studies of concept geometry need name-only baselines too. A [second independent audit](reports/reviews/2026-11-22_independent_audit.md) recomputed every headline statistic from the activations with independent code (exact match), and found that the frozen flag rules let through 24 eponyms and non-concepts and 27 field roots inside compounds; the field map survives their removal in all 5 models.

<!-- TOP:END -->

## In plain language

Picture each mathematical idea as a pin on a huge board inside the model, where ideas the model treats alike sit close together. We find where each pin sits by recording the model's internal activity while it reads a short sentence that ends in that idea. Then we ask three questions:
- Do the pins for topology, algebra or statistics form neighbourhoods that match how mathematicians group their own papers on arXiv?
- Do sequences that run from general to special, such as "T0 space → … → Hilbert space", line up in order?
- Does adding the same rule, such as "commutative", move every structure the same way?

To check that an answer comes from what the model learned, we repeat everything in two other settings: a copy of the model with random weights, and representations built only from how the names are spelled. The map of fields and the space sequence pass these checks. The "add a rule" directions mostly do not, because spelling alone produces them too. A longer plain-language summary is in [`reports/summary.md`](reports/summary.md).

## For experts

- **Representation.** For each item, the residual stream at its last token, averaged over 8 templates and centred. Concepts use the field-neutral templates; the ordered families and axiom profiles use the family templates. Confirmatory tests use the layer at relative depth 0.5, fixed in the preregistration; other layers are descriptive.
- **Field map (H-A1).** Representational similarity analysis between the cosine RDM of the field centroids and arXiv Ochiai cross-listing distance, scored by Spearman ρ. Significance comes from a Mantel permutation test and a stratified paired concept bootstrap of Δρ against the random-init twin. H-A1 is supported when Mantel p < .05 and the 95% interval of Δρ lies above 0.
- **Hierarchy (H-A2).** Cophenetic correlation with a five-branch super-tree, compared with shuffled trees and with the twin.
- **Shapes (H-B).**
  - Chains: the Robinson score and leave-one-out order prediction (ridge), combined as an intersection-union test.
  - Cycles: the closure ratio, and circle-template ρ against line-template ρ.
- **Axiom offsets (H-B2).** Offset consistency: the mean pairwise cosine of the difference vectors between structures that differ in one axiom, against random pairs of the same structures.
- **Multiplicity and scope.** Holm correction runs over the 8 preregistered confirmatory tests. Qwen3.5-2B is the confirmatory model; the other four checkpoints are robustness comparisons on the same items.
- **Post-hoc audit.** It reruns the same statistics and nulls on name-only baselines: character 3-grams, a bag of words, and context-free token embeddings. It adds nonce modifiers, within-block chain order and extra twin seeds. Each addendum was committed before it ran.

## Results

<!-- RESULTS:START -->
*This block is auto-generated by `python run.py paper` from `results/*/*.json`. Full tables: [`reports/mvp_results.md`](reports/mvp_results.md), [`reports/robustness_results.md`](reports/robustness_results.md), [`reports/gemma_results.md`](reports/gemma_results.md). Summary for non-specialists: [`reports/summary.md`](reports/summary.md). Paper: [`paper/paper.pdf`](paper/paper.pdf). Interactive explorer: <https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/>.*

The scorecard of every test in every model is [at the top of this README](#scorecard-every-test-in-every-model). Results are shown in the order of how well they survive the [independent audit](reports/audit_lexical.md)'s word-form controls: the field map (H-A1, the primary preregistered hypothesis) first, then shapes, then axiom offsets. Every test keeps its preregistered status.

**Headline: every model vs its random-init twin, at the preregistered layer (relative depth 0.5).**

The columns are:
- **Axiom offsets:** the mean cosine of same-axiom difference vectors in the group-like family (the random-pair null's 95th percentile is 0.19 to 0.26 across axioms and models; the scorecard has the significance).
- **Field ρ:** Spearman correlation between the field-centroid RDM and arXiv cross-listing distance.
- **Field ρ, word form:** the same statistic on the names' character 3-grams / on the model's own input embeddings summed over each name's tokens (audit; no context; the second carries token meaning).
- **LOO acc:** leave-one-out field accuracy over 17 fields (chance 0.06).

| Model | Assoc. / identity / divisible / commutative offsets (twin: commutative) | Field ρ trained | Field ρ twin | Field ρ, word form | Δ 95% CI | LOO acc trained / twin | Ring-chain Robinson (twin) | Angles closure (circle < 2) |
|---|---|---|---|---|---|---|---|---|
| Qwen3.5-2B (confirmatory) | 0.43 / 0.24 / 0.29 / 0.53 (0.01) | 0.387 | -0.118 | 0.10 / 0.16 | [0.28, 0.58] | 0.47 / 0.09 | 0.52 (0.30) | 2.11 |
| Qwen3.5-0.8B | 0.47 / 0.22 / 0.26 / 0.57 (0.02) | 0.369 | -0.182 | 0.10 / 0.22 | [0.30, 0.59] | 0.43 / 0.16 | 0.50 (0.42) | 2.59 |
| Qwen2.5-1.5B | 0.38 / 0.27 / 0.25 / 0.41 (0.16) | 0.406 | -0.093 | 0.10 / 0.18 | [0.32, 0.57] | 0.57 / 0.22 | 0.54 (0.35) | 2.15 |
| Qwen2.5-Math-1.5B | 0.35 / 0.27 / 0.30 / 0.45 (0.15) | 0.390 | -0.087 | 0.10 / 0.20 | [0.30, 0.54] | 0.59 / 0.21 | 0.56 (0.41) | 1.84 |
| Gemma-4-E2B | 0.56 / 0.19 / 0.35 / 0.74 (0.02) | 0.436 | -0.021 | 0.10 / 0.21 | [0.29, 0.60] | 0.42 / 0.20 | 0.50 (0.28) | 2.03 |

**Math-training ablation (H-A3).** Field ρ is 0.390 for Qwen2.5-Math vs 0.406 for its base. The paired Δ 95% CI is [-0.059, 0.017]: no detectable effect.

**Abstraction axis (H-A4, Qwen3.5-2B).** After partialling out frequency and token count:
- PC1 correlates with LLM-judge abstraction at ρ = 0.49 (twin 0.06).
- PC2 correlates with pure/applied at ρ = -0.41. Treating pure/applied as a field label gives exact PC2 p = 0.0029 and p = 0.0029 allowing selection among five PCs.
- The judges' ratings have a positive sample correlation with an external measure, the import depth of each retained concept's definition in [Mathlib](https://github.com/leanprover-community/mathlib4): ρ = 0.51, 95% CI [0.20, 0.74]. Only 32 of 655 concepts could be matched, so this validation is weak.

**Methods check.** In 200 simulations, partial RDM regression rejected a true null 52.5% of the time when the nuisance was a noisy proxy of a confounder. That is why the field-map tests are paired contrasts with the twin.

**Independent audit (post-hoc; [report](reports/audit_lexical.md), [addendum](reports/prereg_addendum_lexical.md) committed before it ran).** The random-init twin was meant to measure what the spelling of a name alone produces, but it can scramble even exact word composition: in the Qwen3.5-2B twin, magma → semigroup and commutative magma → commutative semigroup have difference vectors with cosine 0.04 (trained 0.86; a bag of words gives 1; how much each twin keeps: Qwen3.5-2B 0.04 to 0.07; Qwen3.5-0.8B 0.12 to 0.20; Qwen2.5-1.5B 0.31 to 0.41; Qwen2.5-Math-1.5B 0.30 to 0.39; Gemma-4-E2B 0.77 to 0.81). So every test was rerun on three baselines built from the names alone (character 3-grams, a bag of words, the model's context-free token embeddings), with the same statistic and type of null (the baselines' leave-one-out null has 300 permutations; chain tests skip the bag of words):
- **Field map: holds.** It exceeds all three baselines in all 5 models. Spelling alone gives no significant map; the context-free token embeddings give a weak one (ρ 0.16 to 0.22). Without the eponyms, non-concepts and field roots inside compounds that the frozen flag rules let through (second independent audit), H-A1 holds in all 5 models (ρ 0.36 to 0.43).
- **Space chain: holds.** Spelling does not order it, and it is ordered within its metric block (metrizable … Hilbert space) in all 5 models and within its separation-axiom block in 1 of 5 models (Qwen3.5-2B).
- **Ring chain: not established beyond its head nouns.** Clusters of head nouns (rng | ring | … domain | field) with no order pass the preregistered chain test in up to 55% of simulations; the six "… domain" items are ordered among themselves in 1 of 5 models (Qwen2.5-Math-1.5B). The confirmatory ring-chain Holm value is 0.0420 in the published calculation and 0.0525 when H-A1 keeps its slot without bootstrap rejection credit.
- **Axiom offsets: spelling controls also pass.** The names' character 3-grams alone pass the same test for all four axioms, and "X → wooden X" or "X → zorbic X" is about as consistent as "X → commutative X"; "commutative" is the most consistent of the three in 1 of 5 models (Gemma-4-E2B). Beyond word form: associativity in all 5 models; the "commutative" direction predicts abelian group − group, which shares no word with it, in all 5 models, but a nonce modifier on "group" gets most of the way (0.40 to 0.51 vs 0.51 to 0.73; second independent audit).
- **Group objects: word form.** The parallelograms clear their null in all 5 models, but they share "topological" or "algebraic" on both sides; models above every word-form baseline: none of the 5 models.
- **Precision:** Holm now covers all 8 preregistered tests, the trained models' and twins' leave-one-out order nulls have 10,000 permutations, BCa intervals correct the downward bootstrap bias of the field ρ, and four extra random seeds show the spread of the confirmatory model's twin.

### Figures

Each figure states what it shows, what to notice, and its main caveat. Pictures are unsupervised projections (PCA or MDS) of the same activations the statistics use. Every statistic and every "n of 5" count in this block is computed from the results files by `run.py paper`. The pictures come from the preregistered confirmatory model, Qwen3.5-2B; the [interactive explorer](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/) shows all five models, every layer, and the twin. Where both exist, the 3-D view comes first and the 2-D view after it.

#### Effect sizes for every confirmatory and added test

![forest plot](reports/figures/forest.png)

- **What you see:** each line is a 95% bootstrap CI, one per model or comparison. Blue means the CI excludes 0.
- **What to notice:**
  - The field map beats the random-init twin in all 5 models and the names' character 3-grams (audit) in all 5 models.
  - In Qwen3.5-2B, the only model run against baselines, it beats fastText but not Qwen3-Embedding.
  - Math pretraining (H-A3) and the hierarchy test (H-A2) are nulls.
- **Caveat:** these CIs are unadjusted; the Holm decisions are in the scorecard. The Judges-vs-Mathlib line is a plain bootstrap of one correlation, not a paired contrast. [Interactive](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-forest).

#### The map of mathematics

![field maps](reports/figures/field_maps_qwen3.5-2b.png)

- **What you see:** 17 fields laid out by metric MDS for three distance matrices: arXiv cross-listing (ground truth), the trained model's field centroids, and the random-init twin's. Grey edges join each field to its 2 nearest arXiv neighbours, and they are drawn in every panel.
- **What to notice:** in the trained model most of these edges stay short, so algebraic fields sit together and the applied fields (orange) sit together. In the twin the edges cross the whole map.
  - Trained: ρ = 0.39.
  - Twin: ρ = -0.12.
- **Caveat:**
  - ρ is computed on the full distance matrices, not on these 2-D pictures. Alignment (rotation and reflection) is for display only.
  - ρ ≈ 0.4 is a moderate correlation, and the picture shows that: several edges are long even in the trained model.
- [Interactive, with a layer slider and 3-D MDS](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-map).

![distance matrices](reports/figures/field_rdms_qwen3.5-2b.png)

- **What you see:** the same three distance matrices, colour = rank of each distance within its matrix (Spearman compares ranks). Rows are in one fixed order, grouped by the five super-tree branches (geometry & topology, algebra & number theory, foundations & discrete, analysis, applied).
- **What to notice:** the trained matrix partly reproduces the arXiv matrix's light algebra block and dark applied rows; the twin's matrix has no such structure.
- **Caveat:** a fixed row order is essential; re-clustering each matrix separately would create blocks out of noise. [Interactive, with linked hover](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-rdm).

![field map vs depth](reports/figures/depth_curves.png)

- **What you see:** ρ with arXiv at every layer, per model. The horizontal line is the 95th percentile of the max-over-layers permutation null. The vertical line marks the preregistered layer.
- **What to notice:**
  - 4 of 5 models (all but Gemma-4-E2B) clear the null at every layer.
  - Gemma is at or below it in 3 stretches (layers 1–4, 11–15, 23–25 of 35).
  - Every twin stays near or below zero (highest twin value at any layer: +0.025).
- **Caveat:** only the preregistered layer is a confirmatory test; any "best layer" is post-hoc. [Interactive](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-depth).

<a name="shapes-circles-for-days-and-months-lines-for-chains-no-circle-for-angles"></a>

#### Shape predictions and the failed calendar controls

The preregistered full-space angle rule failed in every trained checkpoint. Weekdays and months also failed their full-space positive control in every trained checkpoint. A circular angle component in another subspace remains unresolved.

**In 3-D.**

<p align="center"><img src="reports/figures/turntable_qwen3.5-2b.gif" alt="Days, months and angles in their top-3 principal components, rotating; trained model top, random-init twin bottom" width="720"></p>

- **What you see:** days, months and angles in their top-3 principal components at the preregistered layer, rotating once. Trained model on top, random-init twin below. Each axis is that model's own PC and is labelled with its share of variance; proportions are true.
- **What to notice:** with a third axis the angles still run as an open path, 330° far from 0°. Their PC1–3 hold 85% of their variance (PC3 alone 18%), against 33% in the twin. The days' loop is visible from every side (PC1–3: 69%).
- **Caveat:** a rotating picture is not a test. In other models, Kantamneni & Tegmark fitted a generalized helix to integer representations, combining a linear coordinate with periodic components of periods 2, 5, 10 and 100. [Original study](https://arxiv.org/abs/2502.00873). Such periodic parts need not show in PC1–2 (our inference), so we tested every plane of the top-5 PCs for a loop that closes (tables below). The test is post-hoc, and was pre-specified in an [addendum](reports/prereg_addendum_3d.md) before it ran. [Interactive 3-D, with a choice of axes](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-families).

![days, months and angles in 3-D](reports/figures/families3d_qwen3.5-2b.png)

- **What you see:** the same three families from one fixed camera, trained model (top) and twin (bottom). Below each panel: the share of variance in PC1–3, and the best plane among PC1–5 in which the loop closes, with its score and permutation p.
- **What to notice:** days and months each close in some plane of the top-5 PCs (p = 0.031 and 0.022, unadjusted); the angles have no significant closed cycle in any of them (best score 0.33, p = 0.34). The twin's points do not follow the order.
- **Caveat:** one camera angle can make an edge, such as the angles' orange 330° → 0° edge, look shorter or longer than it is; the turntable above shows every side, and the closure ratio in the headline table is measured in the full space. Static versions exist for every model (`families3d_<model>.png`). [Interactive 3-D](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-families).

**The post-hoc projection test for "angles have a circular component beyond PC1–2"** requires all four conditions at the preregistered layer. The [addendum](reports/prereg_addendum_3d.md) specified this search before its own run. Score: the best closed-cycle score over the 10 planes of PC1–5. p: a permutation p of that maximum.

| Model | Angles: best closed plane | p (max over planes) | 1. Holm across models | 2. not PC1–PC2 | 3. > twin | 4. numerals do not cycle | Accepted |
|---|---|---|---|---|---|---|---|
| Qwen3.5-2B | 0.33 · PC3–PC5 | 0.3447 | no | yes | no | yes | **no** |
| Qwen3.5-0.8B | 0.33 · PC3–PC5 | 0.3327 | no | yes | no | yes | **no** |
| Qwen2.5-1.5B | 0.17 · PC2–PC3 | 0.9890 | no | yes | no | yes | **no** |
| Qwen2.5-Math-1.5B | 0.25 · PC2–PC3 | 0.8472 | no | yes | no | yes | **no** |
| Gemma-4-E2B | 0.42 · PC2–PC4 | 0.0839 | no | yes | yes | yes | **no** |

*No checkpoint meets the post-hoc rule in the ten coordinate planes examined. Both calendar controls failed the original full-space rule. Other angle components remain unresolved.*

For days and months, every model:

| Family | qwen3.5-2b | qwen3.5-0.8b | qwen2.5-1.5b | qwen2.5-math-1.5b | gemma-4-e2b |
|---|---|---|---|---|---|
| days | 1.00 · PC1–PC2 · p=0.0310 (twin 0.29) | 0.57 · PC2–PC4 · p=0.6224 (twin 0.57) | 1.00 · PC1–PC2 · p=0.0310 (twin 0.57) | 1.00 · PC1–PC2 · p=0.0270 (twin 0.57) | 0.43 · PC1–PC4 · p=0.8472 (twin 0.29) |
| months | 0.50 · PC2–PC3 · p=0.0220 (twin 0.25) | 0.33 · PC2–PC3 · p=0.3826 (twin 0.25) | 0.33 · PC2–PC3 · p=0.3976 (twin 0.58) | 0.58 · PC2–PC3 · p=0.0040 (twin 0.25) | 0.50 · PC4–PC5 · p=0.0200 (twin 0.42) |
| angles | 0.33 · PC3–PC5 · p=0.3447 (twin 0.33) | 0.33 · PC3–PC5 · p=0.3327 (twin 0.33) | 0.17 · PC2–PC3 · p=0.9890 (twin 0.17) | 0.25 · PC2–PC3 · p=0.8472 (twin 0.42) | 0.42 · PC2–PC4 · p=0.0839 (twin 0.17) |
| digits_0_330 | 0.33 · PC2–PC3 · p=0.3287 (twin 0.33) | 0.17 · PC2–PC3 · p=0.9950 (twin 0.25) | 0.25 · PC2–PC3 · p=0.7912 (twin 0.25) | 0.17 · PC2–PC4 · p=0.9910 (twin 0.25) | 0.33 · PC2–PC5 · p=0.3287 (twin 0.25) |

- **Days:** close in the top-2 plane in 3 of 5 models (all but Qwen3.5-0.8B and Gemma-4-E2B).
- **Months:** close in a lower plane (PC2–PC3 or PC4–PC5) in 3 of 5 models (all but Qwen3.5-0.8B and Qwen2.5-1.5B).
- **Twin:** a closed months loop also appears in 1 of 5 twins (that of Qwen2.5-1.5B). A model without learning can occasionally produce one, so these p-values (unadjusted, one per cell) are descriptive.
- **Power:** with the closure rule the test is conservative ([amendment 2 of the addendum](reports/prereg_addendum_3d.md)), so it can miss weak cycles.

![ordered chains in 3-D](reports/figures/chains3d_qwen3.5-2b.png)

- **What you see:** the prespecified sequences of structures and the other ordered families in their top-3 principal components, trained (top) and twin (bottom), with the path drawn in true order and its shadow on the floor as a depth cue.
- **What to notice:** the ring and space chains run as paths from general to special. PC1–3 hold 65% and 70% of their variance (twin 63% and 70%), so the 3-D view shows about as much of each chain in both models; the difference is the order, which the twin lacks (its Robinson scores are near chance).
- **Caveat:** the order statistics (Robinson score, frequency control) are computed in the full space and printed under the 2-D version below. [Interactive 3-D](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-families).

**In the top-2 plane.**

![cyclic families](reports/figures/cyclic_qwen3.5-2b.png)

- **What you see:** the top-2 principal-component plane of each family; colour runs light → dark along the true order, and the grey path joins consecutive items.
- **What to notice:** days and months go round in their true order in the trained model (cycle score 1.00 and 1.00), and not in the twin. Across models, days score 1 in all 5 models and months in 3 of 5 models (all but Qwen3.5-0.8B and Gemma-4-E2B). For angles, the orange edge is the closure the preregistration predicted (330° next to 0°); in the model it spans the whole plot.
- **Caveat:**
  - Days and months are the positive control, and the PC-plane cycle score is post-hoc.
  - The cycle score also gives 1 to an open arc. In this plane the days' loop closes, but the months' Dec → Jan step is 3.0× a neighbour step, so here they form an open arc. The closed-cycle test above checks this in every plane.
  - [Interactive, every family and layer](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-families).

<p align="center"><img src="reports/figures/circle_depth_qwen3.5-2b.gif" alt="Days and months through every layer of Qwen3.5-2B (top) and its random-init twin (bottom)" width="640"></p>

- **What you see:** the positive control, layer by layer: days and months in the top-2 principal-component plane of Qwen3.5-2B (top row) and of its random-init twin (bottom row), one frame per layer. Each frame is rotated onto the preregistered layer's plane, so the picture does not flip between frames.
- **What to notice:** in the trained model both families keep their cyclic order at almost every depth (days: cycle score 1.00 at the preregistered layer) and break mainly at the final layer (days 0.57, months 0.25). The twin's points stay tangled at every layer (days 0.14 at the preregistered layer).
- **Caveat:** the PC-plane cycle score is post-hoc and unadjusted per layer, and it also rewards an open arc (see the closed-cycle test above). Days and months are the positive control, not a finding about mathematics. Static version at fixed depths: [`circle_depth_qwen3.5-2b.png`](reports/figures/circle_depth_qwen3.5-2b.png). [Interactive, every model, family and layer](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-families).

![angles: predicted vs found](reports/figures/angles_qwen3.5-2b.png)

- **What you see:** the preregistered prediction, what the model does, the bare numbers 0–330, and the random-init twin as a control.
- **What to notice:** the angles are ordered like the numbers (line ρ 0.56 vs circle ρ 0.29; twin line ρ -0.01), so 330° lies far from 0°, contrary to the predicted closure. The angles' distances also match the bare numbers' (ρ = 0.84), but the twins match them too (0.22 to 0.85), and both sets of prompts contain the same numerals.
- **Caveat:**
  - The two thresholds on angle phrases are *met* by all 5 twins (Qwen3.5-2B twin: closure 0.80): their circle-template ρ (0.15 to 0.46, unadjusted p ≤ 0.0085) exceeds their line-template ρ (-0.01 to 0.25). The bare-numeral reference in every twin also fits the circle template better than the line. The protocol expected line-like bare numerals. [Numeral reference measurements](results/scientific_audit/verification.json).
  - This is one prompt format at this model scale. [Interactive](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-families).

![ordered chains](reports/figures/chains_qwen3.5-2b.png)

- **What you see:** the prespecified sequences of structures in the PC plane, trained (top) and twin (bottom), with the Robinson score below each panel.
- **What to notice:** in Qwen3.5-2B the ring and space chains run as ordered paths; in the twin they collapse to a tangle. Across models, the pre-registered test (Robinson and leave-one-out order, Holm, above the twin) holds for the ring chain in 3 of 5 models (all but Qwen3.5-0.8B and Gemma-4-E2B) and for the space chain in all 5 models. The order survives removing word frequency and token count in 4 of 5 models (all but Gemma-4-E2B) (ring) and 4 of 5 models (all but Gemma-4-E2B) (space).
- **Caveat:** the ring chain's names end in four head nouns that form contiguous blocks of its order (rng | ring | … domain | field), and head-noun clusters with no order pass the preregistered test in up to 55% of simulations (audit). Within the six "… domain" items the order is significant in 1 of 5 models (Qwen2.5-Math-1.5B), so the ring chain's order is not established beyond its head nouns. The space chain is ordered within its metric block in all 5 models. [Interactive](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-families).

<a name="axiom-offsets-consistent-but-mostly-word-form"></a>

#### Axiom offsets: consistent, but also present in name-only controls

![how the axiom test works](reports/figures/axioms_explainer_qwen3.5-2b.png)

- **What you see:** how the test works, in four steps on real data.
  1. Each structure is a set of axioms, so the 13 group-like structures sit on the sampled vertices of a binary cube. The sampled binary profiles form a partially ordered set. Commutative magma and unital magma have two incomparable minimal upper bounds in this sample, commutative loop and commutative monoid. The pair lacks a join. One-bit directed offsets remain defined.
  2. Every pair of structures that differ only in commutativity becomes an arrow in the model's top-3 principal components.
  3. The same arrows, moved to one common origin, in the model and in its random-init twin.
  4. A compass for every axiom, measured in the full residual stream: the angle between each arrow and the mean direction of the other arrows of the same axiom. The model is drawn above the dashed line and the twin below it; 0° means "the same way" and 90° means "unrelated".
- **What to notice:** the model's commutativity arrows point one way and the twin's do not: offset consistency 0.53 vs 0.01, with the random-pair null's 95th percentile at 0.20. On the compass, the model's arrows sit well below 90° for associativity and commutativity, and less clearly for identity and divisibility; the twin's sit near 90° for every axiom. But the bundle is not specific to the axiom: X → wooden X gives 0.59 and X → zorbic X 0.68 for the same six heads, against 0.56 for X → commutative X.
- **Caveat:** steps 2 and 3 are pictures in 3 dimensions; the statistic (the mean cosine between the difference vectors) and the compass come from the full space. The compass shows each arrow against the leave-one-out mean of its axiom, a visual aid that is not itself a test. [Interactive, step by step](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-axiom-how).

![axiom profile diagram in 3-D](reports/figures/lattice3d_qwen3.5-2b.png)

- **What you see:** the 13 structures in their top-3 principal components, with true proportions and one fixed camera for every model. One facet per axiom: the 3-D arrows (blue; grey in the twin) are the pairs that differ only in that axiom.
- **What to notice:** the trained model's arrows stay roughly parallel in 3-D, while the twin's point every way. PC1–3 hold 70% of the 13 structures' variance (twin 52%).
- **Caveat:** a 3-D view can still hide or exaggerate parallelism; the cosine matrix below is the evidence. On the site you can rotate it, choose any 3 of the top-5 PCs, and see the analogy query b − a + c placed exactly. [Interactive 3-D](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-lattice).

![axiom profile diagram facets](reports/figures/lattice_axes_qwen3.5-2b.png)

- **What you see:** the same facets in 2-D. Left, the ideal geometry, where each axiom is one fixed step. Each other panel is the same unsupervised PCA plane, highlighting the pairs that differ only in one axiom.
- **What to notice:** in the trained model the highlighted arrows point roughly the same way; in the twin they point everywhere.
- **Caveat:** a 2-D picture can hide or exaggerate parallelism even more than the 3-D view; the next figure shows the full-dimensional evidence. [Interactive, with an analogy playground](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-lattice).

![offset cosine matrices](reports/figures/lattice_cosines_qwen3.5-2b.png)

- **What you see:** the cosine between every pair of single-axiom difference vectors, grouped by axiom.
- **What to notice:** bright red diagonal blocks mean "adding this axiom" is a consistent direction. They are clear for associativity and commutativity, and weaker for identity and divisibility. The dot plot on the right shows that the offsets survive removing the token-count direction, and that the names' character 3-grams (×), with no model at all, are about as parallel: associativity exceeds every word-form baseline with its lexically disjoint pairs passing the null in all 5 models (divisibility in 1 of 5 models (Gemma-4-E2B), identity in none of the 5 models, commutativity in none of the 5 models). Identity's bundle comes from two pairs of pairs that repeat the same head-noun change with and without "commutative" (cosine 0.83 to 0.91); its other cosines average 0.03 to 0.13.
- **Caveat:** hatched cells are cross-axiom pairs that share a structure; their cosine is about ±0.5 even for random vectors, so they carry no evidence. [Interactive](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-cosines).

![group objects](reports/figures/group_objects.png)

- **What you see:** left, how parallel the three parallelograms are (for example, Lie group − topological group vs smooth manifold − topological space) in every model and twin. Right, where "group" and "smooth manifold" rank among the neighbours of "Lie group".
- **What to notice:** the parallelograms clear the null in all 5 models (Qwen3.5-2B: 0.40), but the names' character 3-grams (×) are more parallel (0.61): every parallelogram shares "topological" or "algebraic" on both sides. Trained models place "Lie group" near both parents ("smooth manifold" ranks 6–10). The twins rank "group" 1–2 and "smooth manifold" 6–65; Gemma is the exception, whose twin ranks "smooth manifold" 6, closer than its trained model (10).
- **Caveat:** exploratory. Each row marks the trained model's null (dark tick) and the twin's own null (small grey tick); 2 of 5 twins (those of Qwen2.5-1.5B and Qwen2.5-Math-1.5B) also clear theirs, with p = 0.035 and 0.041. The twins' closeness to "group" is lexical (shared token). [Interactive](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-groups).

![partial-operation family](reports/figures/partial_operation.png)

- **What you see:** a negative result. Offset consistency for the partial-operation family (semigroupoid, small category, groupoid vs semigroup, monoid, group) in all models and twins, against the random-pair null.
- **What to notice:** models with an axis that clears the null: none of the 5 models (Qwen3.5-2B, "total" operation: 0.29, null 95th percentile 0.54).
- **Caveat:** with 6 items and 2–3 pairs per axis, this test has little power; "no evidence" is not evidence of absence. [Interactive](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-partial).

#### Concrete ↔ abstract

![abstraction axis](reports/figures/abstraction_qwen3.5-2b.png)

- **What you see:** the 398 primary concepts on their first two principal components (after frequency and token count are removed), coloured by judge abstraction (left) and pure/applied (middle). Right: judge ratings vs the Mathlib import depth of each concept's definition.
- **What to notice:** PC1 runs roughly from concrete to abstract (ρ = 0.49, twin 0.06; the strength of this rank association is separate from the variance of PC1, which holds 6.6% of the variance), and PC2 from pure to applied. The judges' ratings rise with Mathlib depth.
- **Caveat:** ratings come from LLM judges, and only 32 concepts could be matched to Mathlib. [Interactive](https://burnycoder.github.io/geometry-of-representations-of-mathematics-in-llms/#fig-abstraction).

<!-- RESULTS:END -->

## How it works

The pipeline is drawn in the [architecture figure and graph](#architecture) above.

**What happens when you run it:**
1. `run.py <phase> --config configs/<cfg>.yaml` loads the config and writes a timestamped log, `logs/<time>_<cfg>_<phase>.log`.
2. `concepts` and `arxiv` build the inputs. `data/concepts.csv` comes from pinned Wikipedia glossary revisions, and `data/field_distance.json` from arXiv categories.
3. `extract` loads each model and its random-init twin on the GPU and runs every prompt. It logs each prompt and the greedy next token to `logs/*_prompts.jsonl` and saves the residual-stream activations to `artifacts/acts/<model>/*.npz`.
4. The analysis phases read only those activations and the ground truth. Each writes `results/<cfg>/<file>.json`, and each run records its git SHA, config hash, seed and library versions in `results/<cfg>/manifest.json`.
5. `report` turns one config's results into tables, per-model figures and explorer data. `paper` merges all configs and regenerates four things: the cross-model figures, the README's generated blocks, the summary and reviews, and the paper.

**Pipeline phases** (`python run.py <phase> --config configs/<cfg>.yaml`):

| Phase | What it does | Output |
|---|---|---|
| `calibration` | Simulates the type-I error and power of distance-matrix tests (why we use twin contrasts) | `results/<cfg>/calibration.json` |
| `concepts` | Fetches each Wikipedia glossary at a pinned revision, cleans the terms, flags field leaks, eponyms and polysemous words, keeps ≤ 30 primary concepts per field, and draws a random ≈ 20% pilot split (each concept with probability 0.2); the rest is confirmatory | `data/concepts.csv` |
| `arxiv` | Streams the `categories` column of the arXiv metadata and computes field-to-field cross-listing distances | `data/field_distance.json` |
| `extract` | Runs every item through 8 templates for the trained model and its random-init twin. Stores the residual stream at the concept's last token (and the token mean) for every layer, and logs every prompt plus the greedy next token | `artifacts/acts/<model>/*.npz`, `logs/*_prompts.jsonl` |
| `map`, `shapes`, `lattice` | Preregistered statistics at relative depth 0.5, plus layer curves | `results/<cfg>/*.json` |
| `posthoc` | Labelled post-hoc analyses: all-but-the-top sweep, PC-plane cycles, closed cycles over the top-5 PC planes, matched clustering | `results/<cfg>/posthoc.json` |
| `hierarchy`, `structures`, `chainfreq` | H-A2 cophenetic tree test; group objects and axiom transfer; chain order beyond word frequency and token count | `results/<cfg>/{hierarchy,structures,chain_frequency}.json` |
| `baselines`, `smds` | fastText / Qwen3-Embedding / infini-gram baselines for the field map; supervised-MDS fits of the families (confirmatory model only) | `results/mvp/{baselines,smds}.json` |
| `judges`, `mathlib`, `axes` | LLM-judge abstraction ratings; their validation against Mathlib import depth; principal axes vs abstraction and pure/applied | `data/judge_ratings.csv`, `data/mathlib_depth.csv`, `results/<cfg>/{judges,mathlib,axes}.json` |
| `causal`, `sae`, `compare` | Gated noise-injection test; Qwen-Scope SAE codes; paired model contrast (H-A3) | `results/<cfg>/*.json` |
| `lexical` | Independent audit (post-hoc, [addendum](reports/prereg_addendum_lexical.md)): every field-map, chain and axiom-offset test rerun on word-form baselines (character 3-grams, word bag, layer-0 token bag; the word bag is skipped for chains, whose one-word items give it a constant RDM); duplicated vs disjoint axiom pairs; a held-out abelian-group test; nonce modifiers; exact within-block chain order; a block-only simulation; BCa intervals | `results/<cfg>/lexical.json` |
| `twins` | Independent audit: the confirmatory model's twin statistics over 5 random-init seeds (`configs/twin_seeds.yaml`) | `results/twin_seeds/twins.json` |
| `recheck` | Second independent audit (post-hoc, cached activations only): H-A1 without the eponyms, non-concepts and field roots inside compounds that the frozen flag rules let through (`configs/flag_audit.yaml`), and a matched-modifier control for the held-out abelian test | `results/<cfg>/recheck.json` |
| `report` | Tables, per-model figures and explorer data for one config | `reports/<cfg>_results.md`, `reports/figures/`, `site/data/{index,<model>}.json` |
| `paper` | Cross-model figures (hero, depth curves, forest, architecture, paper card, poster), the README blocks (axiom GIF, scorecard, highlights, results), `reports/summary.md`, `reports/audit_lexical.md`, `reports/reviews/*.md`, `paper/paper.md` and PDF, with every number and count resolved from the results JSON | `README.md`, `reports/summary.md`, `reports/audit_lexical.md`, `reports/reviews/`, `paper/` |

**Run matrix.** Each config is one run. No model is trained: every run is inference plus analysis on released checkpoints and their random-init twins.

| Config | Role | Models (Hugging Face id) | Random-init twin | Templates: concepts / families | Phases behind the shipped `results/` | Outputs | Status |
|---|---|---|---|---|---|---|---|
| `mvp` | Preregistered confirmatory run | [`Qwen/Qwen3.5-2B-Base`](https://huggingface.co/Qwen/Qwen3.5-2B-Base) | one | field-neutral / family; also extracts the two variant conditions that `mvp_variants` reads | `all`: every phase, including judges, Mathlib, axes, causal, SAE, text baselines and SMDS | `results/mvp/` | done |
| `robustness` | Robustness checkpoints, and the H-A3 math-training contrast (Qwen2.5-Math-1.5B vs Qwen2.5-1.5B) | `Qwen/Qwen3.5-0.8B-Base`, `Qwen/Qwen2.5-1.5B`, `Qwen/Qwen2.5-Math-1.5B` | one per model | field-neutral / family | extract map hierarchy shapes chainfreq lattice structures posthoc compare lexical recheck report | `results/robustness/` | done |
| `gemma` | Robustness, second model family | `google/gemma-4-E2B` | one | field-neutral / family | extract map hierarchy shapes chainfreq lattice structures posthoc lexical recheck report | `results/gemma/` | done |
| `mvp_variants` | Exploratory template variants (optional) | `Qwen/Qwen3.5-2B-Base` | one | field-revealing (names the sub-field) / no domain context | map shapes chainfreq lattice structures posthoc lexical report (activations from the `mvp` extract) | `results/mvp_variants/`, figures in `reports/figures/mvp_variants/` | done |
| `twin_seeds` | Audit: spread of the confirmatory model's twin | `Qwen/Qwen3.5-2B-Base` | four extra twins, seeds 1–4 | field-neutral / family | extract twins | `results/twin_seeds/` | done |

- **Shared settings** (in each `configs/<cfg>.yaml`): the confirmatory concept split, relative depth 0.5, 10,000 permutations, 2,000 bootstrap resamples and seed 0.
- **Gemma-4-E2B on 8 GB:** its 2.35B-parameter per-layer-embedding table (262,144 tokens × 256 × 35 layers, from the [model config](https://huggingface.co/google/gemma-4-E2B/blob/main/config.json)) stays in CPU RAM.
- **Planned, not run** (reasons in [`docs/deviations.md`](docs/deviations.md)): Qwen3.5-4B in 8-bit, whose random-init twin cannot be held in 8 GB; the optional OctoThinker pair; persistent homology, since no family has ≥ 30 points.

## Install and run

Requirements: Python 3.12 through [uv](https://docs.astral.sh/uv/); an NVIDIA GPU with ≥ 8 GB, using CUDA 13 wheels per the [uv PyTorch guide](https://docs.astral.sh/uv/guides/integration/pytorch/); about 50 GB of disk (measured: 43 GB of model weights, of which the three judge models are 19 GB, plus 6 GB of activations); pandoc with xelatex for the PDF.

```bash
git clone https://github.com/BurnyCoder/geometry-of-representations-of-mathematics-in-llms
```

```bash
cd geometry-of-representations-of-mathematics-in-llms && uv sync
```

```bash
cp .env.example .env
```

Then set `HF_HOME` and `MATHGEOM_ARTIFACTS` in `.env` to a drive with space.

```bash
uv run pytest
```

```bash
uv run python run.py all --config configs/mvp.yaml
```

`all` runs every phase, including the judges, causal test, SAE, baselines (which need the fastText `wiki-news-300d-1M` vectors) and SMDS, which only the confirmatory config uses. For the other configs, run only the phases they use, in this order (these are the phases behind the shipped `results/`, except that the shipped `mvp_variants` results reuse the variant activations saved by the `mvp` extract; `extract` skips items that are already cached):

```bash
for p in extract map hierarchy shapes chainfreq lattice structures posthoc compare lexical recheck report; do uv run python run.py $p --config configs/robustness.yaml; done
```

```bash
for p in extract map hierarchy shapes chainfreq lattice structures posthoc lexical recheck report; do uv run python run.py $p --config configs/gemma.yaml; done
```

```bash
for p in extract map shapes chainfreq lattice structures posthoc lexical report; do uv run python run.py $p --config configs/mvp_variants.yaml; done
```

```bash
for p in extract twins; do uv run python run.py $p --config configs/twin_seeds.yaml; done
```

The `mvp_variants` config is optional. Then build the generated README blocks (axiom GIF, scorecard and highlights at the top, results below), summary and paper:

```bash
uv run python run.py paper --config configs/mvp.yaml
```

To preview the explorable article locally (it fetches `site/data/*.json`, so it needs a web server rather than a file URL):

```bash
uv run python -m http.server 8791 --directory site
```

**Runtime** on an RTX 5070 Laptop (8 GB), measured from the timestamps in `logs/`:
- Extraction of a model and its twin, field-neutral and family conditions (`logs/*_extract.log`, first model load to last save): about 38 minutes for Qwen3.5-2B (its two exploratory template conditions took another 46 minutes) and 35 minutes for Qwen3.5-0.8B, both slowed because Qwen3.5's hybrid linear-attention layers run transformers' PyTorch `torch_chunk_gated_delta_rule` (neither the `fla` nor the `kernels` package is installed, so no fused kernel is used); about 17 minutes for Qwen2.5-1.5B and 16 for Qwen2.5-Math-1.5B; about 35 minutes for Gemma.
- Analysis: the `shapes` phase, with its 10,000-permutation leave-one-out nulls, is the longest, about 23 minutes per model and its twin (`logs/*_shapes.log`); every other phase takes minutes.

## Features

- **Preregistered.** The hypotheses, metrics, layer and decision rules were frozen as git tag `prereg-v1` before any activation was extracted. Every later change is logged in [`docs/deviations.md`](docs/deviations.md), and post-hoc analyses are labelled as such.
- **Five open base LLMs from two model families**, each with a random-init twin that has the same architecture and tokenizer.
- **Name-only baselines** for every field-map, chain and axiom test: character 3-grams, a bag of words, and the model's context-free token embeddings. The field map also has fastText and Qwen3-Embedding baselines.
- **Statistics:**
  - Mantel and other permutation tests;
  - a stratified paired concept bootstrap (percentile intervals, as preregistered; the audit adds BCa intervals);
  - Freedman–Lane RDM regression;
  - Holm correction;
  - intersection-union tests for conjunctions.
- **Prompt logging.** Every prompt and the model's greedy next token go to a timestamped JSONL log. The logs are [published with the dataset](https://huggingface.co/datasets/BurnyCoder/geometry-of-mathematics-in-llms/tree/main/logs).
- **Provenance.** Each phase records its git SHA, config hash, seed and library versions in `results/<cfg>/manifest.json`. Phases that ran before the manifest existed have no entry: the robustness `map`, `hierarchy` and `compare` runs and the Gemma `map` and `hierarchy` runs. Only local run logs, which are not published, record them.
- **Generated documents.** Every number in the README's generated blocks, the summary, the reviews and the paper is resolved from `results/*/*.json`, and `tests/test_docs_regenerate.py` fails if any of them drifts.
- **Independent checks.**
  - `tests/test_independent_recompute.py` recomputes headline statistics with separate code.
  - `python -m mathgeom.verification.run` reproduces the scientific audit's recalculations ([review](reports/reviews/2026-11-26_scientific_audit.md)).
- **Interactive explorer** with rotatable 3-D views, a layer slider and a trained ↔ twin morph. `.github/workflows/pages.yml` deploys it to GitHub Pages.
- **Accessible, reproducible figures.** The palette is checked for colour-vision deficiency, and PNG/PDF output is byte-stable across reruns.
- **One 8 GB laptop GPU** is enough. Gemma's per-layer embeddings stay in CPU RAM.

## Repository layout

| Path | Contents |
|---|---|
| `run.py` | Single entry point that calls named phases |
| `src/mathgeom/data/` | Glossary fetching/parsing, arXiv field distances, leakage flags, concept table, LLM judges, Mathlib import depth |
| `src/mathgeom/prompts/templates.py` | Field-neutral, field-revealing, family and no-domain templates |
| `src/mathgeom/models/load.py` | Trained and random-init loading (transformers 5.x), Gemma PLE-on-CPU placement |
| `src/mathgeom/extract.py` | Residual-stream extraction with prompt logging |
| `src/mathgeom/geometry/` | Centering, all-but-the-top, RDMs; shape statistics; offset/analogy statistics |
| `src/mathgeom/stats/` | Freedman–Lane RDM regression and BCa intervals (the stratified paired concept bootstrap is in `analyses/map_fields.py`) |
| `src/mathgeom/analyses/` | Field map, hierarchy, shapes, axiom profiles, text baselines, SMDS fits, causal test, SAE, calibration simulations, the audit's word-form baselines (`lexical.py`) |
| `src/mathgeom/report/` | Tables (`render.py`), the visual system (`style.py`: palette checked for colour-vision deficiency), shared figure data (`figdata.py`: unsupervised projections, exact low-dimensional axiom-profile coordinates), static figures (`figures/`; `figures/diagrams.py` draws the architecture figure, the paper card and the conference poster), the explorer export (`site.py`), the audit's tables and decision rules (`audit.py`), and the paper/summary/README builder (`paper.py`; placeholders resolved from results) |
| `configs/` | `fields.yaml` (field ↔ glossary ↔ arXiv ↔ branch), `families.yaml` (ground truth with sources), `flag_audit.yaml` (concepts the frozen flag rules missed, hand-checked; second audit), run configs |
| `docs/` | `prereg.md`, `deviations.md` (every post-hoc change), `data_card.md`, `figures.md` (figure catalogue, visual system, integrity rules, site data) |
| `reports/` | Per-config results (generated), `summary.md` and `audit_lexical.md` (generated), `reviews/` (independent reviews, generated from their `*_template.md`), the two post-hoc addenda (`prereg_addendum_*.md`), `experiments.md` (learnings: what was tried and why) |
| `paper/` | `template.md`, the generated `paper.md` and `paper.pdf` |
| `site/` | Explorable article (`index.html`, `app.js`, `style.css`) reading `site/data/*.json`, with interactive 3-D views; deployed to GitHub Pages |
| `tests/` | Synthetic shape recovery, type-I calibration, leakage, extraction equivalence, report decision rules (pre-registered chain and Holm rules), the audit's word-form baselines and checks (kernel ridge = sklearn `Ridge`, exact block-order p, held-out-pair null, BCa), generated-docs and site consistency |

## Technologies

PyTorch 2.14 (CUDA 13), Hugging Face `transformers` 5.x, `accelerate` and `huggingface_hub`, NumPy/SciPy/scikit-learn/statsmodels, pandas/pyarrow, [`smds`](https://github.com/UKPLab/supervised-multidimensional-scaling) (supervised MDS), BeautifulSoup with the MediaWiki API, wordfreq, the [infini-gram API](https://infini-gram.readthedocs.io/en/latest/api.html), matplotlib with adjustText (label placement), Plotly.js 2.35 (explorable article), pandoc and xelatex (paper), uv, GitHub Actions/Pages. Exact versions are pinned in `uv.lock`.

## To-do

Next steps. Most come from the limitations in the paper (§6) and from [`docs/deviations.md`](docs/deviations.md).
- [ ] **Proof strategies.** Test whether composed proof strategies form manifolds and circuits as models solve harder problems; this is the next question in the introduction.
- [ ] **Causal tests.** Steer or ablate the field-map and chain subspaces, with one shared perturbation for every candidate. The current noise-injection test was inconclusive, and it drew fresh noise for each candidate.
- [ ] **Specificity.** Compare with non-math sub-fields of matched granularity rather than whole sciences.
- [ ] **Word form.** Add stronger name-only baselines. Lexical cues beyond character 3-grams, bags of words and context-free token embeddings are not ruled out.
- [ ] **Angles.** Preregister a search for a circular angle component in subspaces beyond the top-5 principal components.
- [ ] **Twin seeds.** Add random-init seeds for the four robustness checkpoints; only the confirmatory model has five.
- [ ] **Scale.** Run larger models (Qwen3.5-4B and up) on a GPU that holds both a model and its twin.
- [ ] **Remaining planned items.** The OctoThinker pair, and persistent homology on families with ≥ 30 points.
- [ ] **Paper.** Add the architecture figure to the paper.

## Related work this builds on

- Engels et al. 2024, *Not All Language Model Features Are One-Dimensionally Linear* (ICLR 2025), [arXiv:2405.14860](https://arxiv.org/abs/2405.14860).
- Li et al. 2024, *The Geometry of Concepts: Sparse Autoencoder Feature Structure* (Entropy 27(4):344, 2025), [arXiv:2410.19750](https://arxiv.org/abs/2410.19750).
- Karkada et al. 2026, *Symmetry in language statistics shapes the geometry of model representations* (ICML 2026), [arXiv:2602.15029](https://arxiv.org/abs/2602.15029).
- Park et al. 2024, *The Geometry of Categorical and Hierarchical Concepts in Large Language Models*, [arXiv:2406.01506](https://arxiv.org/abs/2406.01506), and the critique by Golechha et al., *Intricacies of Feature Geometry in Large Language Models* (ICLR 2025 blog track, [iclr.cc/virtual/2025/poster/31349](https://iclr.cc/virtual/2025/poster/31349)), which motivates the random-init twin.
- Tiblias et al. 2025, *Hypothesis-Driven Feature Manifold Analysis in LLMs via Supervised Multi-Dimensional Scaling* (SMDS; TMLR 2026; v1 title "Shape Happens"), [arXiv:2510.01025](https://arxiv.org/abs/2510.01025).
- Lei & Cooper 2025, *Layerwise Recall and the Geometry of Interwoven Knowledge in LLMs*, [arXiv:2502.10871](https://arxiv.org/abs/2502.10871).
- Kantamneni & Tegmark 2025, *Language Models Use Trigonometry to Do Addition*, [arXiv:2502.00873](https://arxiv.org/abs/2502.00873).
- Gurnee & Tegmark 2023, *Language Models Represent Space and Time*, [arXiv:2310.02207](https://arxiv.org/abs/2310.02207); Modell et al. 2025, *The Origins of Representation Manifolds in Large Language Models*, [arXiv:2505.18235](https://arxiv.org/abs/2505.18235).
- Kvinge et al. 2025, *Probing the Limits of Mathematical World Models in LLMs* (ICML 2025 workshop poster, [icml.cc/virtual/2025/49128](https://icml.cc/virtual/2025/49128); [OpenReview](https://openreview.net/forum?id=aMaSHy8IgK)).
- Berlioz (2021), *ArGoT: A Glossary of Terms extracted from the arXiv*. Section 4 compares mathematical terms using static embeddings and examines dependencies between their definitions. [Paper](https://arxiv.org/abs/2109.02801)
- Mu & Viswanath 2018, *All-but-the-Top* (ICLR 2018; arXiv v1 also lists Suma Bhat), [arXiv:1702.01417](https://arxiv.org/abs/1702.01417).
- Statistics used throughout: the Mantel test (Mantel 1967, [PMID 6018555](https://pubmed.ncbi.nlm.nih.gov/6018555/)), representational similarity analysis (Kriegeskorte et al. 2008, [doi:10.3389/neuro.06.004.2008](https://doi.org/10.3389/neuro.06.004.2008)), the Robinson order score (Robinson 1951, [doi:10.2307/276978](https://doi.org/10.2307/276978)), the Otsuka–Ochiai coefficient (Ochiai 1957, who credits it to Otsuka, [doi:10.2331/suisan.22.526](https://doi.org/10.2331/suisan.22.526)), partial Mantel tests (Smouse, Long & Sokal 1986, [doi:10.2307/2413122](https://doi.org/10.2307/2413122)), Holm correction (Holm 1979, [JSTOR 4615733](https://www.jstor.org/stable/4615733)) and BCa intervals (Efron 1987, [doi:10.1080/01621459.1987.10478410](https://doi.org/10.1080/01621459.1987.10478410)).
- Guillot & Rousset 2013, *Dismantling the Mantel tests*, [doi:10.1111/2041-210X.12018](https://doi.org/10.1111/2041-210X.12018).
- Anderson & Legendre 1999, *An empirical comparison of permutation methods for tests of partial regression coefficients in a linear model*, [doi:10.1080/00949659908811936](https://doi.org/10.1080/00949659908811936).
- Berger 1982, *Multiparameter Hypothesis Testing and Acceptance Sampling* (the intersection-union test used for the chain conjunction), [doi:10.1080/00401706.1982.10487790](https://doi.org/10.1080/00401706.1982.10487790).
- Diaconis, Goel & Holmes 2008, *Horseshoes in multidimensional scaling and local kernel methods*, [arXiv:0811.1477](https://arxiv.org/abs/0811.1477).
- Snoek, Miletić & Scholte 2019, *How to control for confounds in decoding analyses of neuroimaging data*, [doi:10.1016/j.neuroimage.2018.09.074](https://doi.org/10.1016/j.neuroimage.2018.09.074).
- Qwen2.5-Math report (Math Corpus v2, over 1T tokens), [arXiv:2409.12122](https://arxiv.org/abs/2409.12122).
- Qwen-Scope (Deng et al. 2026), [arXiv:2605.11887](https://arxiv.org/abs/2605.11887).
- fastText English vectors (Mikolov et al. 2018), [arXiv:1712.09405](https://arxiv.org/abs/1712.09405); infini-gram (Liu et al. 2024), [arXiv:2401.17377](https://arxiv.org/abs/2401.17377), over Dolma v1.7 (Soldaini et al. 2024, [arXiv:2402.00159](https://arxiv.org/abs/2402.00159)).
- Model reports: Qwen3.5 ([blog](https://qwen.ai/blog?id=qwen3.5)), Qwen2.5 ([arXiv:2412.15115](https://arxiv.org/abs/2412.15115)), Gemma 4 ([arXiv:2607.02770](https://arxiv.org/abs/2607.02770)), Qwen3-Embedding ([arXiv:2506.05176](https://arxiv.org/abs/2506.05176)), Phi-4-mini ([arXiv:2503.01743](https://arxiv.org/abs/2503.01743)).

## Data and licences

- Wikipedia text: [CC BY-SA 4.0](https://en.wikipedia.org/wiki/Wikipedia:Copyrights).
- arXiv metadata snapshot [`librarian-bots/arxiv-metadata-snapshot`](https://huggingface.co/datasets/librarian-bots/arxiv-metadata-snapshot): CC0 1.0.
- Probed models: Apache-2.0 ([Qwen3.5-2B-Base](https://huggingface.co/Qwen/Qwen3.5-2B-Base), [Qwen3.5-0.8B-Base](https://huggingface.co/Qwen/Qwen3.5-0.8B-Base), [Qwen2.5-1.5B](https://huggingface.co/Qwen/Qwen2.5-1.5B), [Qwen2.5-Math-1.5B](https://huggingface.co/Qwen/Qwen2.5-Math-1.5B), [Gemma-4-E2B](https://huggingface.co/google/gemma-4-E2B)).
- Qwen-Scope SAEs ([SAE-Res-Qwen3.5-2B-Base-W32K-L0_50](https://huggingface.co/Qwen/SAE-Res-Qwen3.5-2B-Base-W32K-L0_50)): the card's metadata says `license: other` ("qwen"), and the repository's LICENSE file is the Apache-2.0 text; the card's Caution section also prohibits using the interpretability tools for non-scientific purposes to interfere with model capabilities or to produce harmful content.
- Judge models: Apache-2.0 ([granite-4.0-micro](https://huggingface.co/ibm-granite/granite-4.0-micro), [SmolLM3-3B](https://huggingface.co/HuggingFaceTB/SmolLM3-3B)) and MIT ([Phi-4-mini-instruct](https://huggingface.co/microsoft/Phi-4-mini-instruct)).
- Baselines: [Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B), Apache-2.0; [fastText wiki-news-300d-1M](https://fasttext.cc/docs/en/english-vectors.html), CC BY-SA 3.0; word counts from the [infini-gram API](https://infini-gram.readthedocs.io/en/latest/api.html) (index `v4_dolma-v1_7_llama`, i.e. Dolma v1.7).
- [`smds`](https://github.com/UKPLab/supervised-multidimensional-scaling) (supervised MDS): Apache-2.0.
- Mathlib4 (judge validation; only names, docs maps and import headers are read): [Apache-2.0](https://github.com/leanprover-community/mathlib4/blob/master/LICENSE).

The dataset card is in [`docs/data_card.md`](docs/data_card.md).
