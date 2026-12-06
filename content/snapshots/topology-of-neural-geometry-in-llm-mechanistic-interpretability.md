# Topology of neural geometry

<a id="at-a-glance"></a>

Research in mechanistic interpretability is finding that all sorts of concepts in LLMs are internally in activations represented as various shapes, such as days in a week being represented by a circle, as seen in [Goodfire’s neural geometry work](https://www.goodfire.com/research/neural-geometry). Here we count holes in those shapes using topology of top-3-PCA neural activation clouds: exact Betti numbers of fitted shapes, persistent homology, and a test of whether cyclic concepts travel around a hole.

**What it is.** A topological analysis of point clouds from the sibling **shape-fitting** project, whose fitter chooses among 13 geometric shape families. Its main view of each cloud is the **top three principal components (PCs)**, the directions that capture the most variation in the points. For weekdays, one point is Llama-3.1-8B’s residual stream at the weekday token in one prompt. “Two days from Monday” and “five days from Monday” give separate points with the same Monday label. Other clouds contain weights, such as one embedding per residue in a modular-addition network. The 44 datasets include model observations, toy networks and controls. [Sibling shape-fitting project](https://github.com/BurnyCoder/shape-fitting-in-neural-geometry-in-llm-mechanistic-interpretability) · [Pinned calendar extraction](https://github.com/BurnyCoder/shape-fitting-in-neural-geometry-in-llm-mechanistic-interpretability/blob/4c5f3b665381380c81af22827bb3959032dac417/src/neurogeom/realdata/llm_sets.py#L110-L132) · [Dataset inventory](results/science/dataset_assessment.csv)

**How it works.** Two instruments read the same projected points. **Method A** takes the shape family and parameters the source fitter chose and reads off their exact Betti numbers: connected components, independent loops and enclosed voids. **Method B** measures persistent homology of the points with a [GUDHI](https://gudhi.inria.fr/) alpha complex and compares the most persistent loop with simulated clouds that share the sampling design. A circular coordinate from [DREiMac](https://dreimac.scikit-tda.org/) then tests whether the semantic order, such as Monday → Tuesday → … → Sunday, follows the angle around the hole and winds around it exactly once. A benchmark of 39000 synthetic clouds with known topology scores the instruments against baselines and controls. [Methods in detail](#methodology) · [Architecture](#architecture-graph)

**Motivation.** Interpretability researchers have found shapes in several kinds of neural representation.

- Engels et al. found circular weekday and month representations and intervened on calendar subspaces. Yedidia visualized a helix in GPT-2 small’s positional embeddings projected onto three PCs. An open helix winds around an axis and still has two ends. That distinction matters when interpreting a round-looking plot. [Engels et al., ICLR 2025](https://arxiv.org/abs/2405.14860) · [Yedidia, 2023](https://www.lesswrong.com/posts/qvWP3aBDBaqXvPNhS/gpt-2-s-positional-embedding-matrix-is-a-helix)
- Nanda et al. traced grokked modular addition to sine and cosine components at learned frequencies. Those frequencies give concrete predictions for the order of the residues around a circle. Modell et al. showed approximate loops for colour names and dates of the year in projections of text embeddings. [Nanda et al., 2023](https://arxiv.org/abs/2301.05217) · [Modell et al., 2025, Figure 1](https://arxiv.org/abs/2505.18235)
- Wurgaft et al. moved activations along a fitted manifold during a model’s forward pass. In their weekday experiment, output probability shifted through adjacent days in order, Monday → Tuesday → Wednesday → Thursday. This motivates looking for paths that could guide steering. [Wurgaft et al., 2026, §3.2](https://arxiv.org/html/2605.05115v1) · [Goodfire’s illustrated explanation](https://www.goodfire.com/research/manifold-steering) · [The Neural Geometry series](https://www.goodfire.com/research/neural-geometry)

**The question here.** Is there a hole you can travel around in the measured point cloud, and does following the semantic cycle go around that hole exactly once? We compare the source’s fitted shape with a direct measurement on the same points. A path that meets both geometric and semantic criteria is a candidate for an intervention. Whether moving along it changes this model’s answers in order is the amended primary hypothesis, H6. Both its simulated and model-intervention stages remain **untested**. [Study contribution and related work](reports/state-of-the-art-review.md) · [Registration and amendments](reports/preregistration.md) · [Steering design](reports/exp6_steering.md)

**What works and what doesn't.** All real-data results are observational: they describe geometry and label order, not causal use by the model.

- *Negative, registered.* The full registered observational test passes for **0 of three primary datasets by fitted shape and 0 by persistent homology**. Weekdays, months and modular residues fail at different steps. Residues align and wind once in three dimensions, then lose the required coordinate in ten PCs. [Paper](paper/main.pdf) · [Condition-by-condition results](results/science/decisions.csv)
- *Negative.* The weekday loop test gives p = 0.094. For days with times, the loop that passes fills within a single day’s prompts. Months align and wind once only after relaxing the coordinate setting post hoc. The registered criteria for telling cyclic from ordinal concepts reach balanced accuracy 0.50. [Findings by dataset](#findings-in-the-measured-projections)
- *Positive, in 3D.* Residues mod 113 align with the registered 3D coordinate (R = 0.973) and wind once; hues do too (R = 0.949), but the prompt colours’ own RGB triples give a hue-aligned loop as well (p = 0.001). No ordinal concept, random-initialization network or random process passes the registered rule. Only 3 toy networks of superposition have a void that passes the Benjamini–Hochberg adjustment. [Results by role](#side-by-side-method-baselines-controls-and-ablations)
- *Mixed, on synthetic clouds.* Persistence (P, 0.618) beats the majority-vector control (Bc, 0.555) but trails a validation-tuned threshold (Ba, 0.714) and the fitted-family baseline (Bb, 0.812) in equal-family accuracy. [Benchmark](#synthetic-benchmark)

**26 November 2026 scientific audit.** Including connected components gives full-vector agreement on **27/44** real datasets. The corrected flagged-cloud false-positive count is **350/4144**. Persistence beats the fitted-family baseline on arcs and the sphere family under the registered catalog convention. Both rankings reverse when the target uses the actual angular domains, with the same predictions and eligible examples. [Independent review and claim ledger](reports/reviews/2026-11-26-scientific-audit.md) · [Comparison with paired intervals](results/science/benchmark.csv) · [False-positive cohorts](results/science/false_positives.csv)

**Novelty.** The contribution is the comparison on the same saved representations. A fitted circular parameter, a statistically unusual loop and a once-around semantic traversal each make different predictions. Testing all three, and publishing the conditions that failed, gives a way to evaluate a proposed steering path before an intervention. The explorer lets you select a dataset, vary the radius and click a persistence interval to see the points and labels involved. [Interactive explorer](https://burnycoder.github.io/topology-of-neural-geometry-in-llm-mechanistic-interpretability/) · [Methods and related work](reports/state-of-the-art-review.md) · [Worked example](docs/worked_example.md) · [Closest comparisons](#evidence-and-remaining-questions)

**Features and technologies.** One registered pipeline with named phases, design-matched null tests, a synthetic benchmark with baselines and controls, an audit replay, generated tables and figures, a paper and an interactive explorer, built with Python, GUDHI, ripser.py, DREiMac, matplotlib, Plotly.js and LaTeX. [Features](#features) · [Technologies](#technologies)


[Animated visualizations](#animated-visualizations) · [Interactive cloud explorer](https://burnycoder.github.io/topology-of-neural-geometry-in-llm-mechanistic-interpretability/) · [Interactive examples](https://burnycoder.github.io/topology-of-neural-geometry-in-llm-mechanistic-interpretability/examples.html) · [Public audit tables](https://burnycoder.github.io/topology-of-neural-geometry-in-llm-mechanistic-interpretability/scientific-audit.html) · [Inputs and results on Hugging Face](https://huggingface.co/datasets/BurnyCoder/topology-of-neural-geometry)

<a id="the-study-in-one-image"></a>

## The study in one image

![The study in one image: two example clouds with their verdicts, registered results by role group and the synthetic benchmark](docs/figures/fig_overview.png)

The row under the title is the analysis flow: Method A and Method B, the once-around test, which Method B repeats in ten PCs, and the registered decision. Panels (a) and (b) show two clouds in their top three PCs, coloured by position in the semantic cycle and titled with their figure verdicts. Panel (c) shows the role table from the [side-by-side comparison](#side-by-side-method-baselines-controls-and-ablations) as shares, including the post hoc column. Panel (d) shows the synthetic benchmark scores with 95% intervals. The footer repeats the registered outcome, 0/3 by fitted shape and 0/3 by persistent homology. The image is 16:9 for sharing. [Figure code](src/neurotopo/report/figures.py) · [Verdict rules](src/neurotopo/report/examples.py)

## The study as a NeurIPS poster

![The study as a NeurIPS conference poster: motivation, data, the two methods and the traversal test, results on the observed clouds, the synthetic benchmark, robustness and conclusions](docs/figures/fig_poster.png)

The poster tells the whole study in seven sections: motivation, question, data, method, results on the observed clouds, synthetic benchmark and conclusions. Robustness checks and references are included. Its 14:9 landscape canvas matches the [NeurIPS 2026 main-conference poster size](https://neurips.cc/Conferences/2026/PosterInstructions), 140 cm × 90 cm, at about half scale, so the 13 pt body text prints at about 26 pt. The results grid and the cloud titles are drawn by the same code as the overview above, so they show the same counts and figure verdicts. Every number is filled in from `results/` when `run.py report` runs. [Poster code](src/neurotopo/report/poster.py) · [Full-resolution image](docs/figures/fig_poster.png)

<a id="architecture-graph"></a>

## Architecture

![Data flow from source clouds to fitted coordinates, persistence, and semantic tests](docs/figures/fig_pipeline.png)

The diagram shows the two instruments and the semantic test. The graph below adds the synthetic benchmark and the publication outputs.

```mermaid
flowchart TD
    input["Pinned fits, activations, weights and labels"] --> A["A · fitted family, margin and angular coordinate"]
    input --> B["B · alpha persistence, Gaussian reference and Rips coordinate"]
    A --> order["Compare measured angles with semantic order and winding"]
    B --> order
    order --> decision["Registered decisions and ten-PC robustness"]
    synth["Validation and test clouds with known parameters"] --> bench["Score estimators and baselines under both target conventions"]
    decision --> publication["Result tables, paper and interactive explorer"]
    bench --> publication
    decision -.-> H6["H6 · planned steering experiment"]
```

[Phase implementation](run.py) · [Experiment plan](reports/plan.md) · [Machine-readable analysis settings](configs/base.yaml)

<a id="results"></a>

## What we found, in plain words

Imagine placing a small ball around every activation and slowly increasing the radius. A loop can appear when neighbouring balls meet and disappear when they fill its centre. We first ask how long that loop lasts relative to loops in simulated clouds with a similar spread and sampling design. We then ask whether the *labels* travel around it. Following Monday → Tuesday → … → Sunday → Monday should make one complete turn. A loop confined to different prompts for Monday would answer a different question. [Worked example with a toy week](docs/worked_example.md) · [Interactive walkthrough](https://burnycoder.github.io/topology-of-neural-geometry-in-llm-mechanistic-interpretability/worked_example.html)

![Selected projected loops in residues, months and hues, and enclosing shells in toy networks](docs/figures/fig_highlights.png)

The top row shows each selected cloud’s most persistent loop. It had to pass a Benjamini–Hochberg correction across clouds, and the labels had to wind once along the drawn path. Both were post hoc display criteria. The bottom row shows the toy networks whose most persistent void passed the corresponding correction. Each point in those panels represents a feature direction in a small model of superposition. [Selection rules](src/neurotopo/report/examples.py) · [Loop measurements](reports/loops.md) · [Void measurements](reports/voids.md) · [Elhage et al. on toy models](https://transformer-circuits.pub/2022/toy_model/index.html)

### Animated visualizations

![Growing balls around each point in the highlighted clouds, viewed in 3D](docs/figures/anim_highlights_3d.gif)

**Watch a loop or void form and fill.** The balls grow at the same radius across clouds, each normalized to unit RMS radius. The camera turns while the radius increases. A foreground ball can obscure a hole that is still open. The status in each panel follows the feature’s measured birth and death radii. [Highlighted features and intervals](src/neurotopo/report/examples.py)

![Cross-sections through the same loops and voids as the radius grows](docs/figures/anim_highlights.gif)

**Look inside the same clouds.** In a slice, a ball at distance *h* from the plane cuts a disk of radius √(r² − h²) when *h* ≤ *r*. A heavy red path or shell marks the selected interval while it is alive. Blue marks a region near the illustrated void centre that the growing balls still leave empty. [How the frames are constructed](src/neurotopo/report/figures.py) · [Interactive radius slider](https://burnycoder.github.io/topology-of-neural-geometry-in-llm-mechanistic-interpretability/examples.html)

![Growing alpha complexes above the birth and death diagrams for the example datasets](docs/figures/anim_examples.gif)

**Follow one loop into its persistence diagram.** The upper panels show the edges present at the current radius. Below, each dot marks a loop’s birth and death. The ring marks the loop with the largest death-to-birth ratio. A loop that dies before any two concept clusters touch is confined to one cluster. [Worked example with distances and radii](docs/worked_example.md)

![Rotating 3D projections for hues, residues, months and weekdays](docs/figures/anim_clouds.gif)

**Inspect the point clouds from different angles.** Here the points stay fixed while the viewpoint rotates. Colour marks position in the semantic cycle. The residue panel uses the frequency selected by the alignment test. [Traversal measurements](results/exp3/method_b.json)

<a id="evaluation-scores-method-vs-baselines-controls-and-ablations"></a>

## Side-by-side: method, baselines, controls and ablations

### Synthetic clouds with known topology

Every estimator predicts a Betti vector for the same 30114 eligible test clouds. The score averages exact-match accuracy within each family, then weights the 13 families equally. The last column is the paired difference from P with a generator-chunk bootstrap interval; a negative value means the comparator is better. [Scores and intervals](results/exp1/summary.json) · [Scoring code](src/neurotopo/experiments/exp1_synthetic.py)

| Estimator | Role | Prediction rule | Equal-family accuracy | 95% CI | P − estimator (95% CI) |
|---|---|---|---:|---|---|
| P | main method | alpha persistence, empirical Gumbel score per bar | 0.618 | [0.610, 0.626] | — |
| S | ablation | Rips persistence for loops instead of alpha | 0.660 | [0.651, 0.670] | -0.042 [-0.051, -0.033] |
| Ba | baseline | alpha persistence thresholds tuned on validation clouds | 0.714 | [0.703, 0.725] | -0.096 [-0.108, -0.084] |
| Bb | baseline | catalog topology of the fitted shape family | 0.812 | [0.807, 0.816] | -0.194 [-0.203, -0.185] |
| Bc | control | always the majority vector of the validation clouds | 0.555 | [0.553, 0.557] | 0.063 [0.055, 0.071] |
| MC | comparator, smaller subset | fitted Gaussian Monte Carlo reference | 0.594 | [0.561, 0.629] | 0.021 [-0.021, 0.060], same subset |

![Catalog accuracy with confidence intervals for the persistence estimators and baselines](docs/figures/fig_exp1_estimators.png)

### Observed clouds: test sets against controls

Read across a row to see where a proposed semantic loop stops meeting the criteria. The 3D traversal column requires a loop, alignment with the labels and one turn. The next column also requires the ten-PC coordinate to align and wind once. The last column relaxes the coordinate setting after seeing the results. The primary H1 decision uses Holm correction across the six planned alignments. The condition-by-condition file records failed conditions and unavailable coordinates separately. [Registered decisions](results/science/decisions.csv) · [H1–H6 evidence matrix](results/science/matrix.csv)

<!-- BEGIN:readme_roles -->
| role | sets | loop in top-3 PCs (MC null, p < 0.05) | A: resolvable fitted hole, goes around | B: loop, goes around (θ_B, 3D) | B + top-10 check (full H1-B rule) | goes around once, post hoc (3D) |
|---|---|---|---|---|---|---|
| test: cyclic, primary (H1) | weekdays, months, grokking_WE | 2/3 | 0/3 | 1/3 | 0/3 | 2/3 |
| test: cyclic, secondary (H3) | days_time | 1/1 | 0/1 | 0/1 | 0/1 | 0/1 |
| test: cyclic, exploratory | colors | 1/1 | 1/1 | 1/1 | 0/1 | 1/1 |
| negative control: ordinal concepts (H2) | gpt2_wpos, counting, pythia_counting, years, temperature, age | 0/6 | 0/6 | 0/6 | 0/6 | 0/6 |
| control: random-init networks (H2) | C3_weekdays_init, C3_months_init, C3_grokking_WE_init | 1/3 | 0/3 | 0/3 | 0/3 | 0/3 |
| control: random walks / Gaussian processes (H2) | 20 sets | 0/20 | 0/20 | 0/20 | 0/20 | 0/20 |
<!-- END:readme_roles -->

### Better or worse, in plain words

- **Against the control.** Persistence predicts the right topology more often than always guessing the most common answer (P − Bc = 0.063), so it carries information about shape.
- **Against the baselines.** The validation-tuned threshold and the fitted shape family both do better than P (P − Ba = -0.096, P − Bb = -0.194). Bb’s largest leads are on loop-bearing families, for example ellipses (0.257 for P against 0.990), cones (0.007 against 0.943) and tori (0.000 against 1.000). P does better on arcs (0.651 against 0.576) and on the sphere family (0.687 against 0.609) under the catalog convention, a lead that reverses under the angular-domain target.
- **Against the ablation.** Replacing the alpha complex by a Rips complex for loops raises accuracy (P − S = -0.042). On the observed clouds the same swap lowers the leading loop ratios of hues, months and weekdays (sensitivity table below).
- **Against the Gaussian comparator.** On the subset where both run, P − MC = 0.021, and its 95% interval, from -0.021 to 0.060, includes zero.
- **On the observed clouds.** Method A finds no resolvable fitted hole that a primary cyclic concept goes around. Method B finds loops, and the residues go around theirs in 3D. Neither passes the full rule. No control passes a traversal stage, although a random-initialization network has a 3D loop. This bounds false positives in this sample but cannot show specificity while sensitivity on the primary datasets is this low.

### Sensitivity to projection, prompts, subsampling and seed

| Change | Observed sensitivity |
|---|---|
| Replace the 3D alpha complex with Rips | Leading loop ratio for hues 5.02 → 4.97, months 1.72 → 1.57, weekdays 1.32 → 1.30. |
| Remove the prompt-offset means | Loop p-values change from 0.002 to 0.003 for months and 0.094 to 0.391 for weekdays. |
| Change the Monte Carlo seed | The original residue loop p-value is 0.001. The two alternate seeds give 0.001 and 0.001. |
| Subsample the observations and match the reference to the smaller sample size | Fraction retaining a 3D loop above threshold is 1.00 for hues, 0.93 for months, 0.33 for residues and 0.07 for days with times. |
| Apply the ten-PC loop test to smooth random curves | 0 of 20 exceed their references. This control covers the particular random walks and Gaussian processes generated here. |
| Vary the noise estimate for Method A | The margin screen admits 27 fits with the main estimate, 41 using the median term alone, and 24 when doubling the coverage term. |

Seed changes probe Monte Carlo variability. Subsampling probes dependence on the measured observations. Neither supplies new checkpoints or prompt distributions. [Robustness estimates](reports/exp4_exp5.md) · [Subsample analysis](reports/exp7_audit.md) · [Smooth-curve controls](results/exp9_audit4/c1_top10.csv)

<a id="output-examples-test-sets-controls-and-the-null"></a>

## Concrete inputs and outputs

### Observed clouds: one input, the prediction and both outputs

Each row starts from one input as the source project recorded it: a prompt and the hidden state that becomes one point, or the weight matrix whose rows are the points. The prediction column states what the cyclic hypothesis expects. Model activations have no ground-truth topology, so the outputs are compared with that prediction; the synthetic table below has a known answer. The verdict column uses the same words as the figures. [Pinned prompt builders](https://github.com/BurnyCoder/shape-fitting-in-neural-geometry-in-llm-mechanistic-interpretability/blob/4c5f3b665381380c81af22827bb3959032dac417/src/neurogeom/realdata/llm_sets.py#L39-L60) · [Fitted shapes](results/exp0/real_topology.csv) · [Loop tests](results/exp2/invariants.csv) · [Registered coordinates](results/exp3/method_b.json) · [Table code](src/neurotopo/report/build.py)

<!-- BEGIN:io_examples -->
| dataset | one input (one point) | cyclic hypothesis predicts | A: fitted family, Betti | B: 3D loop p | B: 3D alignment R, winding | 3D summary (figure verdict) | full registered rule (H1-B) |
|---|---|---|---|---|---|---|---|
| weekdays | “Let's do some days of the week math. One day from Monday is” → meta-llama/Llama-3.1-8B, layer 5, hidden state at the day token | a loop the labels wind around once | helix, (1, 0, 0) | 0.094 | no coordinate | 3D loop test below threshold | not met |
| months | “Let's do some calendar math. One month from January is” → meta-llama/Llama-3.1-8B, layer 5, hidden state at the month token | a loop the labels wind around once | helix, (1, 0, 0) | 0.002 | no coordinate | 3D loop; alignment only post hoc | not met |
| grokking_WE | W_E[0:113] after training; 1-layer transformer trained on (a+b) mod 113 (Nanda et al. 2023 hyperparameters) | a loop the labels wind around once | helix, (1, 0, 0) | 0.001 | 0.97, -1 | 3D alignment and winding | not met |
| days_time | “It's 1:00 AM on Monday” → meta-llama/Llama-3.1-8B, layer 19, last token | a loop the labels wind around once | ringing, (1, 0, 0) | 0.013 | no coordinate | 3D loop within one cluster | not met |
| colors | “The hex code #592626 is for the color” → meta-llama/Llama-3.1-8B, layer 19, last token | a loop the labels wind around once | cone, (1, 1, 0) | 0.001 | 0.95, -1 | 3D hue alignment also in RGB | not met |
| years | “The date is year 1801” → meta-llama/Llama-3.1-8B, layer 19, last token | no loop the labels wind around (control) | cone, (1, 1, 0) | 0.775 | no coordinate | 3D loop test below threshold | not met |
| gpt2_wpos | gpt2 (small) wpe.weight rows 1..1023; gpt2 | no loop the labels wind around (control) | sphere, (1, 0, 1) | 1.000 | no coordinate | 3D loop test below threshold | not met |
<!-- END:io_examples -->

![Examples of projected activation clouds and controls](docs/figures/fig_examples.png)

The upper panels show two PCs for display. In the lower panels, each bar is the most persistent 3D loop’s death-to-birth ratio divided by the null’s 95th percentile. A bar above the dashed line can come from structure *within* a concept. The weekday and days-with-times localisations in the [findings table](#findings-in-the-measured-projections) show how to read one. [Measurements behind the figure](results/exp2/invariants.csv) · [Localisation check](reports/exp7_audit.md)

### Synthetic clouds: predictions against the known topology

For six families, one eligible test cloud each was drawn uniformly at random with the study’s fixed seed. A first draft took the first cloud in row order, which always came from the smallest size bin. A mark ✓ means the predicted vector matches the catalog target under the registered rule. These rows illustrate the inputs; the accuracy table above is the evaluation. [Per-cloud predictions](results/exp1/per_cloud.csv.gz) · [Selection code](src/neurotopo/report/build.py)

<!-- BEGIN:synthetic_examples -->
| family | sample | points N | noise σ | margin ratio ρ_A | catalog target | P | S | Ba | Bb |
|---|---|---|---|---|---|---|---|---|---|
| ellipse | 2-2-1322 | 97 | 0.088 | 2.563 | (1, 1, 0) | (1, 0, 0) ✗ | (1, 1, 0) ✓ | (1, 1, 0) ✓ | (1, 1, 0) ✓ |
| sphere | 1-1-2298 | 40 | 0.055 | 1.624 | (1, 0, 1) | (1, 0, 0) ✗ | (1, 0, 0) ✗ | (1, 0, 0) ✗ | (1, 0, 0) ✗ |
| torus | 3-0-3063 | 598 | 0.009 | 1.540 | (1, 2, 1) | (1, 0, 2) ✗ | (1, 0, 2) ✗ | (1, 2, 1) ✓ | (1, 2, 1) ✓ |
| arc | 1-1-1144 | 18 | 0.041 | 1.737 | (1, 0, 0) | (1, 0, 0) ✓ | (1, 0, 0) ✓ | (1, 0, 0) ✓ | (1, 0, 0) ✓ |
| helix | 3-1-1585 | 481 | 0.026 | 6.536 | (1, 0, 0) | (1, 0, 0) ✓ | (1, 0, 0) ✓ | (1, 0, 0) ✓ | (1, 0, 0) ✓ |
| blob | 0-1-61 | 5 | 0.036 | inf | (1, 0, 0) | (1, 0, 0) ✓ | (1, 0, 0) ✓ | (1, 0, 0) ✓ | (1, 0, 0) ✓ |
<!-- END:synthetic_examples -->

## In expert terms

Each dataset is a labelled point cloud of hidden states or weight rows. It is centred, projected onto its top three PCs and scaled to unit RMS radius. Method A maps the source fitter’s family and parameters to a catalog Betti vector (β₀, β₁, β₂) and a margin ratio ρ<sub>A</sub> = *m*/(2ν). Method B computes alpha-complex persistent homology over 𝔽₂, scores the most persistent H₁ class by its death/birth ratio, ranks it among maxima from design-matched Monte Carlo clouds, and adjusts across the 44 datasets with Benjamini–Hochberg. The traversal test takes a DREiMac circular coordinate from a landmark Rips cohomology class over 𝔽₄₇, averages it per concept, and requires alignment with the semantic phases (label-permutation p, Holm across the six planned alignments) and winding number ±1, in 3D and again in the top ten PCs. H1 applies this conjunction to the three primary cyclic datasets, H2 to ordinal and random controls, and H5 is equal-family exact Betti accuracy on 39000 synthetic clouds. The evidence is correlational geometry; the interventional test, H6, has not been run. [Registered hypotheses and criteria](reports/preregistration.md) · [Methods](docs/methodology.md) · [Glossary](docs/glossary.md)

## Detailed results by dataset and hypothesis

### Findings in the measured projections

| Dataset or group | Evidence and scope |
|---|---|
| Weekdays | The top-three-PC loop test gives p = 0.094. The leading loop fills at radius 0.032, before prompts for any two weekdays touch (0.192). The fitted open helix can order days by angle around its axis. H1-A requires a hole in the fit itself. |
| Months | The 3D loop passes (p = 0.002). The short persistence interval leaves the registered circle coordinate unavailable. Relaxing the setting after the analysis gives alignment R = 0.72 and winding 1. The December–January step is 1.9 times the median step. A nearly closed arc remains compatible with the observations. |
| Residues mod 113 | Order the residues by 20 × residue modulo 113. That sequence aligns with the registered 3D coordinate (R = 0.973) and winds once. The leading loop exceeds its 3D reference (p = 0.001). The required ten-PC coordinate is unavailable. |
| Days with times | The leading 3D loop exceeds its Gaussian reference (p = 0.013) and fills at 0.045, within a single day’s prompts. That location explains how a loop can pass the statistical test while the day-of-week traversal fails H3. |
| Colour hue | Hue winds once in the registered 3D coordinate (R = 0.949). The prompt colours’ own RGB triples also give a hue-aligned loop (loop p = 0.001). Stimulus design is a competing explanation. The experiment leaves the model mechanism unresolved. |
| Ordinal concepts and controls | The registered conjunction passes for none. Some ordinal concepts exceed a ten-PC loop reference. Negative controls bound what we saw in this sample, and the low sensitivity on primary datasets limits claims about specificity. |

[Per-dataset measurements and conditional uncertainty](results/science/dataset_assessment.csv) · [Coordinates and winding](results/exp3/method_b.json) · [Relaxed coordinates](results/exp3/posthoc_relaxed_range.json) · [Control outcomes](reports/exp3_cyclic.md) · [RGB and localisation](results/exp7_audit/summary.json)

#### Sources of the observations and fits

The calendar data use the named day or month token at Llama-3.1-8B hidden-state index 5. Hues, years, ages, temperatures and days with times use the last prompt token at index 19. The city truth statements use index 12. The counting sets average activations by character count since the last newline in Llama-3.1-8B and Pythia-410m. Each GPT-2 position and each modular residue supplies a row of a weight matrix. The [dataset and layer guide](reports/summary.md#datasets-from-the-source-project) and [individual measurements](reports/findings_per_dataset.md) identify all models, controls and sampling units.

The shape fitter assigns all three primary clouds to open helices. Their margin ratios are 0.11 for weekdays, 0.11 for months and 0.23 for residues. Fitted azimuth also winds once for 8 of 8 smooth-process controls fitted as helices. On the month fit a second harmonic describes axial height with R² = 0.83. The fitted harmonic assumes periodicity. The measured December–January step provides a separate closure diagnostic. [Coordinates on fitted shapes](reports/coords_check.md) · [Fits, margins and dense-sampling checks](reports/exp0_analytic.md)

Two exploratory comparisons show what the fit can miss. The GPT-2 position fit calls a sphere, yet its leading observed void has p = 1.000 against the fitted Gaussian reference. The city-statement prediction of two components gives 1 by the tuned component estimator. That test asks about separation into connected groups. A supervised direction can discriminate labels even when a cloud has one connected group. [Point-cloud invariants](reports/exp2_invariants.md) · [Geometry of Truth](https://arxiv.org/abs/2310.06824)

<a id="preregistered-verdicts-and-findings-per-dataset"></a>

### Results by hypothesis and control group

The role table in the [side-by-side comparison](#observed-clouds-test-sets-against-controls) gives the H1–H3 stages for every group. For H4, A’s catalog vector agrees with B’s component estimate and counts of detected loops and voids across radii in 27/44 datasets. Comparing just the loop and void counts yields 31/44. The registered comparison of criteria for distinguishing cyclic from ordinal concepts gives balanced accuracy 0.50 for each criterion. All three missed every cyclic positive under those rules. H5 evaluates the instrument on generated shapes below. H6 requires a steering experiment. [H4 vectors by dataset](results/science/h4_datasets.csv) · [Hypothesis outcomes](results/science/hypotheses.json)

#### Loop order, projections and negative controls

![Angular traversal and concept order for the selected clouds](docs/figures/fig_traversal.png)

The traversal plot compares the semantic angle with the measured angle. Colour indicates semantic position. A strong alignment describes the order of the labels in that projection. The intervention that would test its effect on model outputs is H6. [Traversal measurements](results/exp3/method_b.json) · [Steering design](reports/exp6_steering.md)

![Projected clouds with loop and void persistence diagrams](docs/figures/fig_real_gallery.png)

![Leading loop statistics against each cloud’s Gaussian reference](docs/figures/fig_null_tests.png)

![Ten-PC loop statistics and the matched null thresholds](docs/figures/fig_top10.png)

Each reference uses the corresponding cloud’s design. The ten-PC plot measures a Rips loop statistic. The registered robustness condition also needs a circle coordinate and the correct semantic traversal in those PCs. [Projection checks](reports/exp4_exp5.md) · [Matched ten-PC references](results/exp5/topk_null.csv)

<a id="method-b-on-key-clouds-exp2-exp3"></a>

#### Loop detection, alignment and winding by dataset

| Dataset | 3D death/birth | Null 95th percentile | 3D loop p | BH q | Registered 3D alignment R, winding | Relaxed 3D R, winding (post hoc) | Ten-PC Rips ratio vs 95th percentile, nominal p (post hoc) |
|---|---:|---:|---:|---:|---|---|---|
| colours (hue) | 5.02 | 2.38 | 0.001 | 0.011 | 0.95, -1 | 0.94, -1 | 2.67 vs 1.61, p = 0.005 |
| grokked residues (k = 20) | 2.45 | 1.83 | 0.001 | 0.011 | 0.97, -1 | 0.96, -1 | 1.16 vs 1.32, p = 1.000 |
| months | 1.72 | 1.44 | 0.002 | 0.018 | no coordinate | 0.72, 1 | 1.13 vs 1.23, p = 0.550 |
| days with times (day) | 2.01 | 1.87 | 0.013 | 0.082 | no coordinate | 0.18, 0 | 1.48 vs 1.41, p = 0.010 |
| weekdays | 1.32 | 1.36 | 0.094 | 0.376 | no coordinate | 0.06, 0 | 1.22 vs 1.39, p = 0.945 |
| years | 1.63 | 1.94 | 0.775 | 1.000 | no coordinate | 0.21, 0 | 1.39 vs 1.35, p = 0.005 |
| GPT-2 positions | 1.22 | 2.16 | 1.000 | 1.000 | no coordinate | 0.30, 0 | 1.01 vs 1.51, p = 1.000 |

The loop p-value compares the strongest alpha loop with simulated clouds. The q-value adjusts these loop tests across the 44 datasets. Traversal uses a separate landmark Rips calculation. “No coordinate” means the registered construction could not supply an angle. A displayed winding of zero means angles were available and the ordered labels made zero net turns. [Loop tests](results/exp2/invariants.csv) · [Registered coordinates](results/exp3/method_b.json) · [Relaxed coordinates](results/exp3/posthoc_relaxed_range.json) · [Projection checks](reports/exp4_exp5.md)

### Read the loops and voids in the figures

A persistence diagram records when a feature appears (birth radius) and when it fills (death radius). The highlighted point for a loop or triangle for a void identifies that interval. Many paths can represent the same loop. In the audit, 329 of 10729 candidate loop paths still carried older homology after their assigned interval ended. All 9 paths selected for the loop gallery passed the birth-and-death check, as did all 4759 candidate void shells. The explorer identifies paths with failed checks. [Chain certificates](results/science/representatives.csv.gz) · [Illustrated glossary](docs/glossary.md)

![Slices through each highlighted loop and void before birth, during its interval and after death](docs/figures/fig_growing_balls.png)

Read across a row to compare the same slice before the feature appears, twice during its lifetime, and after it fills. Each row uses radii chosen from that feature’s own interval. [Slice construction](src/neurotopo/report/figures.py) · [Loop and void measurements](reports/findings_per_dataset.md)

![Toy weekday cloud at three radii, with its persistence diagram, null distribution and weekday angles](docs/figures/fig_toy.png)

In the synthetic week, a small loop can form within one weekday’s points before a larger loop connects the weekdays. The lower panels show the persistence ratios, the null comparison and the labels’ order around the measured coordinate. [Worked distances and tests](docs/worked_example.md) · [Interactive toy week](https://burnycoder.github.io/topology-of-neural-geometry-in-llm-mechanistic-interpretability/worked_example.html)

<a id="every-interesting-loop-post-hoc-d11"></a>
<a id="every-interesting-void-post-hoc-d10"></a>

#### Loop paths and void shells in the observed clouds and controls

![Paths for the leading loops in example clouds, with the corresponding diagram markers](docs/figures/fig_detected_loops.png)

![Triangle shells for selected voids in toy models, hues and position embeddings](docs/figures/fig_detected_voids.png)

![Six-feature toy model progressing from edges to a closed shell to a filled interior](docs/figures/fig_void_life.png)

The six-feature toy network makes the distinction visible. At radius 0.817 triangles enclose a void. At 1.000 the interior fills. Its death/birth ratio is 1.224, close to √(3/2) for the vertices of a regular octahedron. Across 44 datasets the nominal void test flags 6 at p < 0.05. Only the 3 toy networks with 6, 8 and 20 features pass the separate BH adjustment for voids. The 20-feature example exceeds its full-cloud reference in 0.765 of 80% subsamples. The six-feature example does so in 0.000. These shell measurements describe arrangements of feature directions. In the hues panel, the illustrated pocket was selected for its empty radius and falls below its Gaussian reference threshold. [Void measurements and construction](reports/voids.md) · [Toy-network and control comparisons](results/exp2/invariants.csv)

![Gallery of loop paths selected by the exploratory search](docs/figures/fig_loop_gallery.png)

![Gallery of shells selected by the exploratory void search](docs/figures/fig_void_gallery.png)

The galleries include candidates selected for significance, size or semantic coverage. The reports give the rule, measurements and limitations for each displayed feature, including those from control clouds. [Loop gallery and criteria](reports/loops.md) · [Void gallery and criteria](reports/voids.md)

<a id="instrument-validation-on-synthetic-clouds-exp1"></a>

## Synthetic benchmark

The source fitter predicts a family for each cloud. Here the benchmark asks whether each estimator recovers the family’s *catalog topology* from noisy samples. The fixed test set contains 39000 clouds from 13 families, spanning four sample-size bins and three noise bins. Threshold tuning and the family-to-target mapping use a separate stream of 1560 clouds. Gaussian-mixture targets describe component centres, polytope targets describe vertices, and an arc or cap’s reported closure follows the source convention. [Family definitions](docs/analytic_topology.md) · [Test catalog](results/exp0/synth_test_topology.csv.gz) · [Validation catalog](results/exp0/synth_val_topology.csv.gz) · [Source fitter checkpoint](https://huggingface.co/BurnyCoder/neurogeom-shape-fitter-main-s0)

Each estimator predicts a Betti vector describing components, loops and voids. The registered score averages eligible-cloud accuracy within each family, then weights the families equally. Polytopes are scored on components alone. P applies an empirical Gumbel score to alpha bars, S uses Rips H1, Ba uses validation-tuned thresholds, Bb uses the fitted family and its validation target, and Bc predicts the majority vector. MC is a fitted Gaussian comparator on a smaller subset. The threshold method and the family baseline both outperform P on the catalog target. [Scoring code](src/neurotopo/experiments/exp1_synthetic.py) · [Ground-truth conventions](docs/analytic_topology.md) · [Empirical score](https://doi.org/10.1038/s41598-023-37842-2)

On the registered catalog target, equal-family accuracy is **0.618** for P, **0.714** for the validation-tuned threshold and **0.812** for the fitted-family baseline. The definition of closure changes the comparison for two families. [Benchmark scores](results/science/benchmark.csv)

| Family | Catalog P | Catalog Bb | Angular-domain P | Angular-domain Bb |
|---|---:|---:|---:|---:|
| Arc | 0.651 | 0.576 | 0.859 | 0.978 |
| Sphere or cap | 0.687 | 0.609 | 0.610 | 0.965 |

The raw-domain sensitivity keeps predictions and catalog eligibility fixed. It changes the target for a near-complete arc or cap when its generating angular interval still has a gap. The source's 0.98 cutoff is a reporting convention. Whole-chunk resampling supplies paired uncertainty. The flagged-cloud estimate 0.0845 remains below the registered 0.10 ablation threshold. [All scores and intervals](results/science/benchmark.csv) · [Individual angular fractions](results/science/angular_domains.csv) · [False positives](results/science/false_positives.csv)

![Catalog and raw angular-domain scoring for the same arc and sphere-family predictions](docs/figures/fig_scientific_audit.png)

### Estimator and control scores by family, size and noise

<!-- BEGIN:exp1 -->
| estimator | macro exact accuracy | 95% CI | n clouds |
|---|---|---|---|
| P_alpha_universal | 0.618 | [0.610, 0.626] | 30114 |
| S_rips_universal | 0.660 | [0.651, 0.670] | 30114 |
| Ba_fixed_pi | 0.714 | [0.703, 0.725] | 30114 |
| Bb_family_implied | 0.812 | [0.807, 0.816] | 30114 |
| Bc_majority | 0.555 | [0.553, 0.557] | 30114 |
| MC_gaussian3d (subset) | 0.594 | [0.561, 0.629] | 2427 |
| P_alpha_universal (subset) | 0.615 | [0.588, 0.644] | 2427 |
| S_rips_universal (subset) | 0.674 | [0.640, 0.703] | 2427 |

Paired differences (primary minus comparator):

| comparison | difference | 95% CI |
|---|---|---|
| P - S_rips_universal | -0.042 | [-0.051, -0.033] |
| P - Ba_fixed_pi | -0.096 | [-0.108, -0.084] |
| P - Bb_family_implied | -0.194 | [-0.203, -0.185] |
| P - Bc_majority | 0.063 | [0.055, 0.071] |

False-positive rate (b1 >= 1 or b2 >= 1) on resolvable contractible clouds, by N-bin:

| estimator | N-bin 0 | N-bin 1 | N-bin 2 | N-bin 3 |
|---|---|---|---|---|
| P_alpha_universal | 0.018 | 0.045 | 0.075 | 0.065 |
| S_rips_universal | 0.002 | 0.055 | 0.107 | 0.108 |
| Ba_fixed_pi | 0.000 | 0.002 | 0.029 | 0.076 |
| Bb_family_implied | 0.108 | 0.024 | 0.005 | 0.003 |
| Bc_majority | 0.000 | 0.000 | 0.000 | 0.000 |

Empirical-score calibration on blobs. FWER is the fraction with any flagged alpha H1 bar. The pooled Kolmogorov–Smirnov distance describes the bar scores within each size bin.

| N-bin | FWER | pooled KS D | bars | clouds |
|---|---|---|---|---|
| 0 | 0.009 | 0.117 | 3011 | 750 |
| 1 | 0.004 | 0.066 | 34043 | 750 |
| 2 | 0.000 | 0.048 | 185130 | 750 |
| 3 | 0.000 | 0.035 | 1003790 | 750 |

Blob false positives by sample size and noise, with generator-chunk intervals.

| N-bin | noise bin | flagged | clouds | rate | 95% CI |
|---|---|---|---|---|---|
| 0 | 0 | 1 | 250 | 0.004 | [0.000, 0.012] |
| 0 | 1 | 2 | 250 | 0.008 | [0.000, 0.020] |
| 0 | 2 | 4 | 250 | 0.016 | [0.000, 0.036] |
| 1 | 0 | 1 | 250 | 0.004 | [0.000, 0.012] |
| 1 | 1 | 1 | 250 | 0.004 | [0.000, 0.012] |
| 1 | 2 | 1 | 250 | 0.004 | [0.000, 0.012] |
| 2 | 0 | 0 | 250 | 0.000 | [0.000, 0.000] |
| 2 | 1 | 0 | 250 | 0.000 | [0.000, 0.000] |
| 2 | 2 | 0 | 250 | 0.000 | [0.000, 0.000] |
| 3 | 0 | 0 | 250 | 0.000 | [0.000, 0.000] |
| 3 | 1 | 0 | 250 | 0.000 | [0.000, 0.000] |
| 3 | 2 | 0 | 250 | 0.000 | [0.000, 0.000] |

Per-family exact accuracy (resolvable clouds):

| family | P_alpha_universal | S_rips_universal | Ba_fixed_pi | Bb_family_implied | Bc_majority |
|---|---|---|---|---|---|
| arc | 0.651 | 0.753 | 0.788 | 0.576 | 0.582 |
| blob | 0.990 | 0.986 | 0.998 | 0.945 | 1.000 |
| clusters | 0.340 | 0.339 | 0.341 | 0.328 | 0.000 |
| cone | 0.007 | 0.334 | 0.534 | 0.943 | 0.000 |
| disc | 0.974 | 0.963 | 0.985 | 0.954 | 1.000 |
| ellipse | 0.257 | 0.546 | 0.509 | 0.990 | 0.000 |
| helix | 0.783 | 0.654 | 0.861 | 0.987 | 1.000 |
| line | 0.953 | 0.952 | 0.963 | 0.991 | 1.000 |
| paraboloid | 0.968 | 0.956 | 0.984 | 0.911 | 1.000 |
| polytope | 0.500 | 0.500 | 0.500 | 0.351 | 0.000 |
| ringing | 0.928 | 0.927 | 0.947 | 0.970 | 1.000 |
| sphere | 0.687 | 0.675 | 0.761 | 0.609 | 0.638 |
| torus | 0.000 | 0.000 | 0.111 | 1.000 | 0.000 |

Resolvable fraction of test clouds: 0.772.
<!-- END:exp1 -->

Two controls help interpret those scores. At radius 0.30 on unit shapes, the offset calculation gives the expected loop for a circle, the expected void for a sphere and neither feature for the gapped arc or cap. The tuned threshold Ba retains the closed-shape features. The empirical-score estimators P and S miss both on these particular samples. On the matched Gaussian-comparator subset of the noisy benchmark, the paired catalog accuracy difference P − MC is 0.021 (95% interval -0.021 to 0.060). [Analytic control predictions](results/science/analytic_controls.csv) · [Paired subset scores](results/science/mc_subset.csv)

### Accuracy by margin and false positives by outlier flag

![Catalog accuracy across bins of the feature-margin to noise ratio](docs/figures/fig_exp1_by_rho.png)

The dashed margin cutoff determines which clouds enter the registered accuracy table. The chart also shows the excluded bins. On the same 18454 clouds with ρ<sub>A</sub> ≥ 4, equal weighting of families gives P 0.751, Ba 0.923 and Bb 0.820. Equal weighting of clouds gives P 0.868 and Bb 0.859, reversing their order. The subset contains 0 tori, and 49% of its clouds are blobs, disks or paraboloids. The registered H5 score weights families equally. This higher cutoff is exploratory. [Per-cloud predictions and eligibility](results/exp1/per_cloud.csv.gz) · [Margin analysis](results/exp1/summary.json) · [Paired family comparisons](results/science/benchmark.csv)

![False-positive rates for each estimator on eligible contractible catalog targets by outlier flag](docs/figures/fig_exp1_outliers.png)

For estimator P, 350/4144 proxy-flagged clouds and 672/15086 unflagged clouds contain an estimated loop or void. The eligible cohort includes open arcs and caps. A cloud is flagged if its greatest point-to-shape-sample distance exceeds 6 times its median distance. P’s rate among flagged clouds ranges from 0.067 to 0.093 when the multiplier varies across 4 and 8 and the original cutoff. Which individual points the generator replaced was unavailable, so the rate difference describes an association. [Flag definition](src/neurotopo/experiments/exp1_synthetic.py) · [Counts and generator-chunk intervals](results/science/false_positives.csv)

<a id="methodology"></a>

## How the methods work

- **Models.** Llama-3.1-8B hidden states, Pythia-410m hidden states for counting, GPT-2 small positional-embedding rows, the embedding rows of a one-layer transformer grokked on addition modulo 113, toy models of superposition, and random-initialization copies as controls. [Sources of the observations](#sources-of-the-observations-and-fits)
- **Data.** 44 point clouds with labels and pinned shape fits, including random walks and Gaussian processes as controls, plus 39000 synthetic test clouds and 1560 validation clouds from 13 families. [Dataset inventory](results/science/dataset_assessment.csv) · [Inputs on Hugging Face](https://huggingface.co/datasets/BurnyCoder/topology-of-neural-geometry)
- **Training.** None in this study. The source project extracted the activations, trained the grokked network and the toy models, and fitted the shapes. Here only the estimator thresholds and the family-to-target map are tuned, on the validation clouds. [Source project](https://github.com/BurnyCoder/shape-fitting-in-neural-geometry-in-llm-mechanistic-interpretability)
- **Evaluation.** Registered decisions for H1–H6: loop p-values and Benjamini–Hochberg q, alignment R with label-permutation p and Holm correction, winding, and equal-family exact Betti accuracy with generator-chunk bootstrap intervals. [Registration](reports/preregistration.md) · [Deviations](reports/deviations.md)

1. **Start from the same observations.** Fetch the SHA-256-verified raw inputs and pinned shape fits. Centre the activations or weights, project onto the leading PCs, orient the axes as in the source export and normalize to unit RMS radius. The extra PCs for the robustness test come from the original observations. [Source export and reproduction](docs/reproduce_inputs.md) · [Dataset inventory](results/science/dataset_assessment.csv)
2. **Method A reads the fitted shape.** Its catalog Betti vector counts connected components, independent loops and enclosed voids. A complete ellipse has vector (1, 1, 0). An open helix has (1, 0, 0), however many turns it makes. The ratio ρ<sub>A</sub> = *m*/(2ν) compares a family-specific geometric margin with a noise and sample-spacing estimate. The eligibility cutoff is a heuristic. A reconstruction theorem also needs assumptions on the space and its sampling. [Family rules and topology references](docs/analytic_topology.md) · [Measured margins](results/exp0/real_topology.csv) · [Sampling theorem](https://doi.org/10.1007/s00454-008-9053-2)
3. **Method B measures the points across radii.** In three dimensions it builds an alpha complex over the field with two elements. It takes the square root of GUDHI’s stored squared radii before computing death/birth. A component, loop and void count can also be read at a shared characteristic radius. For the loop test, each of 999 simulated clouds contributes its largest ratio. The prompt-cluster reference redraws centres and holds within-concept offsets fixed. The other reference uses a fitted Gaussian covariance. Each draw goes through PCA. Estimating the null parameters makes these reference p-values approximate. [GUDHI filtration units](https://gudhi.inria.fr/python/latest/delaunay_complex_ref.html) · [Methods](docs/methodology.md) · [Nested calibration by design](results/science/calibration.csv)
4. **Test semantic traversal.** Method A provides an angle when the fit has a suitable circular parameter. Method B uses DREiMac to construct a circle-valued coordinate from a landmark Rips cohomology class over the field with 47 elements. This construction selects by interval length, whereas the alpha loop test selects by death/birth. For each coordinate, average the angles within each label, compare them with the expected phases in either orientation, and sum wrapped angular steps around the semantic order to get winding. Permuting concept labels keeps the prompts for one label together. For residues, each shuffle repeats the search over Fourier frequencies. The registered Method B test also requires alignment and unit winding in ten PCs. [DREiMac theory](https://dreimac.scikit-tda.org/en/latest/theory.html) · [Alignment and frequency search](src/neurotopo/stats/circular.py) · [Registered criteria](reports/preregistration.md) · [Condition-by-condition results](results/science/decisions.csv)

<a id="method-a-exact-topology-of-the-44-fitted-shapes-exp0"></a>
<a id="topological-similarity-between-clouds-exp4-exploratory"></a>

### Fitted shapes, power simulations and diagram similarity

![Geometric margins for the catalog fits in the observed datasets](docs/figures/fig_exp0_margin.png)

![Axial winding alignment against the closure gap for helix fits in cyclic concepts and process controls](docs/figures/fig_exp0_helix.png)

All three primary fits are open helices. A label can move around the axis of a helix and return to the same *azimuth* even while the curve advances in height. Comparing the gaps with the scale of the observations explains why fitting a helix leaves the topology of the sampled representation uncertain. [Fit parameters and margins](reports/exp0_analytic.md) · [Coordinates on fitted shapes](results/exp0/real_alignment.json)

![Simulated detection and traversal rates for rings at different projected variance shares](docs/figures/fig_power.png)

The solid curves measure detection of a loop in simulated concept clusters. The dashed curves add the registered traversal requirements for simulated rings. At the simulated weekday ring setting closest in top-three variance share, the loop test passed in 6 of 40 replicates (exact 95% interval 0.06 to 0.30 for the pass probability). Those clusters were tighter than the observed weekday clusters. Power depends on the assumed shape, spread and prompt design. [Power simulation results](results/power/power_v2_summary.csv) · [Comparison with observed clusters](reports/exp7_audit.md)

![Map and dendrogram using bottleneck distances between thresholded persistence diagrams](docs/figures/fig_exp4.png)

The exploratory map compares datasets and ideal templates using bottleneck distances in absolute radius units. Clouds with empty retained diagrams coincide. The cyclic group’s exact cohesion test gives p = 0.581. A short interval in absolute units can still have a large death/birth ratio, which helps explain why this comparison added little discrimination. [Similarity method, controls and projection sensitivity](reports/exp4_exp5.md)

<a id="run-matrix"></a>

## Run matrix

No run trains a model. Each row reads stored activations, weights, fits or synthetic clouds. Status “done” means the run’s outputs are in `results/` and are rebuilt by `run.py science`. [Experiment plan](reports/plan.md) · [Experiment notes](reports/experiments/experiments.md)

| Run | Inputs | Instrument | Baselines and controls | Evaluation | Status |
|---|---|---|---|---|---|
| Exp0, fitted-shape topology | 44 fits; synthetic catalog targets | Method A, θ<sub>A</sub> | dense noise-free shape samples; smooth-process controls | catalog Betti vector, ρ<sub>A</sub>, alignment and winding | done |
| Power simulations | simulated rings, arcs and random clusters at the observed spread | B loop test and traversal | random cluster positions | pass rates with exact intervals | done |
| Exp1, synthetic benchmark | 39000 test and 1560 validation clouds | P | S (ablation), Ba, Bb, Bc, MC on a subset | equal-family exact Betti accuracy, false positives by size, noise and outlier flag | done |
| Exp2, observed persistence | 44 clouds | Method B with design-matched references | Gaussian and prompt-cluster references; random walks and Gaussian processes | loop and void p, BH q, subsample stability | done |
| Exp3, registered traversal (H1–H4) | cyclic, ordinal and control clouds | θ<sub>A</sub>, θ<sub>B</sub> in 3D and ten PCs | ordinal concepts, random-initialization networks, random processes | alignment R, permutation p, Holm, winding | done |
| Exp3 post hoc | same | relaxed DREiMac coordinate range | same | alignment and winding | done, post hoc |
| Exp4, diagram similarity | 44 clouds and ideal templates | bottleneck distances | ideal templates | cyclic-group cohesion test | done, exploratory |
| Exp5, robustness | key clouds | Rips instead of alpha, top-k PCs, offsets removed, alternate seeds, noise estimates | — | change in loop statistics and margins | done |
| Audits and scientific replay | all outputs | localisation, RGB stimuli, null specificity, smooth-curve ten-PC test, null replay, calibration, path certificates | analytic shapes with known answers | agreement with the published numbers | done |
| Exp0b, refit synthetic clouds | synthetic test set | released shape-fitter checkpoint | — | fitted-shape topology accuracy | optional, not run |
| H6 offline stage | stored activations along candidate paths | held-out decoder | random loops and other paths | ordered decoder output | pending |
| H6 intervention stage | Llama-3.1-8B forward passes | activation steering along candidate paths | random loops and other paths | ordered model output | pending |

<a id="installation-setup-and-usage"></a>

## Reproduce the results

Use Git with submodules, [uv](https://docs.astral.sh/uv/) and Python 3.11. The PDF phase uses pdfLaTeX with BibTeX, or Tectonic. For the final automated text check, install Poppler’s pdftotext or the Python package pypdf. Calculations run on CPU. The synthetic replay saves completed batches in `data/replay/exp1/` and resumes after interruption when the input manifest, parameters, code and lockfile match. Set `LOKY_MAX_CPU_COUNT` to a smaller worker count on memory-limited machines. The normal route reads the exported activations without loading a language model.

```bash
git clone --recursive https://github.com/BurnyCoder/topology-of-neural-geometry-in-llm-mechanistic-interpretability.git
cd topology-of-neural-geometry-in-llm-mechanistic-interpretability
uv sync --frozen
uv run --frozen pytest -q
uv run --frozen python run.py science
```

Analysis settings, seeds and group memberships live in [configs/base.yaml](configs/base.yaml). The defaults need no `.env` file. To change the Hugging Face dataset or the maintainer-only source paths, copy [.env.example](.env.example) to `.env` and edit it; reproduction needs no credentials.

### What happens when you run it

`science` runs the experimental, exploratory and publication phases in the order below, then verifies the rebuilt outputs. `all` runs the same sequence through the PDF. You can also pass individual phase names to `run.py`. For example, `uv run --frozen python run.py report site pdf` rebuilds the figures, tables, paper and explorer from existing results. [Entry point](run.py) · [Settings](configs/base.yaml) · [Optional environment overrides](.env.example)

| Phase names, in execution order | What they give you |
|---|---|
| `fetch`, `exp0`, `coords` | Verify the manifest, compute catalog targets and margins, inspect coordinates on the fits. |
| `power`, `power2`, `exp1`, `exp1outliers` | Tune on validation, simulate detection power, score held-out synthetic clouds, and count false positives by outlier flag. |
| `exp2`, `exp3`, `exp3posthoc` | Measure model-data persistence and its matched reference, test registered traversals, then compute the relaxed coordinates. |
| `exp4`, `exp5`, `audit`, `audit3`, `audit4` | Compare datasets, probe projection and subsample sensitivity, localize loops, and check RGB and smooth-curve controls. |
| `toy`, `voids`, `loops` | Build the worked example and select candidates for the galleries. |
| `science-nulls`, `science-calibration`, `science-controls`, `science-cycles` | Replay null draws, test their calibration, recover known offsets and verify representative paths and shells. |
| `science-benchmark`, `science-cohorts`, `science-decisions`, `science-summary` | Recompute paired target sensitivities, false-positive cohorts and registered decisions, then collect audit evidence. |
| `report`, `site`, `pdf`, `science-verify` | Render the outputs and check the published numbers against the results. The final verification phase runs in `science`. |

<a id="features"></a>

### Features

- **One entry point.** `run.py` runs named phases in order; `science` replays the study and verifies the published numbers, and the synthetic replay resumes after interruption.
- **Two instruments on the same points.** Exact catalog topology of the fitted shape, and alpha persistent homology with design-matched Monte Carlo references.
- **Semantic traversal test.** Circular coordinates, alignment with label-permutation p-values, winding numbers, Holm and Benjamini–Hochberg adjustment, and a ten-PC robustness condition.
- **Benchmark with known answers.** Synthetic clouds with catalog targets, a Rips ablation, tuned-threshold and fitted-family baselines, a majority control, outlier cohorts and two closure conventions.
- **Controls on real data.** Ordinal concepts, random-initialization networks, random walks and Gaussian processes, and an RGB stimulus baseline for hues.
- **Generated publication.** Every number, table and figure in this README, the reports and the paper is written by scripts from `results/`. Checks catch unexpanded fields, lost figures or anchors, and published numbers that disagree with the results.
- **Visual and interactive outputs.** Static figures, animated GIFs, a one-image overview, a NeurIPS-format poster and a browser explorer with a radius slider.
- **Provenance.** SHA-256-verified inputs on Hugging Face, a pinned source submodule, timestamped logs and a claim ledger.

<a id="technologies"></a>

### Technologies

- Python 3.11 with [uv](https://docs.astral.sh/uv/) and a [pinned lockfile](uv.lock).
- [NumPy](https://numpy.org/), [SciPy](https://scipy.org/), [scikit-learn](https://scikit-learn.org/) and [pandas](https://pandas.pydata.org/) for numerical work.
- [GUDHI](https://gudhi.inria.fr/) for alpha complexes and bottleneck distances, [ripser.py](https://ripser.scikit-tda.org/) for Rips persistence and [DREiMac](https://dreimac.scikit-tda.org/) for circular coordinates.
- [matplotlib](https://matplotlib.org/) for figures and GIFs, [Plotly.js](https://plotly.com/javascript/) for the [explorer](docs/index.html) on GitHub Pages, and LaTeX for the [paper](paper/main.tex).
- [Hugging Face Hub](https://huggingface.co/docs/huggingface_hub/) for inputs and results, and [pytest](https://docs.pytest.org/) for tests.

<a id="repository-layout"></a>

### Repository layout and tools

- **Inputs and predictions.** The pinned [shape-fitting source](external/shape-fitting) supplies projections, labels and fits. The [Hugging Face dataset](https://huggingface.co/datasets/BurnyCoder/topology-of-neural-geometry) supplies the raw arrays for reprojecting and scoring. To regenerate the source exports, follow the [input reproduction guide](docs/reproduce_inputs.md).
- **Analysis.** [Analytic topology](src/neurotopo/analytic), [persistent homology](src/neurotopo/tda), [semantic statistics](src/neurotopo/stats), [experiment phases](src/neurotopo/experiments) and [scientific audit](src/neurotopo/science) implement the calculations. [Pinned dependencies](uv.lock)
- **Results and publication.** [Machine-readable outputs](results/), [timestamped run logs](logs/) and [experiment notes](reports/experiments/experiments.md) document what ran. The [report builder](src/neurotopo/report) populates this [README template](README.template.md), the [report templates](reports/templates) and figures from those outputs.
- **Steering.** The [intervention code](src/neurotopo/steering) and the [H6 run design](reports/exp6_steering.md) describe the separate decoder and model experiments. The observational reproduction command runs neither stage.

## Evidence and remaining questions

**Closest comparisons.** Gardinazzi et al. followed month-token topology across network layers using zigzag persistence. David and Fomin compared centroid clouds after imposing different structures on the same tokens. A public calendar-feature reimplementation compares ordered loops with a covariance-matched Gaussian reference. Gupta et al. report step-like behavioural responses to early-layer weekday steering. These studies motivate distinct tests of label order, continuity and model behaviour. [Gardinazzi et al.](https://arxiv.org/html/2410.11042) · [David and Fomin, Appendix I](https://arxiv.org/html/2607.24425v1) · [Calendar-feature reimplementation](https://github.com/shouvik-majumder/circular-features) · [Gupta et al.](https://arxiv.org/html/2610.37796v1)

The [experiment-by-experiment index](reports/summary.md#experiments-overview) links the fit analysis, power simulations, benchmark, control tests, galleries and proposed intervention. The earlier [math review](reports/reviews/math-fact-check.md), [second math review](reports/reviews/math-fact-check-2.md) and [projection audit](reports/reviews/independent-audit.md) retain their dated scope.

An earlier clean clone on 2026-11-15 reproduced 80/80 result files using the tolerances in its comparison record. The expanded November replay covers the later phases and the audited outputs. [Earlier replication](results/replication.json) · [Expanded numerical replication](results/science/reproduction.json)

The [archived guide before the November audit](https://github.com/BurnyCoder/topology-of-neural-geometry-in-llm-mechanistic-interpretability/blob/880e7a353c2172f019ef449cc0ff3666a39955b3/README.md) preserves the earlier presentation. The [scientific audit](reports/reviews/2026-11-26-scientific-audit.md) records the changes to the findings. The [December content review](reports/reviews/2026-12-01-content-preservation.md) identifies figures, methods, controls and navigation restored from that version.

- [Independent audit](reports/reviews/2026-11-26-scientific-audit.md), [machine-readable claim ledger](results/science/claims.csv), [chronology and deviations](reports/deviations.md), [summary](reports/summary.md) and [run plan](reports/plan.md).
- [Literature review](reports/literature-review.md), [state of the art](reports/state-of-the-art-review.md), [methodology](docs/methodology.md) and [glossary](docs/glossary.md).
- [Synthetic controls](results/science/analytic_controls.csv), [benchmark](reports/exp1_synthetic.md), [projection sensitivity](reports/exp4_exp5.md) and [per-dataset findings](reports/findings_per_dataset.md).

### To do

- **Test the steering prediction (H6).** The offline stage looks at a held-out decoder along candidate paths. The intervention stage changes a model activation and reads its output, with random loops and other paths as controls. Both stages are pending. [Registered steering design](reports/exp6_steering.md) · [Per-dataset requirements](results/science/h6_datasets.csv)
- **Separate stimulus design from learned geometry.** Colour-name prompts and random-initialization controls could help distinguish the observed hue ordering from the cyclic RGB sampling design. More prompt templates per weekday could test the sensitivity of the weekday result to sampling. [Stimulus and power checks](reports/exp7_audit.md) · [Run plan](reports/plan.md)
- **Revisit the shape and distance baselines.** The optional Exp0b would refit the synthetic clouds with the released checkpoint and score its fitted parameters. Separate proposed checks concern thin torus features and whether comparing diagrams in relative units changes the exploratory similarity result. [Exp0b plan](reports/preregistration.md) · [Family-specific recovery](reports/exp1_synthetic.md) · [Similarity analysis](reports/exp4_exp5.md)
- **Distinguish a closed ring from a nearly closed arc.** The current reference is Gaussian. Comparing fitted smooth open curves with closed alternatives at matched sampling and noise would address the topology question more directly. [Null-specificity experiment](reports/exp8_audit3.md) · [Projection and similarity limitations](reports/exp4_exp5.md)

## License

MIT for this repository. Bundled and runtime components retain their own licenses. [LICENSE](LICENSE) · [NOTICE](NOTICE)
