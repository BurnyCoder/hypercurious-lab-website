# Atlas of Circuits & Manifolds

Interactive colourful atlas of various popular circuits and manifolds from various mechanistic interpretability papers that I find interesting! 

**An interactive, cited field guide to the mechanisms found inside neural networks.** It covers attention-head
circuits, curved representation manifolds, interpretable neurons, sparse-autoencoder (SAE) features, steering vectors,
attribution graphs and lenses. Wherever we can run the model (open, and small enough for an 8 GB GPU), the data is
**recomputed with our own code**, and each recomputation is scored against criteria meant to be written down before it
ran (audits found exceptions; those rows are flagged post-hoc and not counted).

🌐 **Website:** https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/ · **Author:** Libor "Burny" Burian ·
**Code:** MIT

- **In plain words.** Researchers keep finding small, readable "mechanisms" inside AI models. Two attention heads copy
  repeated text. Numbers sit on a spiral and get added like clock hands. Emotions form a map with "pleasant" on one
  axis and "excited" on the other. A single direction makes a chatbot refuse. This site collects the most interesting
  of these findings. It explains each one in plain language and in technical detail, shows where it lives inside the
  model, and lets you play with an interactive visualization. We also redo the experiments ourselves on public models
  and say honestly when a finding did not hold up.
- **For experts.** Each 🟢 entry except the in-browser toy-superposition demo re-tests a paper's central claims on open models (GPT-2, Pythia, Qwen3/Qwen2.5,
  TransformerLens toy models, Othello-GPT, InceptionV1, FLUX VAE, models trained here). The tests use matched controls
  (random heads/directions, shuffled labels, random-init models). About a third of all rows report a 95% CI (Wilson for
  rates, bootstrap for means and R²); many other rate, mean and R² rows still report point values only.
  Each claim gets a pass / partial / fail verdict against a criterion in
  [`reports/planned-runs.md`](reports/planned-runs.md). An adversarial methods review
  ([`reports/reviews/methods-review.md`](reports/reviews/methods-review.md)) found that some analyses were changed
  after results had been seen; those rows are marked **post-hoc**, shown with the reason, and excluded from the tally.
  Confirmatory tests, written down before they ran (and pushed before, except the J-lens one, pushed after its run),
  re-test the weakest rows with stronger controls,
  fresh data or more seeds. An independent audit
  ([`reports/reviews/independent-audit-2026-11-28.md`](reports/reviews/independent-audit-2026-11-28.md)) re-checked
  every entry against its source paper. It fixed two code bugs (manifold-steering distance, J-lens layer indexing),
  re-ran the affected entries, and added post-hoc **audit rows** that redo a test the paper's way. Verdict cells show
  the confirmatory re-test of the same claim and ⚠ notes where a verdict does not mean what it seems to. A second
  independent audit
  ([`reports/reviews/independent-audit-2-2026-11-29.md`](reports/reviews/independent-audit-2-2026-11-29.md)) redid
  every check without using the earlier reviews as evidence (see "Second independent audit" below), and a third
  ([`reports/reviews/independent-audit-3-2026-12-05.md`](reports/reviews/independent-audit-3-2026-12-05.md)) did so
  again, without a GPU, with a source check of every claim.
  Findings we could not recompute are 🟠 interactive redraws/simulations built from the published numbers, shown next to
  open-model replications by others. These are closed Claude models, plus open models too large for an 8 GB GPU (Evo 2,
  whose 7B version matches the analysed layer count; the 7–8B persona-vector models). Everything is cited and deep-linked. Each entry has at most one
  verbatim quote of 15 words or fewer, and everything else is paraphrased.

**Motivation.** Interpretability results are scattered across blog posts, Distill articles, Transformer Circuits
papers, arXiv and LessWrong. Many have never been re-run outside the original lab, and many concern closed models.
Prior collections (e.g. [Neuronpedia](https://www.neuronpedia.org/),
[Transformer Circuits](https://transformer-circuits.pub/), the [ARENA](https://learn.arena.education/)
curriculum; see [`reports/state-of-the-art-review.md`](reports/state-of-the-art-review.md)) are either tool-centric or
single-lab. The atlas puts circuits *and* geometry in one place. It labels fidelity explicitly
(recomputed / replicated / redrawn) and reports replication verdicts, failures included.

**What is new here.**
1. One browsable map that places circuits, manifolds, neurons, features, steering vectors and lenses at their location
   inside clickable model diagrams (GPT-2, Qwen3, Othello-GPT, InceptionV1, Claude). Aggregate "General neural network"
   (every finding from every model on one input → output network), "General LLM" and "General transformer" views show
   where in relative depth each kind of mechanism tends to live.
2. Pre-registered-style replication checks of many classic results on open models, with controls, in one codebase
   where `python -m atlas.run --entries all` regenerates every recomputed result file (then `python -m atlas.report`
   rebuilds the tables; redraw pages use numbers typed from their papers), with post-hoc analyses flagged rather than
   counted, and with confirmatory re-tests (stronger controls, fresh data, more seeds) pre-registered after an
   adversarial review. Several of those re-tests turned earlier passes into negative or inconclusive results.
3. Small-model tests we did not find in the literature, each narrower than its topic. Examples: a Pythia size sweep
   of Fourier/helix probes for addition (cross-size sinusoidal number probes exist for other families, e.g.
   [Kadlčík et al. 2025](https://arxiv.org/abs/2506.08966)); probe and PCA geometry of line-break counting in
   Qwen3-1.7B itself (T-Tech probe smaller models); and the Sofroniew et al. emotion pipeline run on Qwen3-1.7B
   (emotion vectors and steering in small open models already exist: [Jeong 2026](https://arxiv.org/abs/2604.04064),
   9 models of 124M–3B; [Venkatesh 2026](https://arxiv.org/abs/2605.05653), valence patching and steering). We also
   ran a pre-registered re-test of Goodfire-style neuron sparsification on Qwen3-1.7B, where a community replication
   ([ericzhou12](https://github.com/ericzhou12/neuron-quadrant-interventions), KL ≈ 0.80) already exists with a
   different rule (keep neurons by distance from the mean activation and fill the rest with the mean).

| Model Explorer: every finding on one general neural network | IOI: toggle head classes, real recomputed logit differences |
|---|---|
| ![General neural network view: layers colored by the mix of finding types at each depth, with 33 finding thumbnails pinned to their depths](docs/img/explorer-nn.jpg) | ![IOI circuit page with clickable head classes and knockout results](docs/img/ioi.jpg) |
| **Grokking: progress measures and the three training phases (11 seeds)** | **Linebreaks redraw: live simulation of the rippled counting manifold** |
| ![Restricted loss falling before test loss and excluded loss rising during circuit formation, with phase bands](docs/img/grokking-progress.jpg) | ![Particle simulation of the rippled manifold and its ringing similarity matrix](docs/img/linebreaks-sim.jpg) |

## Results so far

Headline claim of each recomputed entry (regenerated by `uv run python -m atlas.report` from `results/`; see the
per-entry reports for every claim):

<!-- table:headlines -->
| Entry | Headline claim | Published | Ours | Verdict |
|---|---|---|---|---|
| actadd | Adding a 'weddings' vector steers the topic | > 90% of completions with wedding words vs ~2% unsteered at the best layer, for a 'weddings' − ' ' vector (Turner et al. §4.1, Fig. 3) | wedding words in 0% [0, 14] of completions unsteered → 75% [55, 88] at c = 4 (random vector 0% [0, 14]); best 92% (n = 24 per cell from 3 prompts; Wilson 95% CIs assume independent completions) | ✅ pass |
| attribution-graphs | Two-hop factual recall goes through an intermediate concept | Dallas → Texas → Austin path plus a direct shortcut (Claude 3.5 Haiku) | positive embedding → intermediate → answer path in 3/3 public Gemma-2-2B graphs (Dallas, Oakland, Shanghai) | ✅ pass (post-hoc: criteria written after three runs had moved this result from 0/3 to 3/3) · confirmatory re-test: ❌ fail |
| belief-fractal | Belief states are linearly decodable from the final residual stream | Mess3: linear regression recovers the belief fractal (Fig. 5C; MSE ≈ 4e-4 before the final LayerNorm, Fig. S1) | held-out R² 0.975 (MSE 3.99e-03) after 30000 steps vs 0.932 at initialization | ❌ fail · ⚠ criterion unattainable: with the untrained control at R² 0.932, a pass needed R² ≥ 1.23 and a partial ≥ 1.13, above the maximum of 1 (second audit). The current token alone determines most of the belief, so the untrained network already decodes it well; the fail shows the test was insensitive, not that beliefs are absent |
| block-sparse-featurizers | Blocks capture multi-dimensional concepts that single-direction SAEs fragment | per-block R²: BSF 0.93–0.97 vs TopK SAE ≈ 0.53 (toy, Fel et al. 2026) | median per-concept R²: BSF 1.00 vs TopK SAE 0.64 (32 sphere concepts in 3-D subspaces of d = 128) | ✅ pass · confirmatory re-test: ✅ pass · ⚠ undermined by the audit row: with the paper's absolute-TopK baseline (signed codes) the SAE matches the BSF on this toy, so the pass depended on our weaker ReLU-TopK baseline |
| calculator-probes | Addition results are encoded on base-10 circles (T = 2, 5, 10, …) | Fourier probes reliably recover T ∈ {2, 5, 10, 20, 50, 100} in Llama-3.1-8B (Feucht et al.; App. G.1: significant R² for T ≤ 20, a strong but more diffuse signal at 50 and 100) | pythia-2.8b layer 21: top-8 periods 150, 149, 148, 147, 146, 145, 144, 143 (0 of the base-10 set); R²(T=10) 0.20 vs neighbours -0.01 | ❌ fail · confirmatory re-test: 🟡 partial · ⚠ long periods vary smoothly over the range of a+b (2–198), so a monotone magnitude code fits them and they win a global ranking (amendment 2026-11-27); this fail says little about base-10 peaks; see the confirmatory row |
| calendar-circles | Days and months are arranged in cyclic order (GPT-2 small, layer 7) | circles for days, months, years in GPT-2 L7 (Fig. 1) | days order 1.00 (p = 0.0028); months 1.00 (p = 5e-08); random-word control significant in 2.5% of 40 sets (93-word pool); class-mean variance in 2 PCs: days 0.68, months 0.42 vs random-set 95th pct 0.47 (7 words), 0.33 (12 words) | ✅ pass · ⚠ the cyclic-order score is 1.0 for any monotone angular order, open arcs included (PCA of an ordered, non-cyclic code gives such an arc), so this pass shows ordered angles, not a closed circle; see the circularity audit row |
| colour-bicone | Solid colors occupy a 3-D subspace of the FLUX VAE latent | first three PCs "account for 100% of the variance" (Pach et al. 2026, §3.2) | top-3 PCs explain 96.14% over 400 colors (random-noise images: 60.1%) | ✅ pass |
| copy-suppression | L10H7's OV circuit suppresses the token it attends to | 84.70% of tokens: diagonal among 10 most negative; 98.86% in bottom 5% (§3.1, all tokens) | 66.6% in top-10 most negative; 94.0% in bottom 5% (same ranking as the paper, 5000 token ids 300–5,299, effective embedding + mean position); other L10–11 heads: median 0.0% | ✅ pass · ⚠ the '> 5× the median other head' half is vacuous: the other heads' median is 0%, so it only requires > 0.5% |
| curve-detectors | Curve neurons are tuned to one orientation | each curve detector has a Gaussian-like bump around one preferred orientation (Joint Tuning Curves) | median orientation selectivity 0.95 vs 0.10 for 20 random mixed3b neurons (difference 95% CI [0.75, 0.90]); 0.11 over the 18 responsive controls; controls scored with the better of the 360° and 180° (axial) harmonics, reported: 0.15 | ✅ pass |
| emotions | The main axis of emotion space is valence | PC1 26% of variance; r = 0.81 with human valence (Claude Sonnet 4.5) | PC1 48% of variance; \|r\| = 0.94 [0.92, 0.96] with human valence (shuffled-label 95th pct 0.12); 71 emotions, 1651 stories | ✅ pass |
| greater-than | GPT-2 small predicts years greater than the start year | probability difference 81.7% | PD = 90.2% [89.7, 90.7] over 1164 prompts (CI over prompts; resampling the 97 start years instead: [88.6, 91.6]) | ✅ pass |
| grokking | Generalization comes long after memorization (grokking) | train acc reaches ~100% early (Fig. 2); memorization phase ends ~1.4k epochs (§5.2); test generalizes after ~10k (§3); wd = 1, 30% split | seed 0: train≥99% @ 200, test≥95% @ 7200; seed 1: train≥99% @ 200, test≥95% @ 6100; seed 2: train≥99% @ 200, test≥95% @ 13500 | ✅ pass |
| grokking-runs | Grokking replicates across seeds (companion project's 11 runs) | grokking with wd = 1 on a 30% split (Nanda et al. 2023: one mainline run analysed; grokking shown for 5 seeds, Fig. 2) | 11/11 seeds reach > 99% test accuracy; test-95% step ÷ train-99% step: median 57.2× (min 32.2×) | ✅ pass (post-hoc: descriptive row: no pre-stated criterion; companion results known in advance) |
| induction-heads | A 2-layer attention-only model forms induction heads in layer 1 | Induction heads need ≥2 layers (Elhage et al. 2021); prefix-matching score of Olsson et al. 2022 (their definition also requires copying, not tested here) | max layer-1 induction score 0.65 vs 0.031 at random init | ✅ pass |
| ioi | GPT-2 small prefers the indirect object over the subject | mean logit diff 3.56; IO > S in 99.3% of prompts | 3.54 [3.37, 3.70] on 320 prompts; IO > S in 99.4% (CI over prompts, conditional on the 8 templates; template means 3.14–4.14) | ✅ pass |
| jlens | The J-lens surfaces unspoken intermediate steps better than the logit lens | J-lens more reliable than the logit lens, especially in early layers (the tuned lens is less useful than either); intermediates (21, 42) become readable in middle layers (Claude) | best rank of the intermediate token at the last position: median 7 (J-lens) vs 9 (logit lens); top-10 for 3/3 vs 2/3 | ✅ pass (post-hoc: arithmetic case removed from the metric after its ranks had been seen) · confirmatory re-test: 🟡 partial |
| linebreak-manifold | Character count since the last newline is linearly decodable | Haiku: probe R² 0.985 after layer 1; open models (T-Tech): Qwen3-8B 0.852 at L5, Gemma-2-9B 0.868 | Qwen3-1.7B: best held-out R² 0.747 at layer 6 (shuffled labels -0.005); GPT-2 small 0.759 | ✅ pass · confirmatory re-test: 🟡 partial · ⚠ layer chosen as the best on the test documents (optimistic); see the confirmatory row |
| manifold-steering | Steering along the manifold stays on the behaviour manifold | weekdays, Llama-3.1-8B: E_BC 0.34 (manifold) vs 0.93 (linear) | Qwen3-1.7B layer 24: E_BC 0.029 [0.025, 0.034] (manifold) vs 0.049 [0.044, 0.056] (linear) over 112 paths from 28 source prompts (95% CIs over source prompts) | ✅ pass (post-hoc: layers 22–26 chosen after failing full-mode runs at layers 12–20) · confirmatory re-test: 🟡 partial |
| neuron-basis | Most neuron activations can be zeroed per token with little damage | keep 320/4,096 (92.2% ablated): loss 1.886 → 1.940 (+2.9%), KL 0.140 (Qwen3.6-35B-A3B MoE); open Qwen3-1.7B replication: KL ≈ 0.80 | keep 480/6,144 (92.2% ablated): loss 3.030 → 4.112 (+35.7% [+34.1, +37.2], 95% CI over 48 sequences), KL 1.609; random-480 → 14.532 | 🟡 partial |
| number-helix | Number embeddings are periodic with periods 2, 5, 10 | token embeddings: periods 2, 2.5, 5, 10 (Zhou et al. 2024, §4.1); Kantamneni & Tegmark's Fig. 2 (T = 2, 5, 10) is GPT-J's layer-0 output, not its embeddings (audit row) | pythia-2.8b: strongest embedding periods 100, 50, 33.3, 2 | ❌ fail · ⚠ the pre-stated top-4 counts low-frequency periods (100, 50, 33), which the paper treats with caution (§4.2), and uses raw embeddings over 0-99 instead of the layer-0 output; see the audit re-analysis row |
| othello-gpt | Othello-GPT predicts legal moves | illegal top-1 rate 0.01% (Li et al.) | 0.07% illegal top-1 moves on 500 held-out synthetic games | ✅ pass |
| refusal-direction | Ablating one direction removes refusal | directional ablation sharply lowers refusal on harmful prompts in 13 chat models (Arditi et al. Fig. 1) | refusal on 64 harmful test prompts: 86% [75, 92] → 0% [0, 6] (random direction: 84% [74, 91]; Wilson 95% CIs) | ✅ pass · ⚠ the selected direction would fail the paper's selection filter: ablating it shifts the harmless prompts' next-token distribution by KL ≈ 1.4–1.5 nats (the paper keeps only directions with KL ≤ 0.1; audit row), so refusal is removed with much larger side effects than in the paper |
| sae-features | Adding an SAE feature's direction steers generation toward its concept (a bridge feature; Golden Gate analogue) | clamping the Golden Gate Bridge feature makes Claude 3 Sonnet obsessed with the bridge (Templeton et al. 2024) | GPT-2 small layer 8, feature #17608: completions mentioning the bridge 0% [0, 7] → 77% [63, 87] at α = 40 (random direction 0% [0, 7]); 'Golden Gate' or 'San Francisco' named in 0% [0, 7] (n = 48 per cell from 3 prompts; Wilson 95% CIs assume independent completions, so they are too narrow) | ✅ pass (post-hoc: feature-selection rule changed twice after smoke tests that showed steering outcomes) · ⚠ the on-topic count includes generic 'bridge' mentions; no completion names the Golden Gate or San Francisco |
| sae-manifolds | Subspace capture has a sparsity sweet spot | restricted R² (k_i atoms reconstruct each manifold from superposed codes) peaks near k = 4 (Bhalla et al. 2026, Fig. 4A) | mean restricted R² peaks at k = 6 (0.53; 0.42 at k = 3, 0.48 at k = 25); regime label 'capture' for up to 100% of 48 manifolds | ✅ pass (post-hoc: metric switched to restricted R² after a full run whose log showed its peak) · confirmatory re-test: ✅ pass |
| stories-in-space | The model's running emotional reading is linearly decodable | ridge probes predict per-sentence emotion ratings (RMSE 0.09) from layer-9 activations (Llama-3.1-8B-Instruct) | held-out-story R² 0.54 at layer 23 (1681 prefixes from 160 stories) | ✅ pass · confirmatory re-test: 🟡 partial · ⚠ layer chosen as the best on the test stories (optimistic); see the confirmatory row |
| world-model | The world model's latents encode the car's state | linear probes on the single-frame encoder latent: position R² ≈ 0.95, velocity ≈ 0.90 (Wurgaft et al. App. B.1) | position R² 1.00, velocity 0.06 (untrained encoder: position 0.97) | ❌ fail · ⚠ the fail comes from the pre-stated control: an untrained encoder already decodes position (the car is a visible blob). Velocity, not part of the criterion, is near zero on our single-frame latent, while the paper reports R² ≈ 0.90 from its single-frame latent (Wurgaft et al. App. B.1): unexplained |
<!-- /table:headlines -->

Scoreboard of all pre-stated verdict rows (a claim and its confirmatory re-test are separate rows; the line under the
table gives the number of distinct claims):

<!-- table:scoreboard -->
| Entry | Models | Pre-stated verdict rows | ✅ pass | 🟡 partial | ❌ fail | Post-hoc rows (not counted) | Runtime (s) | Generated (UTC) |
|---|---|---|---|---|---|---|---|---|
| [actadd](reports/experiments/actadd/experiment.md) | gpt2-xl | 2 | 1 | 0 | 1 | 0 | 512 | 2026-11-29 18:11 UTC |
| [attribution-graphs](reports/experiments/attribution-graphs/experiment.md) | gemma-2-2b (Neuronpedia public graphs) | 2 | 1 | 0 | 1 | 2 | 73 | 2026-11-29 18:45 UTC |
| [belief-fractal](reports/experiments/belief-fractal/experiment.md) | 4-layer transformer (trained here) | 2 | 1 | 0 | 1 | 0 | 1463 | 2026-11-27 22:17 UTC |
| [block-sparse-featurizers](reports/experiments/block-sparse-featurizers/experiment.md) | BSF / TopK SAE (trained here), InceptionV1 | 4 | 3 | 0 | 1 | 2 | 176 | 2026-11-29 17:57 UTC |
| [calculator-probes](reports/experiments/calculator-probes/experiment.md) | EleutherAI/pythia-410m, EleutherAI/pythia-1.4b, EleutherAI/pythia-2.8b | 2 | 0 | 1 | 1 | 1 | 867 | 2026-11-28 06:30 UTC |
| [calendar-circles](reports/experiments/calendar-circles/experiment.md) | gpt2, Qwen/Qwen3-1.7B | 2 | 2 | 0 | 0 | 2 | 577 | 2026-11-29 19:15 UTC |
| [colour-bicone](reports/experiments/colour-bicone/experiment.md) | diffusers/FLUX.1-vae (VAE) | 3 | 3 | 0 | 0 | 1 | 16 | 2026-11-29 17:54 UTC |
| [copy-suppression](reports/experiments/copy-suppression/experiment.md) | gpt2 | 4 | 3 | 1 | 0 | 2 | 246 | 2026-12-05 12:45 UTC |
| [curve-detectors](reports/experiments/curve-detectors/experiment.md) | InceptionV1 (Lucid weights via Lucent) | 3 | 3 | 0 | 0 | 0 | 263 | 2026-11-29 17:34 UTC |
| [emotions](reports/experiments/emotions/experiment.md) | Qwen/Qwen3-1.7B | 5 | 2 | 1 | 2 | 0 | 2711 | 2026-11-29 18:57 UTC |
| [greater-than](reports/experiments/greater-than/experiment.md) | gpt2 | 3 | 3 | 0 | 0 | 1 | 56 | 2026-11-29 17:27 UTC |
| [grokking](reports/experiments/grokking/experiment.md) | 1L transformer (trained here) | 5 | 5 | 0 | 0 | 0 | 1585 | 2026-11-27 18:23 UTC |
| [grokking-runs](reports/experiments/grokking-runs/experiment.md) | BurnyCoder/grokking-modular-addition-runs | 0 | 0 | 0 | 0 | 5 | 26 | 2026-11-29 02:57 UTC |
| [induction-heads](reports/experiments/induction-heads/experiment.md) | attn-only-2l, gpt2, EleutherAI/pythia-160m | 4 | 4 | 0 | 0 | 0 | 381 | 2026-11-29 17:24 UTC |
| [ioi](reports/experiments/ioi/experiment.md) | gpt2 | 6 | 6 | 0 | 0 | 0 | 134 | 2026-11-29 17:26 UTC |
| [jlens](reports/experiments/jlens/experiment.md) | Qwen/Qwen3-1.7B, neuronpedia/jacobian-lens | 2 | 0 | 2 | 0 | 3 | 289 | 2026-11-29 19:02 UTC |
| [linebreak-manifold](reports/experiments/linebreak-manifold/experiment.md) | Qwen/Qwen3-1.7B, gpt2 | 6 | 2 | 2 | 2 | 0 | 607 | 2026-11-28 07:42 UTC |
| [manifold-steering](reports/experiments/manifold-steering/experiment.md) | Qwen/Qwen3-1.7B | 1 | 0 | 1 | 0 | 3 | 1126 | 2026-11-29 03:39 UTC |
| [neuron-basis](reports/experiments/neuron-basis/experiment.md) | Qwen/Qwen3-1.7B | 3 | 1 | 1 | 1 | 1 | 255 | 2026-11-29 18:03 UTC |
| [number-helix](reports/experiments/number-helix/experiment.md) | EleutherAI/pythia-160m, EleutherAI/pythia-410m, EleutherAI/pythia-1b, EleutherAI/pythia-1.4b, EleutherAI/pythia-2.8b | 4 | 1 | 2 | 1 | 1 | 621 | 2026-11-29 17:54 UTC |
| [othello-gpt](reports/experiments/othello-gpt/experiment.md) | othello-gpt | 3 | 3 | 0 | 0 | 0 | 137 | 2026-11-29 17:30 UTC |
| [refusal-direction](reports/experiments/refusal-direction/experiment.md) | Qwen/Qwen2.5-1.5B-Instruct | 3 | 3 | 0 | 0 | 2 | 164 | 2026-11-29 02:53 UTC |
| [sae-features](reports/experiments/sae-features/experiment.md) | gpt2, gpt2-small-res-jb SAE | 0 | 0 | 0 | 0 | 2 | 201 | 2026-11-29 19:05 UTC |
| [sae-manifolds](reports/experiments/sae-manifolds/experiment.md) | TopK SAEs on synthetic manifolds (trained here) | 2 | 1 | 0 | 1 | 2 | 1434 | 2026-11-28 07:32 UTC |
| [stories-in-space](reports/experiments/stories-in-space/experiment.md) | Qwen/Qwen2.5-1.5B-Instruct, SimpleStories | 3 | 1 | 1 | 1 | 1 | 767 | 2026-11-28 07:55 UTC |
| [world-model](reports/experiments/world-model/experiment.md) | mountain-car world model (trained here) | 2 | 1 | 0 | 1 | 1 | 1113 | 2026-11-28 06:15 UTC |
| **Total (26 entries)** | | **76** | **50** | **12** | **14** | **32** | | |

9 of the 76 counted rows are claims that a counted confirmatory row re-tests, and 2 more have a counted confirmatory control of a related claim, so the counts cover 67 distinct claims (65 if those controls are read as re-tests).
<!-- /table:scoreboard -->

**In plainer language: what held up and what did not.** The tables above are generated from `results/`; this summary
is qualitative and links each point to an entry report. A review and two audits shaped it.
- An adversarial methods review ([`reports/reviews/methods-review.md`](reports/reviews/methods-review.md)) led to
  fixes and to **confirmatory tests**, which were written down before they ran (all pushed before, except the J-lens
  test, committed before but pushed after its run)
  ([`reports/planned-runs.md`](reports/planned-runs.md#review-follow-ups-new-pre-stated-tests-and-control-fixes-added-2026-11-28-043859-utc-in-commit-3090314-before-running)).
- An independent audit ([`reports/reviews/independent-audit-2026-11-28.md`](reports/reviews/independent-audit-2026-11-28.md))
  found two code bugs, re-ran the affected entries and added **audit rows**. Audit rows are paper-faithful re-analyses:
  pre-stated, but post-hoc and not counted.
- A second independent audit
  ([`reports/reviews/independent-audit-2-2026-11-29.md`](reports/reviews/independent-audit-2-2026-11-29.md)) redid every
  check without using the earlier reviews as evidence. No pre-stated verdict changed. It found:
  - verdict logic that departed from the pre-stated text (fixed);
  - an Othello error metric on half the papers' scale;
  - a truncated SAE-features background;
  - a calendar test that cannot tell a circle from an ordered arc (new audit row);
  - non-specific or uninformative controls (copy suppression, Othello);
  - clustered CIs (IOI, greater-than);
  - about 70 factual corrections about the sources.
- A third independent audit
  ([`reports/reviews/independent-audit-3-2026-12-05.md`](reports/reviews/independent-audit-3-2026-12-05.md), no GPU)
  again redid every check from scratch. No counted verdict changed. It found:
  - a flawed control in the copy-suppression confirmatory row: the control token is filtered by token id, so in 4 of
    the 9 failing prompts it is the prompt's own word in another form (" Alice" for "Alice", plurals). A pre-registered
    word-level re-analysis gives 19 of 24 (pass as a point estimate, Wilson CI 60–91%; post-hoc, not counted);
  - that two audits compared our copy-suppression QK diagonal-max with a published top-10 rate (the authors' notebook
    prints 71.24% for the diagonal-max and 95.72% for the top 10);
  - four pre-stated rules that cannot register the effect they test (sae-manifolds regime rule, number-helix shuffled
    control, calendar random-plane control, grokking-runs H2 ratio), now noted on their rows;
  - stored labels that misstated a criterion's partial clause (35) or a source (13), double rounding on the site,
    overstated novelty claims, wrong glossary citations and model specs, inconsistent evidence labels, and about 150
    problems in the literature and state-of-the-art reviews.

  The affected entries were rerun from a clean, pushed tree.

In the tables, a verdict cell also shows the confirmatory re-test of the same claim and a ⚠ note when a verdict does not
mean what it seems to (a pass undercut by a control, or a fail from a test that could not detect the effect).

- **The classic circuits replicate** on the open models they were found in.
  - Entries: induction heads, IOI, copy suppression, greater-than, grokking (3 seeds here; 11 companion seeds as a
    code-level cross-check), Othello-GPT and curve detectors.
  - IOI's baseline logit difference and IO-win rate land within sampling error of the paper's. Its circuit is somewhat
    more faithful than reported (93–95% vs 87%), also with the paper's (head, position) node definition (confirmatory
    test). Greater-than faithfulness keeps all MLPs clean, so it is lenient and likely overestimates faithfulness
    (patching effects are not monotone, so it is not a guaranteed upper bound).
  - With the effective embedding of the authors' notebook (W_E + layer-0 self-attention + MLP0), over the full
    vocabulary, copy suppression's OV statistic is 84.0% vs the published 84.70% (audit row); the App. I text's
    attention-ablated definition gives 92.6%. Against a control token filtered by token id, L10H7 singles out the copy on
    15 of 24 prompts (confirmatory test partial). Some of those controls are the prompt's own words in another form
    (" Alice" for "Alice", plurals); against a word-level control it does so on 19 of 24 (third audit's re-analysis row,
    pass, post-hoc).
  - The "random-init" controls of induction heads and Othello-GPT were uninitialised networks that behaved as all-zero
    until the review (TransformerLens loads pretrained configs with `init_weights=False`). Properly initialised, the Othello control rises to about 72% probe accuracy, and both
    claims still pass.
- **Geometry: some replicates, several passes turned out to be uninformative.**
  - Replicates:
    - day/month order in GPT-2, now against a 93-word random control and with exact p-values. The pre-stated score cannot
      tell a circle from an ordered arc. A post-hoc second-audit row finds the day code consistent with a closed circle
      (wrap gap 1.5× the median gap, against about 3× for ordered word sets such as number words, ordinals and digits;
      no null or CI). Months are not decided by that test (partial);
    - an SAE sparsity optimum at k = 6, small but reproducible over held-out seeds
      ([SAE manifolds](reports/experiments/sae-manifolds/experiment.md));
    - the FLUX VAE's colour bicone, which a random-init VAE lacks. But PCA of the raw RGB values already has the same
      bicone, so the VAE preserves RGB's own colour geometry rather than learning a new one
      ([colour bicone](reports/experiments/colour-bicone/experiment.md)).
  - Uninformative passes, found by controls or audit rows:
    - [world model](reports/experiments/world-model/experiment.md): an untrained encoder gives an "isometric" position
      manifold at least as good as the trained one;
    - [block-sparse featurizers](reports/experiments/block-sparse-featurizers/experiment.md): an *untrained*
      InceptionV1 is even more orientation-harmonic than the trained one. Against the paper's signed absolute-TopK
      baseline, the SAE matches the blocks on our toy, so the toy passes depended on our weaker ReLU baseline.
  - Inconclusive under the CI rule (the 95% CI straddles the bar, on fresh data):
    [linebreak](reports/experiments/linebreak-manifold/experiment.md) decodability and its early-layer claim, and
    [stories](reports/experiments/stories-in-space/experiment.md) decodability (above a bag-of-words baseline).
- **Small models and arithmetic.**
  - Done the way Kantamneni & Tegmark do it (layer-0 output over 0–360, high-frequency band), the number spectrum peaks
    at periods 5, 10 and 2 in every Pythia model (audit row; it uses 361 integers, while the paper's matrix has 360).
    Our pre-stated top-4 test had failed only because it counted the low-frequency magnitude trend that the paper
    treats with caution.
  - In Pythia-2.8B, patching the number helix recovers most of a layer's effect on addition at early layers, far more
    than a random 9-D subspace but no more than the top-9 PCA directions
    ([number helix](reports/experiments/number-helix/experiment.md)).
  - Fourier probes show parity and a weak mod-10 signal. On the leak-free split, which also changes the random
    partition, the mod-10 signal is less than half as strong
    ([geometric calculator](reports/experiments/calculator-probes/experiment.md)).
- **Steering and directions.**
  - [Refusal](reports/experiments/refusal-direction/experiment.md): the refusal direction switches refusal off and on;
    random and label-shuffled directions leave refusal near baseline; the result holds with the paper's hook placement
    (audit row). But the selected direction would fail the paper's own selection filter: it shifts harmless outputs by
    KL ≈ 1.4–1.5 nats, far above the paper's KL ≤ 0.1 cut-off, so its side effects are larger than the paper's selected
    directions allow. Our prompts also carry Qwen's default system prompt, which the paper's template omits.
  - [ActAdd](reports/experiments/actadd/experiment.md): the weddings vector steers GPT-2 XL's topic.
  - [SAE features](reports/experiments/sae-features/experiment.md): SAE feature steering works, but the "Golden Gate"
    feature in GPT-2 is a generic bridge feature, and none of 48 steered completions names the Golden Gate (post-hoc).
  - [Manifold steering](reports/experiments/manifold-steering/experiment.md): after the audit fixed a bug in the distance metric, steering along the
    weekday manifold stays closer to natural outputs than a straight line (about 40% lower distance), as in the paper
    (post-hoc row). But a piecewise-linear path through the same day centroids does about as well: the smooth curve beats
    it at only one layer of three (confirmatory test partial). Most of the benefit comes from passing through the day centroids.
  - [Attribution graphs](reports/experiments/attribution-graphs/experiment.md): multilingual graphs share far more
    middle-layer features than unrelated graphs (confirmatory pass). The pre-stated two-hop specificity test fails, but
    it could not discriminate (a p-value floor of about 1/8 and tied path scores), so the question needs interventions.
  - [J-lens](reports/experiments/jlens/experiment.md): after a layer-indexing fix, the paper's coordinate swap works in
    Qwen3-1.7B (the swapped country's answer is the top prediction in most prompts; audit row). The lens's advantage over
    the logit lens on 24 fresh prompts is small and not significant (partial).
- **What did not replicate here (negative results, kept on the site).**
  - [ActAdd](reports/experiments/actadd/experiment.md): the Love − Hate vector does not shift measured sentiment.
  - [Emotions](reports/experiments/emotions/experiment.md): valence replicates strongly, but PC2 does not track arousal
    and steering (weaker than the paper's) does not move preferences. The "danger" signal in the Tylenol sweep also
    rises when the substance is sugar (about 70% as much; confirmatory test partial). Whether Tylenol beats sugar
    depends on the test: the pre-stated null (p ≈ 0.10) tests "no dose trend", and two post-hoc tests of equal slopes
    disagree.
  - [Stories in space](reports/experiments/stories-in-space/experiment.md): behaviour and activation geometry agree only
    weakly at the prefix level. That test is much stricter than the paper's 15-pair centroid correlation, so it does not
    contradict it.
  - [Linebreak manifold](reports/experiments/linebreak-manifold/experiment.md): our counting curve is far less compact
    than Claude's. The open T-Tech replication (fixed line width) finds it compact. But the paper's own data also mixed
    line widths (15–150 characters) and still found 6 PCs = 95%, so width mixing alone does not explain the gap.
  - [SAE manifolds](reports/experiments/sae-manifolds/experiment.md): dilution at large k reproduces; shattering at small
    k does not appear under our simplified regime label, which does not test the paper's claim.
  - [Belief fractal](reports/experiments/belief-fractal/experiment.md) and
    [world model](reports/experiments/world-model/experiment.md): the probe claims fail against their pre-stated
    controls because untrained networks already decode most of the signal. For the belief fractal the criterion was
    unattainable: the random-init control already reaches R² 0.93, so "≥ 0.3 above it" would need R² above 1. The
    fail does not mean beliefs are absent.
  - [Neuron basis](reports/experiments/neuron-basis/experiment.md): zeroing 92% of all neurons hurts the dense Qwen3
    much more than Goodfire's MoE. At their matched overall sparsity (they keep a dense shared expert) the cost falls to
    +7% (audit row). The pre-stated gate-open test fails, but it used the top 1% of cells (about 880,000 per sequence,
    ~110× Goodfire's largest set). At Goodfire's set sizes (top 100 / 800 / 8,000 per sequence) the gate-open shares are
    99% / 97% / 90%, at least as high as the shares Goodfire report for those sizes (reported, second audit). That is
    consistent with the set size explaining the fail, though the attribution method (gradient × activation vs RelP)
    and the model (dense vs MoE) also differ.
- **Method changes and their status.**
  - Fixes of demonstrable bugs (tokenization traps, attention-sink outliers, leakage, memory, and the audit's E_BC and
    J-lens bugs) are dated amendments in [`reports/planned-runs.md`](reports/planned-runs.md).
  - Changes made after results for a claim had been seen are listed in its post-review section and flagged post-hoc
    everywhere.
  - Confirmatory rows (claim text "Confirmatory: …") were pre-stated before they ran (the J-lens one was pushed only after
    its run), and count in the tally.
  - Lessons are in [`reports/experiments/learnings.md`](reports/experiments/learnings.md).

## All entries

Data badges: 🟢 recomputed here · 🔵 open replication: a closed-model finding re-tested on an open model, by us (linebreak,
emotions, J-lens) or by others and re-rendered (public Neuronpedia graphs) · 🟠 redrawn from a paper (closed models, or
open models too large for an 8 GB GPU).

<!-- table:catalogue -->
| Entry | Category | Models | Data | Evidence |
|---|---|---|---|---|
| [Toy models of superposition (live)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/toy-superposition) | feature | toy ReLU autoencoder (in your browser) | 🟢 recomputed | mixed |
| [Induction heads](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/induction-heads) | circuit | attn-only-2l, GPT-2 small, Pythia-160M | 🟢 recomputed | mixed |
| [Indirect object identification (IOI) circuit](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/ioi) | circuit | GPT-2 small | 🟢 recomputed | causal |
| [Copy suppression (GPT-2 head 10.7)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/copy-suppression) | circuit | GPT-2 small | 🟢 recomputed | mixed |
| [Greater-than circuit](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/greater-than) | circuit | GPT-2 small | 🟢 recomputed | causal |
| [Grokking modular addition (Fourier multiplication)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/grokking) | circuit | 1-layer transformer (trained here) | 🟢 recomputed | mixed |
| [Othello-GPT's world model (mine vs. theirs)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/othello-gpt) | manifold | Othello-GPT | 🟢 recomputed | mixed |
| [Curve detectors (InceptionV1)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/curve-detectors) | neuron | InceptionV1 | 🟢 recomputed | correlational |
| [Calendar circles (days and months)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/calendar-circles) | manifold | GPT-2 small, Qwen3-1.7B | 🟢 recomputed | mixed |
| [The number helix (trigonometric addition)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/number-helix) | manifold | Pythia-160M, Pythia-410M, Pythia-1B, Pythia-1.4B, Pythia-2.8B | 🟢 recomputed | mixed |
| [The character-counting manifold (line breaking)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/linebreak-manifold) | manifold | Qwen3-1.7B, GPT-2 small | 🔵 open replication | mixed |
| [Manipulating manifolds to break lines (Claude 3.5 Haiku)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/linebreaks-claude) | manifold | Claude 3.5 Haiku | 🟠 redrawn | mixed |
| [Belief-state fractals in the residual stream](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/belief-fractal) | manifold | 4-layer transformer (trained here) | 🟢 recomputed | correlational |
| [The color bicone in an image autoencoder](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/colour-bicone) | manifold | FLUX VAE | 🟢 recomputed | correlational |
| [Attribution graphs (the "biology" of an LLM, on Gemma-2-2B)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/attribution-graphs) | attribution | Gemma-2-2B | 🔵 open replication | mixed |
| [On the Biology of a Large Language Model (Claude 3.5 Haiku)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/biology-claude) | attribution | Claude 3.5 Haiku | 🟠 redrawn | causal |
| [SAE features and "Golden Gate" steering (GPT-2)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/sae-features) | feature | GPT-2 small | 🟢 recomputed | causal |
| [Scaling monosemanticity and Golden Gate Claude (Claude 3 Sonnet)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/scaling-monosemanticity-claude) | feature | Claude 3 Sonnet | 🟠 redrawn | causal |
| [Neurons as an interpretable basis (and "already clean")](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/neuron-basis) | neuron | Qwen3-1.7B | 🟢 recomputed | causal |
| [The refusal direction](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/refusal-direction) | steering | Qwen2.5-1.5B-Instruct | 🟢 recomputed | causal |
| [Activation addition (steering vectors)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/actadd) | steering | GPT-2-XL | 🟢 recomputed | causal |
| [Emotion vectors (open model)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/emotions) | steering | Qwen3-1.7B | 🔵 open replication | mixed |
| [Emotion concepts and their function (Claude Sonnet 4.5)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/emotions-claude) | steering | Claude Sonnet 4.5 | 🟠 redrawn | mixed |
| [Persona vectors](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/persona-vectors-claude) | steering | Qwen2.5-7B-Instruct, Llama-3.1-8B-Instruct | 🟠 redrawn | mixed |
| [The Jacobian lens and the global workspace (open model)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/jlens) | lens | Qwen3-1.7B | 🔵 open replication | mixed |
| [A global workspace in Claude (J-space)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/global-workspace-claude) | lens | Claude Sonnet 4.5, Claude Haiku 4.5, Claude Opus 4.5 | 🟠 redrawn | mixed |
| [The world inside a world model (mountain car)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/world-model) | manifold | mountain-car world model (trained here) | 🟢 recomputed | mixed |
| [Can SAEs capture neural geometry?](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/sae-manifolds) | feature | TopK SAEs on synthetic manifolds (trained here) | 🟢 recomputed | correlational |
| [Block-sparse featurizers (multi-dimensional concepts)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/block-sparse-featurizers) | feature | BSF / TopK SAE (trained here), InceptionV1 | 🟢 recomputed | correlational |
| [Steering along manifolds](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/manifold-steering) | manifold | Qwen3-1.7B | 🟢 recomputed | causal |
| [A geometric calculator (base-10 circles)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/geometric-calculator) | circuit | Llama-3.1-8B (paper), Pythia-410M/1.4B/2.8B (our probes) | 🟢 recomputed | mixed |
| [Meandering on manifolds (stories in emotion space)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/stories-in-space) | manifold | Qwen2.5-1.5B-Instruct | 🟢 recomputed | correlational |
| [The tree of life inside a DNA model (Evo 2)](https://burnycoder.github.io/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas/#/entry/phylogeny-manifold) | manifold | Evo 2 | 🟠 redrawn | correlational |
<!-- /table:catalogue -->

## How it works

```mermaid
flowchart LR
  M["Open models<br/>GPT-2 · Pythia · Qwen3 · Othello-GPT · InceptionV1 · FLUX VAE"] --> E
  T["Models trained here<br/>modular addition · Mess3 · mountain car"] --> E
  N["Neuronpedia (read-only)<br/>Gemma-2-2B graphs"] --> E
  E["src/atlas/entries/&lt;slug&gt;.py<br/>metrics + controls + CIs<br/>published-vs-ours verdicts"] --> D["site/public/data/&lt;slug&gt;.json"]
  E --> R["results/&lt;slug&gt;/replication.json"]
  R --> P["atlas.report → README & report tables"]
  D --> S["React + D3 site<br/>entry pages · Model Explorer · scoreboard"]
  C["site/src/content/entries/&lt;slug&gt;.md<br/>prose + citations + {{templates}}"] --> S
  S --> G["GitHub Pages"]
```

When you run `uv run python -m atlas.run --entries all`:

1. `.env` is loaded, so Hugging Face/torch caches go to the configured disk. The device (CUDA if available) is chosen.
2. For each entry module in order, the runner does the following. It logs everything to `logs/<timestamp>_run_*.log`,
   continues past a failing entry, and frees GPU memory between entries.
   - It downloads or loads the model (GPT-2 via TransformerLens, Pythia/Qwen via transformers, InceptionV1 via Lucent,
     or trains the small models).
   - It builds the dataset: synthetic prompts in the paper's style, random-token sequences, synthetic Othello games,
     curve images, stories, or public datasets.
   - It computes the paper's metric and its controls.
   - It writes `site/public/data/<slug>.json` (visualization payload + summary + verdict rows) and
     `results/<slug>/{metrics,replication}.json`.
3. `uv run python -m atlas.report` rewrites the tables in this README and in `reports/experiments/` from `results/`.
4. The site reads the JSON files at page load. The Markdown pages fill `{{templates}}` from the same summaries, so
   templated numbers and generated tables agree everywhere. Display rounding can differ (the site keeps more digits
   than the tables), and hand-written explanatory prose is checked against the results by audit, not by code.

More detail is in [`docs/architecture.md`](docs/architecture.md),
[`docs/replication-protocol.md`](docs/replication-protocol.md) and [`docs/adding-an-entry.md`](docs/adding-an-entry.md).

## Methods (with sources)

| Method | Used for | Source |
|---|---|---|
| Activation patching / noising, mean-ablation | IOI, greater-than, induction | [Wang et al. 2022](https://arxiv.org/abs/2211.00593), [Hanna et al. 2023](https://arxiv.org/abs/2305.00586), [Heimersheim & Nanda 2024](https://arxiv.org/abs/2404.15255) |
| Direct logit attribution, OV/QK circuit analysis | IOI, copy suppression | [Elhage et al. 2021](https://transformer-circuits.pub/2021/framework/index.html), [McDougall et al. 2023](https://arxiv.org/abs/2310.04625) |
| Induction / prefix-matching scores | induction heads | [Olsson et al. 2022](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html) |
| Fourier analysis of modular arithmetic | grokking | [Nanda et al. 2023](https://arxiv.org/abs/2301.05217) |
| Linear probes + probe-direction interventions | Othello-GPT, counting, world model | [Li et al. 2023](https://arxiv.org/abs/2210.13382), [Nanda, Lee, Wattenberg 2023](https://arxiv.org/abs/2309.00941), [Gurnee et al. 2025](https://transformer-circuits.pub/2025/linebreaks/index.html) (counting), [Wurgaft et al. 2026](https://arxiv.org/abs/2605.05115) (world model) |
| Synthetic-stimulus tuning curves, feature visualization | curve detectors | [Cammarata et al. 2020](https://distill.pub/2020/circuits/curve-detectors/), [Lucent](https://github.com/greentfrapp/lucent) |
| Circular / helical representations | calendar circles, number helix | [Engels et al. 2024](https://arxiv.org/abs/2405.14860), [Kantamneni & Tegmark 2025](https://arxiv.org/abs/2502.00873) |
| Attribution graphs (transcoders, circuit-tracer) | attribution graphs | [Ameisen et al. 2025](https://transformer-circuits.pub/2025/attribution-graphs/methods.html), [circuit-tracer](https://github.com/decoderesearch/circuit-tracer) |
| Difference-of-means directions, directional ablation, activation addition | refusal, emotions, ActAdd | [Arditi et al. 2024](https://arxiv.org/abs/2406.11717), [Turner et al. 2023](https://arxiv.org/abs/2308.10248), [Sofroniew et al. 2026](https://transformer-circuits.pub/2026/emotions/index.html) (emotions) |
| Sparse autoencoders | SAE features, SAE manifolds | [Bloom 2024 (GPT-2 res-jb)](https://www.lesswrong.com/posts/f9EgfLSurAiqRJySD/open-source-sparse-autoencoders-for-all-residual-stream), [SAELens](https://github.com/decoderesearch/SAELens), [Bhalla et al. 2026](https://arxiv.org/abs/2604.28119) (SAE manifolds) |
| Jacobian lens | J-lens | [Gurnee et al. 2026](https://transformer-circuits.pub/2026/workspace/index.html) |

The literature reviews ([`reports/literature-review.md`](reports/literature-review.md),
[`reports/state-of-the-art-review.md`](reports/state-of-the-art-review.md)) list every source with links.

## Features

- **Atlas grid** with filters by category, data fidelity and collection (Anthropic Transformer Circuits, Goodfire
  Neural Geometry, Distill Circuits, Tegmark lab, …), plus text search over titles, models and tags.
- **Entry pages** include:
  - a layman and an expert explanation, with KaTeX math;
  - an interactive visualization with controls and a "how to read this" note;
  - key numbers templated from our data;
  - at most one short quote;
  - replications by others (✓ / partial / ✗);
  - our verdict table;
  - limitations, citations with deep links, and related entries.
- **Model Explorer:** animated, clickable architecture diagrams. Hovering a GPT-2 head shows its measured
  induction / previous-token / duplicate-token scores and real attention patterns. Findings appear as small schematic
  thumbnails pinned to their layers and expand into the full visualization. The aggregate *General neural network* view
  (the default) puts every finding of every model on one generic input → output network, with rows colored by the mix
  of finding types at each depth. *General LLM* and *General transformer* map findings onto a generic transformer.
- **Replications scoreboard** across all entries; **Methods** glossary; **Sources** list.
- **Redraws** (5 closed models; persona vectors and Evo 2 are open but too large for our GPU):
  - Biology of an LLM (8 case studies);
  - the linebreak-counting manifold, with a live particle simulation and QK-rotation demo;
  - Scaling Monosemanticity / Golden Gate;
  - emotion concepts (blackmail and reward-hacking steering sliders);
  - the global workspace (J-space);
  - persona vectors;
  - the Evo 2 phylogeny manifold.

## Technologies

Python 3.12 with [uv](https://docs.astral.sh/uv/) · PyTorch 2.11 (CUDA 12.8) ·
[TransformerLens](https://github.com/TransformerLensOrg/TransformerLens) 3.9 ·
[SAELens](https://github.com/decoderesearch/SAELens) 6 · Hugging Face transformers 5 / diffusers ·
[circuit-tracer](https://github.com/decoderesearch/circuit-tracer) · [Lucent](https://github.com/greentfrapp/lucent) ·
gymnasium · NumPy / scikit-learn. Site: Vite 8 · React 19 · TypeScript · D3 7 · Plotly · KaTeX · marked · Vitest ·
GitHub Actions → GitHub Pages.

## Install and use

Requirements: an NVIDIA GPU with ≥ 8 GB VRAM for the full pipeline (most entries also run on CPU with `--quick`),
[uv](https://docs.astral.sh/uv/getting-started/installation/), Node.js 22.12+ or 24 (CI uses 24), Git. About 40 GB of disk for
model caches (39 GB measured, mostly Pythia-160M checkpoints, GPT-2 XL and Pythia-2.8B).

```bash
git clone https://github.com/BurnyCoder/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas
cd circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas
cp .env.example .env        # set HF_HOME / TORCH_HOME to a disk with space; NEURONPEDIA_API_KEY is optional
uv sync --extra graphs      # creates .venv with Python 3.12 and CUDA torch
uv run pytest               # synthetic ground-truth tests (Fourier, geometry, Othello rules, belief states)

# Recompute entries (smoke test first, then full):
uv run python -m atlas.run --entries induction_heads,ioi --quick
uv run python -m atlas.run --entries all             # full pipeline; several hours on a laptop GPU
uv run python -m atlas.report                        # refresh README / report tables from results/

# Website
cd site
npm ci
npm run dev                 # http://localhost:5173
npm test                    # content checks: citations, quotes, data files, templates
npm run build               # static build in site/dist
```

Entry module names are listed in `ENTRIES` in [`src/atlas/run.py`](src/atlas/run.py). Logs go to `logs/`, raw
results to `results/`, site data to `site/public/data/`.

## Repository layout

| Path | What |
|---|---|
| `src/atlas/run.py` | single entry point; runs entry modules in order |
| `src/atlas/entries/` | one module per recomputed entry (`compute(ctx)`) |
| `src/atlas/common/` | env/device, JSON export, logging, bootstrap CIs, geometry, Fourier, attention scores, Othello engine |
| `src/atlas/report.py` | regenerates all results tables from `results/` |
| `src/atlas/verdict_diff.py` | verdict rows changed since a git revision (the audit's "changed verdicts" table) |
| `src/atlas/linkcheck.py` | checks every cited URL and arXiv ID (with its official title) into `reports/linkcheck.md` |
| `site/` | Vite + React + TypeScript website; entries are Markdown in `site/src/content/entries/`, visualizations in `site/src/viz/` |
| `results/` | raw metrics and replication verdicts per entry (JSON) |
| `reports/` | plan, planned runs (pre-stated criteria), literature/SoTA reviews, experiments, progress, reviews |
| `docs/` | architecture, replication protocol, how to add an entry |
| `tests/`, `site/tests/` | pytest (synthetic ground truth) and Vitest (content integrity) |

## To do

- [x] Full runs of batches 3–5 with experiment reports.
- [x] Models trained here (modular addition ×3 seeds, Mess3 belief transformer, mountain-car world model) are in the
      [Hugging Face collection](https://huggingface.co/collections/BurnyCoder/circuits-and-manifolds-atlas-6b09d298455cc520d1ceaaf6).
- [ ] Paper-scale runs on a rented GPU (≤ $20): number helix on GPT-J/Pythia-6.9B, geometric calculator and manifold
      steering on an 8B model, emotions/J-lens at 8B.
- [x] Fact-check and link-check every citation ([`reports/reviews/fact-check.md`](reports/reviews/fact-check.md));
      adversarial methods review ([`reports/reviews/methods-review.md`](reports/reviews/methods-review.md)); controls
      fixed and post-hoc rows flagged.
- [x] Review follow-ups: confirmatory tests and control fixes, pre-registered before running; CIs in most entries;
      larger n for steering ([`reports/reviews/response-to-review.md`](reports/reviews/response-to-review.md)).
- [x] Independent audit of every entry, redraw, review and page against the source papers and `results/`, with two
      bug fixes, nine paper-faithful audit rows and about 80 text and citation corrections
      ([`reports/reviews/independent-audit-2026-11-28.md`](reports/reviews/independent-audit-2026-11-28.md)).
- [x] Second independent audit (2026-11-29): code-vs-criterion check of every verdict row, eight source-level audits,
      verdict-logic fixes, metric and control fixes, reported additions, a circularity audit row, about 70 text and
      citation corrections ([`reports/reviews/independent-audit-2-2026-11-29.md`](reports/reviews/independent-audit-2-2026-11-29.md)).
- [x] Third independent audit (2026-12-05, no GPU): source check of every claim, a word-level copy-suppression control
      (CPU rerun), notes on four insensitive rules, label patches, citation and text corrections
      ([`reports/reviews/independent-audit-3-2026-12-05.md`](reports/reviews/independent-audit-3-2026-12-05.md)).
- [ ] Open from the third audit:
  - redesign the phylogeny redraw toy, which does not show the published effect;
  - a larger, independently written prompt set for the word-level copy-suppression control (its CI spans the bar);
  - the block-sparse TopK baseline matched to Fel et al.'s b_i-atom evaluation (needs training);
  - isolate the remaining copy-suppression QK gap (ours 80.3% vs 71.24% diagonal-max).
- [ ] Open from the second audit:
  - a discriminating copy-suppression control in the pre-stated row (the direct effect is negative on most control
    tokens);
  - an Othello control that can move predictions (e.g. a random probe-like direction) and an intervention layer chosen
    on validation games;
  - unit tests for the untested hand-written metrics (J-lens readout, OV ranking, hue measure, isometry, selectivity,
    PD, quadrants);
  - Qwen's chat template without the default system prompt for the refusal entry;
  - IOI and greater-than CIs clustered by template / noun in the verdict rows.
- [ ] Open from the first audit:
  - resolve the Pythia-160M step-143,000 repeated-token loss anomaly;
  - the stories-in-space centroid analysis the paper used, with style-stratified stories;
  - linebreak compactness at a fixed line width (as T-Tech);
  - sae-manifolds at the paper's training budget, with its cohesion-based regime classification;
  - the J-lens and refusal selections with the papers' full procedures (all post-instruction positions; KL filter).
- [ ] Still open from the review: CIs for belief-fractal and colour-bicone; intervention-based tests of attribution-graph
      intermediates; a 64-D PCA manifold-steering subspace with more prompts; a "wrong rotation" control for the calendar
      patch; more J-lens swap prompts; all three SAE-feature selection rules side by side.
- [ ] A short screen recording for this README (screenshots are in `docs/img`).
- [ ] Stretch entries: assistant axis, successor heads, function vectors, attention sinks, entropy neurons, truth
      directions, feature absorption, crosscoders.

## License and attribution

Code: MIT ([LICENSE](LICENSE)). Text is our own paraphrase with links to the sources. Quotes are short (≤ 15 words) and
attributed. Figures from closed-model papers are redrawn from published numbers, not copied. Public Neuronpedia graphs
are fetched read-only and re-rendered with attribution.
