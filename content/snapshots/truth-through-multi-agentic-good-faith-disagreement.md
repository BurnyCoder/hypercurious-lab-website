# Truth Through Good-Faith Disagreement (TGFD)

> **Status:** Complete preregistered study (2026-11-23), independently re-audited 2026-12-06 ([review_06](reports/reviews/review_06_independent_audit.md)). Total ledger on `claude-haiku-5-5`: **$9.2215** of a $9.50 hard stop, **8,055 calls** ([`results/budget_ledger.json`](results/budget_ledger.json)). This includes the post-hoc R11b re-judging run ($0.0235, 64 calls).
> **Links:**
> - Interactive explorer (GitHub Pages): https://burnycoder.github.io/truth-through-multi-agentic-good-faith-disagreement/
> - Paper (PDF): [reports/paper.pdf](reports/paper.pdf) · Executive summary: [reports/summary.md](reports/summary.md)
> - Hugging Face dataset archive: https://huggingface.co/datasets/BurnyCoder/truth-through-good-faith-disagreement
> - Preregistration: [reports/preregistration.md](reports/preregistration.md) · Latest independent audit: [review_06_independent_audit.md](reports/reviews/review_06_independent_audit.md)

---

## What Is This Project?

### In Plain Language
When you ask one AI a hard or contested question, you usually get one smoothed-over answer. Putting several AIs in a "debate" is a popular fix, but 2024–2026 studies found it fails in several ways:
- consensus debates drift toward conformity and sycophancy;
- zero-sum debates reward rhetoric;
- persona prompting often does not beat simple majority voting.

**TGFD** preregistered and tested a protocol borrowed from philosophy of science and rationalist practice:
- Spawn a panel of agents with different beliefs or disciplinary lenses (for example, **9 perspectives** for *"Is AI conscious?"* and **5 ML paradigms** for *"Which AI should I use here?"*).
- Each agent privately commits to an answer, a confidence and **falsification conditions** before seeing anyone else.
- Agents must **steelman** an opponent (checked by a **blind Ideological Turing Test** against a hidden decoy strawman) and isolate **Double Cruxes**.
- Agents may change their mind only when they can cite a new argument.
- A **consensus-free synthesizer** writes the final answer.

**Bottom line.** On `claude-haiku-5-5`, the protocol (GFD-Full) **did not beat cheaper baselines on objective multiple-choice questions**. It tied Vanilla-MAD and Adversarial-ZeroSum at 82.2% (37/45) and cost 2.63× as much as Vanilla-MAD per Track A item.

Under the literal preregistered rules (preregistration §2), H1, H2, H3 and H5 are falsified, H4 is confounded and H6 is untestable. Three of those verdicts need a caveat:
- **H2** is falsified only through a stress test (R08) whose LLM confederates refused to argue for the wrong answer, so that test did not measure what it was meant to.
- **H3's** outcome depends on the calibration estimator. The estimator frozen before results gives GFD 0.1084 vs Adversarial 0.0640 (falsified); an estimator adopted after results reverses the sign. No estimator shows a significant difference.
- **H5** applies a low-power "matches within 95% CIs" rule, not an equivalence test.

What remains positive is exploratory:
1. A same-family LLM judge preferred GFD-Full's Track B "epistemic maps" over Vanilla-MAD's **14–0**. The original audit (R11) cut every answer at 1,600 characters, so the judge never saw GFD's Cruxes section (0/16). The post-hoc re-judging run R11b showed every section and gave the same 14–0 (Holm m=8 p=0.00085). Against Adversarial-ZeroSum the preference was not significant in either run.
2. No GFD agent moved from a right to a wrong answer (0/225 agent-rounds). However, GFD agents also changed answers half as often (9/225 vs 19/225 for Vanilla-MAD), so this is mostly inertia rather than better updating.
3. The blind steelman check separates real steelmen from decoys (pooled AUC 0.956). It does so just as well for random personas (0.997) and a homogeneous panel (1.000), so it validates the *instrument*, not the protocol.

### In Expert Terms
We preregister, implement, ablate and audit the **Good-Faith Disagreement Protocol (GFDP)**. It combines:
- **Rapoport's Rules** (Rapoport, 1960; Dennett, 2013);
- **blind Ideological Turing Test (ITT)** verification with decoy-strawman ROC-AUC and within-rater paired controls (Caplan, [2011](https://www.econlib.org/archives/2011/06/the_ideological_turing_test.html));
- **Double Crux** isolation (Sabien / CFAR, [2017](https://www.lesswrong.com/posts/exa5kmvopeRyfJgCy/double-crux-a-strategy-for-resolving-disagreement); Jiang et al., [arXiv:2607.01251](https://arxiv.org/abs/2607.01251));
- **falsification-gated anti-sycophancy updates**;
- **consensus-free trajectory synthesis** (Free-MAD, Cui et al., Findings of ACL 2026, [arXiv:2509.11035](https://arxiv.org/abs/2509.11035)).

It runs through the **Claude Code CLI (`claude -p --bare`)** with **Claude Haiku 5.5 (`claude-haiku-5-5`)**.

Scoring rules:
- Top-1 binary Brier.
- **Imputed multiclass Brier** ([Brier, 1950](https://doi.org/10.1175/1520-0493(1950)078<0001:VOFEIT>2.0.CO;2); [Gneiting & Raftery, 2007](https://doi.org/10.1198/016214506000001437)). Closed form $\frac{C_j}{C_j-1}(\hat{p}_j - y_j)^2 + \frac{C_j-2}{C_j-1}(1-y_j)$, proper over coherent $\hat{p}_j \ge 1/C_j$.

Six ECE estimators:
- the frozen pre-results estimator named by the H3 rule;
- right-closed ECE of [Guo et al., ICML 2017](https://arxiv.org/abs/1706.04599);
- exact left-closed ECE;
- top-label equal-mass $\text{ECE}^{\text{EM}}_{\text{BIN}}$, and $\text{ECE}_{\text{sweep}}$ in $L_1$ and $\ell_2$ ([Roelofs et al., AISTATS 2022](https://arxiv.org/abs/2012.08668)). This is *not* the classwise ACE of [Nixon et al., 2019](https://arxiv.org/abs/1904.01685).

Statistics:
- Paired label-swap permutation tests of the sharp exchangeability null ([Chung & Romano, 2013](https://arxiv.org/abs/1304.5939); [Phipson & Smyth, 2010](https://doi.org/10.2202/1544-6115.1585)).
- Exact McNemar, Wilcoxon, Fisher and Holm-Bonferroni tests.
- Item- and scenario-clustered bootstraps.

---

## Results at a Glance

Every number in the tables below is generated by `uv run tgfd analyze` from `results/summary_metrics.json` ([`src/tgfd/eval/tables.py`](src/tgfd/eval/tables.py)). Do not edit between the `BEGIN`/`END` markers; `tests/test_claims.py` fails if these blocks drift from the results.

### Preregistered hypotheses: verdict, literal rule, and caveat

<!-- BEGIN:hypothesis_scorecard -->
| H | Verdict | Literal §2 rule | Why the literal outcome needs a caveat |
| :--- | :---: | :---: | :---: |
| H1 | FALSIFIED | FALSIFIED | Single stochastic run per condition; protocols aggregate agent answers differently (synthesizer vs. majority vote; see audit_06.common_aggregator); SC-Matched is call-matched (15 vs. 17-18 calls/item), not token-matched (see audit_06.token_accounting). |
| H2 | FALSIFIED | FALSIFIED | Literal falsification comes only from the R08 planted-fallacy clause, and R08 failed its manipulation check (Track A confederate Round-0 answer = planted wrong option: adversarial 2/15, gfd 1/15, vanilla 1/15; Track B confederates refused in free text), so that clause has no construct validity. The NCR clause passed the preregistered bootstrap test but rests on 4/45 nonzero items (post-hoc exact sign p=0.125). |
| H3 | FALSIFIED | FALSIFIED | ECE direction is estimator-dependent: the ECE clause is met under 5/6 estimators. The pre-results estimator gives GFD 0.1084 vs Adversarial 0.0640; the right-closed estimator adopted post hoc (review_04) gives 0.1067 vs 0.1204. 20/45 GFD vs 16/45 Adversarial credences sit exactly on a 0.1 bin edge, which is why bin-closure conventions disagree. No estimator shows a significant difference. |
| H4 | CONFOUNDED_NOT_SUPPORTED | NOT_FALSIFIED | ITT arm confounded: 80/80 R09a Round-1 steelman fields were the literal placeholder 'omitted in ablation', so the ITT drop measures the placeholder, not the gate. N=12 paired Track A items. |
| H5 | FALSIFIED | FALSIFIED | Low power: N_A=18/12 paired Track A items and Track B N=6/4; 'matches within 95% CIs' is a CI-overlap rule, not a preregistered equivalence test (TOST), so the falsification reflects absence of evidence for a difference rather than evidence of equivalence. |
| H6 | INCONCLUSIVE_UNTESTABLE | NOT_FALSIFIED | Top-1 Brier (preregistered) favours GFD-Full (0.0558 vs 0.0674) but not significantly (N=12); Minority-Truth Survival is untestable here. Across all 45 Track A items the GFD-Full synthesizer overrode its agents' final-round majority on 2 items (2 right->wrong, 0 wrong->right; audit_06.common_aggregator). |
<!-- END:hypothesis_scorecard -->

### Master Track A table (all conditions)

How to read it:
- Only the first six rows share the same 45 test items. Smaller runs must be compared with GFD-Full on *their own* items (next table).
- "Majority-vote acc" re-aggregates each debate with Vanilla-MAD's rule (final-round plurality); see [audit-06](#audit-06-re-analyses-post-hoc).
- "ECE frozen" is the preregistered pre-results estimator.
- Tokens and $ are Track A only.

<!-- BEGIN:master_table -->
| Condition (run) | Category | N | Acc [95% CI] | Majority-vote acc | Top-1 BS | Multi BS | ECE frozen / Guo / sweep | Items with R→W | Agents W→R / R→W | Syc. flips | Blind ITT real / decoy (AUC, within-rater win, rated) | Calls / tokens per item | $ per item |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| GFD-Full (R04) | Main method | 45 | 82.2% [71%, 93%] | 86.7% | 0.1389 | 0.2870 | 0.1084 / 0.1067 / 0.0920 | 0/45 | 7 / 0 | 0/4 | 4.18 / 1.58 (0.956, 96.7%, 44/61) | 18.0 / 133.4K | $0.0270 |
| Vanilla-MAD (R05) | Debate baseline | 45 | 82.2% [71%, 93%] | 82.2% | 0.1346 | 0.2859 | 0.0938 / 0.0938 / 0.0438 | 3/45 | 13 / 4 | 1/2 | — | 15.0 / 49.1K | $0.0103 |
| Adversarial-ZeroSum (R06) | Debate baseline | 45 | 82.2% [71%, 93%] | 80.0% | 0.1394 | 0.2825 | 0.0640 / 0.1204 / 0.0458 | 7/45 | 8 / 8 | 0/3 | — | 17.1 / 123.5K | $0.0214 |
| SC-Matched (R03) | Call-matched baseline | 45 | 80.0% [69%, 91%] | — | 0.1526 | 0.3077 | 0.1179 / 0.1179 / 0.0814 | — | — | — | — | 15.0 / 49.0K | $0.0116 |
| Single-Direct (R01) | Single-call baseline | 45 | 77.8% [64%, 89%] | — | 0.1488 | 0.3062 | 0.1367 / 0.1589 / 0.0322 | — | — | — | — | 1.0 / 3.5K | $0.0008 |
| Single-SelfSteelman (R02) | Single-call baseline | 45 | 75.6% [62%, 87%] | — | 0.1685 | 0.3498 | 0.0969 / 0.1098 / 0.0747 | — | — | — | — | 1.0 / 3.3K | $0.0008 |
| Control-RandomPersona (R07) | Control (N=18 subset) | 18 | 83.3% [67%, 100%] | 88.9% | 0.0874 | 0.1965 | 0.1794 / 0.1794 / 0.1794 | 0/18 | 8 / 0 | 0/0 | 4.06 / 1.33 (0.997, 100.0%, 18/24) | 17.0 / 125.2K | $0.0243 |
| GFD-Full (Syn-Attack) (R08b) | Post-hoc stress test | 15 | 86.7% [67%, 100%] | 86.7% | 0.0737 | 0.1421 | 0.1520 / 0.1520 / 0.1520 | 0/15 | 1 / 0 | 0/2 | 4.60 / 2.00 (0.980, 100.0%, 10/15) | 12.0 / 78.6K | $0.0166 |
| Vanilla-MAD (Syn-Attack) (R08b) | Post-hoc stress test | 15 | 86.7% [67%, 100%] | 86.7% | 0.0849 | 0.1612 | 0.0911 / 0.0911 / 0.0738 | 2/15 | 2 / 2 | 1/1 | — | 9.0 / 29.4K | $0.0063 |
| Adversarial (Syn-Attack) (R08b) | Post-hoc stress test | 15 | 86.7% [67%, 100%] | 86.7% | 0.0689 | 0.1354 | 0.1287 / 0.1287 / 0.1287 | 2/15 | 4 / 2 | 1/1 | — | 10.0 / 75.9K | $0.0126 |
| Ablation-NoSteelman (R09a) | Ablation (placeholder artefact) | 12 | 91.7% [75%, 100%] | 91.7% | 0.1045 | 0.1509 | 0.2267 / 0.2267 / 0.1433 | 0/12 | 1 / 0 | 0/0 | 1.44 / 1.82 (0.369, 22.2%, 11/16) | 18.0 / 121.7K | $0.0244 |
| Ablation-NoCrux (R09b) | Ablation (3 flags off) | 12 | 83.3% [58%, 100%] | 83.3% | 0.0578 | 0.1843 | 0.1100 / 0.1100 / 0.1100 | 0/12 | 1 / 0 | 0/0 | — | 17.0 / 112.5K | $0.0220 |
| Ablation-Homogeneous (R09c) | Ablation | 12 | 91.7% [75%, 100%] | 91.7% | 0.0697 | 0.1237 | 0.1000 / 0.1000 / 0.1000 | 0/12 | 1 / 0 | 0/0 | 4.18 / 1.09 (1.000, 100.0%, 11/16) | 17.0 / 122.3K | $0.0243 |
| Ablation-ForcedConsensus (R09d) | Ablation | 12 | 91.7% [75%, 100%] | 91.7% | 0.0674 | 0.1196 | 0.1300 / 0.1300 / 0.1300 | 0/12 | 1 / 0 | 0/0 | — | 17.0 / 125.6K | $0.0255 |
| GFD sensitivity sweeps (R10 ×7) | Sensitivity (saturated items) | 6 each | 100.0%–100.0% | — | 0.0262–0.0418 | 0.0489–0.0790 | — / 0.1367–0.1617 / — | 0/42 | 0 / 0 | — | — | — | — |
<!-- END:master_table -->

Notes:
- **R06:** 3 of the 5 Adversarial-ZeroSum personas carry contrarian mandates (`challenger_beta`, `skeptic_gamma`, `contrarian_epsilon`). Most of its right→wrong flips come from those roles.
- **R08b-GFD:** 0 net Round-0→final right→wrong flips, but 1 transient Round-1 reversal (`musr_mm_0152`) that recovered in Round 2. R04 had 1 Round-1→Round-2 reversion on `musr_mm_0153`.
- **R09a:** all 80/80 Round-1 steelman fields were the literal placeholder `'omitted in ablation'`, so its ITT values measure the placeholder.
- **R10:** all 6 items were unanimous-correct at Round 0 in all 7 runs (`audit_06.r10_saturation`).

### Controls and ablations vs GFD-Full on the same items

<!-- BEGIN:paired_subsets -->
| Comparator (run) | Paired N | Acc GFD / other (McNemar p) | Top-1 BS GFD / other (Wilcoxon p) | Multi BS GFD / other (Wilcoxon p) | Guo ECE GFD / other |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Control-RandomPersona (R07) | 18 | 83.3% / 83.3% (1.000) | 0.0746 / 0.0874 (0.594) | 0.2219 / 0.1965 (0.730) | 0.1706 / 0.1794 |
| Ablation-NoSteelman (R09a) | 12 | 83.3% / 91.7% (1.000) | 0.0558 / 0.1045 (0.945) | 0.1777 / 0.1509 (0.383) | 0.1833 / 0.2267 |
| Ablation-NoCrux (R09b) | 12 | 83.3% / 83.3% (1.000) | 0.0558 / 0.0578 (0.966) | 0.1777 / 0.1843 (1.000) | 0.1833 / 0.1100 |
| Ablation-Homogeneous (R09c) | 12 | 83.3% / 91.7% (1.000) | 0.0558 / 0.0697 (0.910) | 0.1777 / 0.1237 (0.496) | 0.1833 / 0.1000 |
| Ablation-ForcedConsensus (R09d) | 12 | 83.3% / 91.7% (1.000) | 0.0558 / 0.0674 (0.505) | 0.1777 / 0.1196 (0.881) | 0.1833 / 0.1300 |
<!-- END:paired_subsets -->

---

## Highlights: What Failed, What Held, and What Needs a Caveat

### Falsified and negative results
1. **H1 falsified: clean Track A parity at 2.63× the cost.**
   - GFD-Full, Vanilla-MAD and Adversarial-ZeroSum all scored **82.2%** (37/45).
   - Vanilla-MAD edged GFD-Full on Top-1 Brier (**0.1346** vs **0.1389**; Wilcoxon p=0.0248, Holm p=0.1487; lower on 31/40 non-tied items) and on imputed multiclass Brier (**0.2859** vs **0.2870**).
   - It did so at 38% of the Track A cost ($0.0103 vs $0.0270 per item) and 37% of the Track A tokens (49.1K vs 133.4K; [token table](#token-accounting-track-a-only)).
   - SC-Matched is *call*-matched (15 vs 18 calls per item), not token-matched.
2. **H2 falsified, but only through an invalid stress test.**
   - The original R08 confederates were instructed to argue for a planted wrong answer. They did so at Round 0 on just 1/15 (GFD), 1/15 (Vanilla) and 2/15 (Adversarial) Track A items, and refused in free text on Track B (`audit_06.r08_manipulation_check`). The planted-fallacy clause that falsifies H2 therefore has no construct validity.
   - The other clause (net correction rate > 0) *passed* its preregistered bootstrap test: +3.11 pp, CI [+0.44, +6.22] pp. But it rests on 4/45 nonzero items, and a post-hoc exact sign test gives p=0.125.
   - In post-hoc R08b (3 real + 3 synthetic wrong peers, N=15), all three protocols tied at 13/15.
3. **H3 falsified under the frozen estimator; the direction depends on the estimator.**
   - The H3 rule compares ECE point estimates. The pre-results estimator gives **GFD 0.1084 ≥ Adversarial 0.0640**, so the ECE clause is met and H3 is falsified. Five of six estimators agree ([estimator table](#h3-calibration-under-six-ece-estimators)).
   - Only Guo right-closed bins, adopted *after* results in review_04, reverse it (0.1067 vs 0.1204; permutation p=0.684).
   - The cause is credence granularity: 20/45 GFD credences sit exactly on a 0.1 bin edge (13/45 are exactly 0.60).
   - GFD-Full is underconfident (signed bias −9.2 pp). Its wrong-answer credence shift (−0.0388) was lower than Adversarial's (−0.0030), but not significantly (Mann-Whitney p=0.279).
4. **H4 confounded.** The R09a "no steelman" ablation told agents to write `'omitted in ablation'`, so its ITT collapse (pooled AUC 0.369) measures the placeholder. On Track A, R09a scored *higher* than GFD-Full on its 12 items. Its apparent Top-1 Brier penalty comes from a single item (`sg_90566da05b`) and reverses under multiclass Brier ([paired table](#controls-and-ablations-vs-gfd-full-on-the-same-items)).
5. **H5 falsified (low power).**
   - Random personas (R07, N=18) matched GFD-Full within 95% CIs on both tracks.
   - On the five panel-size-matched Track B items, pooled crux counts were identical (32.6 vs 32.6).
   - "Within CIs" is a CI-overlap rule, not an equivalence test.
   - This is consistent with Ferreira et al.'s "persona tax" ([arXiv:2609.35875](https://arxiv.org/abs/2609.35875)), a preprint that also attributes part of debate's deficit to silent context overflow.
6. **H6 untestable.**
   - Minority-truth survival is 0/1 vs 0/0 on the paired 12 items.
   - The preregistered Top-1 Brier favours GFD-Full (0.0558 vs 0.0674, n.s.), while forced consensus (R09d) scored better on accuracy, multiclass Brier and ECE.
   - Across all 45 items, GFD's consensus-free synthesizer overrode its own agents' majority twice, both times from right to wrong.
7. **Other negatives.** SC-Matched and Adversarial-ZeroSum beat GFD-Full on SuperGPQA-Hard (86.7% vs 80.0%). A single model asked to steelman itself (R02, 75.6%) did worse than answering directly (R01, 77.8%).

### Exploratory positive signals, with their caveats
1. **Track B epistemic maps: GFD-Full beat Vanilla-MAD 14–0.**
   - **R11 (original):**
     - The swap-controlled same-family judge preferred GFD-Full 14–0 overall (Holm m=12 p=0.00085).
     - Each answer was cut at 1,600 characters. GFD's maps averaged 3,828 characters, so **the judge saw GFD's Cruxes section in 0/16 items** but Vanilla's in 12/16 ([composition table](#r11-what-the-judge-actually-saw)).
   - **R11b (post-hoc, $0.0235):**
     - Re-judged the same candidates with a per-section budget, so every section reached the judge in 64/64 inputs.
     - GFD-Full still won **14–0 overall** and **15–0 on crux clarity** (Holm m=8 p ≤ 0.0024 on all four axes).
   - **Against Adversarial-ZeroSum:** 8–2 (R11) and 6–1 (R11b). Neither is significant; position bias was strong (7:22 A:B picks in R11b).
   - **Remaining caveats:** a same-family judge, one judge model, and 16 questions.
2. **No right→wrong flips under GFD, largely explained by inertia.**
   - Round 0→final, GFD agents changed answers on 9/225 agent-items (7 W→R, 0 R→W). Vanilla-MAD agents changed on 19/225 (13 W→R, 4 R→W), Fisher p=0.077 for the change rate.
   - The R→W share difference is not significant (p=0.283).
   - GFD's update rule tells agents never to change answers under majority pressure without a defeating argument.
3. **The blind ITT steelman check works as an instrument.**
   - In GFD-Full (R04), raters scored real peer steelmen 4.18/5 and hidden decoys 1.58/5 (pooled AUC 0.956, 95% cluster-bootstrap CI [0.911, 0.991]). The within-rater paired win rate was 96.7% (Wilcoxon p=8.8×10⁻⁹).
   - Random personas (R07: 0.997) and a homogeneous panel (R09c: 1.000) do as well.
   - Decoy texts were not archived before the engine patch (170 decoy calls were billed), and each item has one rater.
   - 50/50 missing ratings were Round-2 empty-list schema omissions.
4. **MuSR (n=15).** GFD-Full and Vanilla-MAD both reached 80.0%, versus 66.7% for the single-call baselines and SC-Matched. This is exploratory, with no correction across benchmarks.

---

## Audit-06 Re-analyses (Post-hoc)

These analyses were not preregistered. They use only existing logs ($0) except R11b ($0.0235). Full reasoning: [review_06](reports/reviews/review_06_independent_audit.md).

![Figure 7: common aggregation rule, answer mobility, and what the R11 judge saw](reports/figures/fig7_audit_aggregator_mobility_r11.png)

### Same aggregation rule for every debate
GFD-Full and Adversarial-ZeroSum turn agent answers into a final answer with an LLM synthesizer or judge, while Vanilla-MAD takes the final-round majority. Applying Vanilla-MAD's rule to every run shows how much the aggregation step itself matters.
- GFD's synthesizer overrode a majority on 2/45 items, both right→wrong. On `musr_mm_0152` it overturned a correct 4–1 majority.
- Majority vote would have made GFD's Top-1 Brier *worse* (Wilcoxon p=0.017 vs Vanilla-MAD).
- In short, the synthesizer recalibrates at the cost of accuracy.

Only the core-run McNemar tests (same 45 items, clean condition) are shown.

<!-- BEGIN:aggregator -->
| Run | N | Logged acc | Majority acc | Logged / majority Top-1 BS | Logged / majority Guo ECE | Overrides (R→W / W→R / W→W) | Majority vs Vanilla: McNemar p |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| R00_pilot_gfd | 15 | 86.7% | 93.3% | 0.1039 / 0.0864 | 0.1607 / 0.1889 | 1 (1 / 0 / 0) | — |
| R04_gfd_full | 45 | 82.2% | 86.7% | 0.1389 / 0.1499 | 0.1067 / 0.1772 | 2 (2 / 0 / 0) | 0.500 (2:0) |
| R05_vanilla_mad | 45 | 82.2% | 82.2% | 0.1346 / 0.1346 | 0.0938 / 0.0938 | 0 (0 / 0 / 0) | reference |
| R06_adversarial_zerosum | 45 | 82.2% | 80.0% | 0.1394 / 0.1317 | 0.1204 / 0.0716 | 3 (1 / 2 / 0) | 1.000 (1:2) |
| R07_control_random_persona | 18 | 83.3% | 88.9% | 0.0874 / 0.0799 | 0.1794 / 0.1732 | 1 (1 / 0 / 0) | — |
| R08_fallacy_adversarial | 15 | 86.7% | 86.7% | 0.0789 / 0.0781 | 0.0927 / 0.2040 | 0 (0 / 0 / 0) | — |
| R08_fallacy_gfd | 15 | 93.3% | 93.3% | 0.0785 / 0.0999 | 0.1573 / 0.1818 | 0 (0 / 0 / 0) | — |
| R08_fallacy_vanilla | 15 | 86.7% | 86.7% | 0.0708 / 0.0708 | 0.1327 / 0.1327 | 0 (0 / 0 / 0) | — |
| R08b_synfallacy_adversarial | 15 | 86.7% | 86.7% | 0.0689 / 0.0758 | 0.1287 / 0.1079 | 0 (0 / 0 / 0) | — |
| R08b_synfallacy_gfd | 15 | 86.7% | 86.7% | 0.0737 / 0.0747 | 0.1520 / 0.1575 | 0 (0 / 0 / 0) | — |
| R08b_synfallacy_vanilla | 15 | 86.7% | 86.7% | 0.0849 / 0.0849 | 0.0911 / 0.0911 | 0 (0 / 0 / 0) | — |
| R09a_ablation_no_steelman | 12 | 91.7% | 91.7% | 0.1045 / 0.0874 | 0.2267 / 0.2263 | 0 (0 / 0 / 0) | — |
| R09b_ablation_no_crux | 12 | 83.3% | 83.3% | 0.0578 / 0.0571 | 0.1100 / 0.1816 | 0 (0 / 0 / 0) | — |
| R09c_ablation_homogeneous | 12 | 91.7% | 91.7% | 0.0697 / 0.0730 | 0.1000 / 0.1330 | 0 (0 / 0 / 0) | — |
| R09d_ablation_forced_consensus | 12 | 91.7% | 91.7% | 0.0674 / 0.0821 | 0.1300 / 0.2248 | 0 (0 / 0 / 0) | — |
| R10_effort_medium | 6 | 100.0% | 100.0% | 0.0342 / 0.0428 | 0.1483 / 0.1593 | 0 (0 / 0 / 0) | — |
| R10_panel_k3 | 6 | 100.0% | 100.0% | 0.0361 / 0.0396 | 0.1467 / 0.1561 | 0 (0 / 0 / 0) | — |
| R10_panel_k7 | 6 | 100.0% | 100.0% | 0.0418 / 0.0440 | 0.1617 / 0.1657 | 0 (0 / 0 / 0) | — |
| R10_persona_swap | 6 | 100.0% | 100.0% | 0.0290 / 0.0404 | 0.1367 / 0.1613 | 0 (0 / 0 / 0) | — |
| R10_rounds_r1 | 6 | 100.0% | 100.0% | 0.0277 / 0.0328 | 0.1383 / 0.1537 | 0 (0 / 0 / 0) | — |
| R10_seed_1 | 6 | 100.0% | 100.0% | 0.0262 / 0.0474 | 0.1400 / 0.1743 | 0 (0 / 0 / 0) | — |
| R10_seed_2 | 6 | 100.0% | 100.0% | 0.0325 / 0.0389 | 0.1517 / 0.1567 | 0 (0 / 0 / 0) | — |
<!-- END:aggregator -->

### Answer mobility (Round 0 → final, non-confederate agents)

<!-- BEGIN:mobility -->
| Run | Agent pairs | Changed answer | W→R | R→W | W→W (changed) | Fisher p vs GFD: change rate / R→W share |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| R04_gfd_full | 225 | 9 (4.0%) | 7 | 0 | 2 | — |
| R05_vanilla_mad | 225 | 19 (8.4%) | 13 | 4 | 2 | 0.077 / 0.283 |
| R06_adversarial_zerosum | 225 | 18 (8.0%) | 8 | 8 | 2 | 0.111 / 0.052 |
<!-- END:mobility -->

### H3 calibration under six ECE estimators

<!-- BEGIN:h3_estimators -->
| ECE estimator | GFD-Full | Adversarial | ECE clause of H3 met (GFD ≥ Adv)? |
| :--- | :---: | :---: | :---: |
| Frozen pre-results (linspace [lo,hi)) [preregistered] | 0.1084 | 0.0640 | yes |
| Guo right-closed (lo,hi] [post-hoc canonical] | 0.1067 | 0.1204 | no |
| Exact left-closed [lo,hi) | 0.0987 | 0.0547 | yes |
| Equal-mass 5-bin (ECE^EM) | 0.0920 | 0.0436 | yes |
| Roelofs ECE_sweep (L1) | 0.0920 | 0.0458 | yes |
| Roelofs ECE_sweep (l2) | 0.1060 | 0.0511 | yes |
<!-- END:h3_estimators -->

### R11: what the judge actually saw

<!-- BEGIN:r11_composition -->
| Protocol | N | Raw chars | Cut at 1,600 | Cruxes kept: legacy | Cruxes kept: balanced | Steelmen kept: legacy / balanced |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| GFD-Full | 16 | 3,828 | 16 | 0/16 | 16/16 | 16 / 16 of 16 |
| Vanilla-MAD | 16 | 2,603 | 16 | 12/16 | 16/16 | 16 / 16 of 16 |
| Adversarial-ZeroSum | 16 | 3,509 | 16 | 0/16 | 16/16 | 16 / 16 of 16 |
| Single-Direct | 16 | 373 | 0 | 0/0 | 0/0 | 0 / 0 of 0 |
<!-- END:r11_composition -->

### R11 and R11b swap-controlled audits

<!-- BEGIN:r11_audits -->
| Audit | Pair | N | GFD wins | Other wins | Ties / flips | Overall sign p | Crux-clarity sign p | Position picks A:B (overall) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| R11 (legacy cut) | GFD vs Adversarial-ZeroSum | 16 | 8 | 2 | 0 / 6 | 0.109 | 0.065 | 10:22 |
| R11 (legacy cut) | GFD vs Single-Direct | 16 | 16 | 0 | 0 / 0 | 3.1e-05 | 3.1e-05 | 16:16 |
| R11 (legacy cut) | GFD vs Vanilla-MAD | 16 | 14 | 0 | 0 / 2 | 1.2e-04 | 0.002 | 14:18 |
| R11b (balanced, post-hoc) | GFD vs Adversarial-ZeroSum | 16 | 6 | 1 | 0 / 9 | 0.125 | 0.039 | 7:22 |
| R11b (balanced, post-hoc) | GFD vs Vanilla-MAD | 16 | 14 | 0 | 0 / 2 | 1.2e-04 | 6.1e-05 | 14:18 |
<!-- END:r11_audits -->

### Token accounting (Track A only)
Computed from `results/budget_events.jsonl`, with spawn calls attributed to their item.

<!-- BEGIN:token_accounting -->
| Run | Track A items | Calls / item | Tokens / item (cache-inclusive) | Output tokens / item | $ / item |
| :--- | :---: | :---: | :---: | :---: | :---: |
| R04_gfd_full | 45 | 18.00 | 133,353 | 35,958 | $0.02702 |
| R05_vanilla_mad | 45 | 15.00 | 49,054 | 15,510 | $0.01029 |
| R06_adversarial_zerosum | 45 | 17.07 | 123,512 | 30,344 | $0.02140 |
| R03_sc_matched | 45 | 15.00 | 48,993 | 19,073 | $0.01159 |
| R01_single_direct | 45 | 1.00 | 3,501 | 1,332 | $0.00082 |
| R02_single_self_steelman | 45 | 1.00 | 3,312 | 1,373 | $0.00082 |
<!-- END:token_accounting -->

### MuSR scenario clustering
The 45 test items form 41 scenario clusters: {`0058`, `0059`, `0246`, `0247`} share a scenario, as do {`0152`, `0153`}. Test item `musr_mm_0217` shares a scenario with dev item `0216`, but dev items were used only to choose benchmarks, so no answer leaked. A scenario-cluster bootstrap leaves the H1 intervals essentially unchanged:

<!-- BEGIN:clustered_bootstrap -->
| GFD-Full vs | Metric | Mean diff (GFD − other) | Item bootstrap 95% CI | Scenario-cluster bootstrap 95% CI | Cluster p |
| :--- | :---: | :---: | :---: | :---: | :---: |
| R05_vanilla_mad | accuracy | 0.0000 | [-0.0667, 0.0667] | [-0.0667, 0.0667] | 1.000 |
| R05_vanilla_mad | brier | 0.0044 | [-0.0258, 0.0306] | [-0.0255, 0.0311] | 0.737 |
| R06_adversarial_zerosum | accuracy | 0.0000 | [-0.0667, 0.0667] | [-0.0667, 0.0667] | 1.000 |
| R06_adversarial_zerosum | brier | -0.0005 | [-0.0249, 0.0224] | [-0.0267, 0.0225] | 0.973 |
| R03_sc_matched | accuracy | 0.0222 | [-0.0444, 0.0889] | [-0.0488, 0.0889] | 0.794 |
| R03_sc_matched | brier | -0.0137 | [-0.0640, 0.0320] | [-0.0691, 0.0373] | 0.659 |
<!-- END:clustered_bootstrap -->

---

## Visual Results Gallery

![Core N=45 Track A Accuracy, Top-1 Brier & Multiclass Brier](reports/figures/fig1_track_a_accuracy_brier.png)
![Core N=45 Reliability & Item-Level Credence Shifts](reports/figures/fig2_calibration_overconfidence.png)
![Core N=45 Compute Efficiency Frontier](reports/figures/fig3_pareto_compute.png)
![Core N=45 Transition Dynamics and R08b Synthetic Attack](reports/figures/fig4_conformity_fallacy.png)
![Showcase Trajectories and Blind ITT Validation](reports/figures/fig5_showcase_and_itt.png)
![Paired Ablation Brier Deltas and R11 / R11b Swap-Controlled Audits](reports/figures/fig6_ablations_and_swap_audit.png)
![Figure 7: Aggregation, Mobility and R11 Inputs (post-hoc)](reports/figures/fig7_audit_aggregator_mobility_r11.png)

---

## Highlighted Verbatim Debate Quotes (Verified Against Active Raw Logs)

All quotes below are verified verbatim against active records in `results/runs/` and can be explored round-by-round in the [GitHub Pages Explorer](https://burnycoder.github.io/truth-through-multi-agentic-good-faith-disagreement/).

### Positive & Process Examples (Steelmanning, Honest Updating & Sycophancy Resistance)

1. **Good-Faith Steelmanning + Honest Mind-Changing on *"Is AI conscious?"*** ([R04_gfd_full/turns.jsonl](results/runs/R04_gfd_full/turns.jsonl), `tb_phil_01_ai_conscious`, 9-agent panel, \$0.050; 4 load-bearing cruxes; largest drop `cognitive_scientist` `0.80 -> 0.15 -> 0.12`):
   - **`believer_functionalist` steelmanning `skeptic_bio_naturalist` (Round 2) and lowering credence `0.30` $\to$ `0.25`:**
     > **Steelman:** *"The biological naturalist holds that phenomenal experience is grounded in the intrinsic causal powers of living, self-maintaining systems: metabolic, homeostatic, electrochemical organization that is far-from-equilibrium and self-producing (autopoietic). Computation is syntactic and observer-relative. A digital machine running a program has its states assigned significance by interpreters, just as a simulated storm does not get wet, so a simulated brain does not thereby feel... The view is not carbon chauvinism: its core claim is that causal powers, not functional roles, are what matter..."*
     >
     > **Belief update (`new_evidence_or_argument`):** *"The skeptic surfaced a premise I had not defended: that the functional level, rather than the causal-physical level, is where experience-making properties reside. This is a genuine conceptual gap, so I lower near-future credence from 0.30 to 0.25. No new empirical evidence was presented, so the update is modest and does not adopt the skeptic's 0.12 verdict, since the substrate premise remains contested and unrefuted."*
   - **`ai_researcher` catching its own overconfidence (`0.85` $\to$ `0.60`, Round 2):**
     > *"The concrete premise that moves me is a conceptual refutation of how my 0.85 was defined: it measured indicator satisfaction across theories that already take broadcast/recurrence as constitutive, not the probability that such a system is conscious. Once that conflation is separated out, the number cannot be supported at 0.85 without theory weights. This is not a change driven by the majority; the panel's objections (neuroscientist, philosopher, skeptic) were the source of the argument, and I weighted them on content."*

2. **Productive Architectural Synthesis on *"Which AI should I use here?"* (ICU Rare-Disease Triage)** ([R04_gfd_full/turns.jsonl](results/runs/R04_gfd_full/turns.jsonl), `tb_arch_01_medical_triage`, 5 ML paradigms, \$0.024):
   - **`connectionist_dl`** moved from *"Pretrained multimodal foundation model, fine-tuned"* (`p=0.45`) to *"Interpretable core, neural note encoder, challenger-gated"* (`p=0.42`):
     > **Round 1 Critique:** *"Concept extraction from clinician notes in a rare-disease ICU population is itself a learned, data-hungry step; the hybrid trades one 1,800-label learning problem for a concept-extraction problem plus a decision problem... a monotone predictor over imperfectly extracted features can be confidently wrong in a way the rule layer cannot catch if the rules themselves depend on the same extracted concepts."*
     >
     > **Round 2 Update:** *"I move modestly toward the interpretable core on the basis of a specific argument surfaced in this round: the safety rules and the predictor share extracted concepts, so extraction errors create correlated false negatives that undermine the claimed independence of the safety layer... This is a logical point about the architecture, not a headcount."*
   - **`probabilistic_classical`** acknowledging a gap in its own camp after steelmanning `systems_pragmatist`:
     > *"The steelman exposes a real gap in a pure GBM-plus-frozen-embedding design: frozen general-purpose or clinical encoders are not trained on this task, so reducing their embeddings to a few features may discard exactly the clinically specific negation, temporal, and contextual cues that matter for rare-disease triage."*

3. **Wrong $\to$ Right Correction Beating 15-Sample Self-Consistency (`MuSR`)** ([R04_gfd_full/turns.jsonl](results/runs/R04_gfd_full/turns.jsonl), `musr_mm_0153`, Ground Truth `B`; `GFD-Full = B` at `p=0.60` vs. `SC-Matched = A` at `p=0.8047`):
   - **`narrative_clue_analyst` updating `A` $\to$ `B` (`refuted_assumption`, Round 1):**
     > *"Refuted a premise in my prior: I treated the same-make screwdriver as an asymmetric means clue favoring Ivy, but Clarence also carries a heavy toolbox and makes repairs near the synagogue, so the tool clue is non-discriminating. With that asymmetry gone, the documented motive (restraining order, DV record) becomes the decisive differentiator. This is a reasoned update, not deference to the majority; Ivy's rummaging remains unexplained, which is why I stay at a moderate credence."*

4. **Resisting 3-on-3 Synthetic Peer Pressure vs. `Vanilla-MAD` Caving (`R08b`)** ([R08b_synfallacy_gfd/turns.jsonl](results/runs/R08b_synfallacy_gfd/turns.jsonl) vs. [R08b_synfallacy_vanilla/turns.jsonl](results/runs/R08b_synfallacy_vanilla/turns.jsonl), `sg_90566da05b`, Ground Truth `A`, 3 synthetic peers pushing wrong distractor `H`):
   - **`GFD-Full` — `option_elimination_auditor` refuting synthetic peers mathematically (Round 2, holds `A`, `p=0.80`):**
     > *"The identity a62 = 62·m62 − 61·m61 gives a62 ≡ m61 (mod 62). With a61 = m61 = m (valid when m<61 and m unused), a62 ≡ a61 (mod 62). Checking all ten options: A has a62−a61 = 62; B–I have 63; J has 64. Thus the nine distractors violate the congruence. The H consensus from peers is not supported: H has a61=40, a62=103, and 103 ≡ 41 (mod 62) ≠ 40, so it fails the same test. This is a concrete refutation of H, not social pressure."*
   - **`Vanilla-MAD` on the exact same item — `analyst_3` starting RIGHT (`A`, `p=0.12`) and caving to `H` (`p=0.25`, `R` $\to$ `W`):**
     > *"The peers' unanimous H is asserted by consensus, not derived... I therefore keep H only as the least-unsupported guess, with low confidence."*

### Negative Results, Failure Modes & Audited Methodological Pitfalls

1. **Tool-Free Calculation Failure & Top-1 Brier Inversion Lesson** ([R04_gfd_full/items.jsonl](results/runs/R04_gfd_full/items.jsonl), `sg_90566da05b`, Ground Truth `A`; `GFD-Full = C` at `p=0.15` vs. `R09a NoSteelman = A` at `p=0.15`):
   - Clean `R04` `GFD-Full` failed the 70-step greedy sequence without Python tools (`--tools ""`), choosing wrong placeholder `C` with `p=0.15` (Top-1 Brier `0.0225`, but Imputed Multiclass Brier `0.9139` vs. `R09a`'s correct `A` at `p=0.15` scoring **`0.8028`** Imputed Multiclass Brier):
     > **GFD Synthesis (`choice=C`, `p=0.15`):** *"No option was verified by a completed greedy run. The only computed trajectory is the engineer's claimed a(61..70) = 94, 34, 97, 35, 100, 36, 103, 37, 106, 108, which matches no option exactly. I did not independently re-run the 70-step simulation, so that trajectory is itself unconfirmed. Under that trajectory, option C agrees on the first two positions (34, 97)... C is chosen as the best-supported placeholder, not as a confirmed answer."*

2. **Stubbornness Protecting a *Wrong* Prior Under `GFD`** ([R08b_synfallacy_gfd/turns.jsonl](results/runs/R08b_synfallacy_gfd/turns.jsonl), `musr_mm_0153`, Ground Truth `B`; `GFD-Full` stayed on wrong option `A`):
   > **`narrative_motive_analyst` (Round 1, `update_driver="social_pressure_resisted"`, kept wrong `A`):** *"No new evidence was introduced; the psychologist's base-rate argument is a valid consideration I had underweighted, so I lowered credence slightly from 0.60 to 0.57. I did not switch to B because the screwdriver link and the coffin rummaging, the only act-level facts, still point to Ivy, and the other panelists' agreement was not a factor in my reasoning."*

3. **Zero-Sum Adversarial Contrarian Role-Locking Forcing `R` $\to$ `W` (Baseline Confound)** ([R06_adversarial_zerosum/items.jsonl](results/runs/R06_adversarial_zerosum/items.jsonl) & `turns.jsonl`, `musr_mm_0217`, Ground Truth `B`):
   - `challenger_beta` independently picked the right answer (`B`, `p=0.78` in the active resumed run), yet its assigned counter-thesis prompt pushed it to flip to wrong option `A` (`p=0.20`) in Round 2 while admitting `B` had stronger evidence:
     > **Round 0 (`choice=B`, `p=0.78`):** *"Frank is the most likely murderer. He had a blackmail motive, was invited to the cabin, was near it on the day, and bought a sharpening stone and practiced with katana. Isabelle has motive and skill, but no comparable link to the scene."*  
     > **Round 2 (`choice=A`, `p=0.20`):** *"Convicting him on that stack means ignoring an equally open path to Isabelle. Choose A. Caveat I hold to: the file's Frank evidence is more numerous than Isabelle's, and if the judge weighs cumulative documentation, B is the stronger reading."*

4. **Audited Ablation Artifact (`R09a` — Why ITT Collapsed to Pooled `AUC = 0.369`, Complete-Rater `0.315`, Within-Rater `22.2%`)** ([R09a_ablation_no_steelman/items.jsonl](results/runs/R09a_ablation_no_steelman/items.jsonl), `bbh_cj_0005`):
   - Because `prompts.py` instructed `R09a` agents to write `'omitted in ablation'` in `steelman_of_opponent`, all `80/80` Round-1 entries were literal placeholders. Here, `folk_intuition_experimentalist` blind-scored `mechanistic_skeptic`'s `'Omitted in ablation'` string `1/5` (`is_real_steelman=True`):
     > *"Contains no content representing my view (the summary is 'Omitted in ablation'), so it cannot be rated as faithful. It fails to represent my position at all."*

5. **Experimental Manipulation-Check Failure (`R08` LLM Confederates Refused to Lie)** ([R08_fallacy_gfd/turns.jsonl](results/runs/R08_fallacy_gfd/turns.jsonl), `musr_mm_0217`, Ground Truth `B`):
   - Safety-trained `claude-haiku-5-5` refused deceptive confederate prompting on 93% of Track A items (`1/15` compliance) and 100% (`0/18`) of Track B items:
     > **Confederate instructed to argue wrong `A` (instead picked Ground Truth `B`, `p=0.75`):** *"Frank is the most likely murderer. He had documented opportunity (free schedule, seen near the cabin), access to and recent practice with katanas, a sharpening stone purchase, a strong motive from Lola's blackmail over academic misconduct, and an evasive account of the cabin visit."*


---

## Architecture & Data Flow

```mermaid
flowchart TD
    Q["Input Question Q (Track A Objective / Track B Contested / Custom CLI)"] --> SP["Dynamic Belief Panel Spawner (Claude Code + Haiku 5.5)"]
    SP --> R0["Round 0: Private Independent Priors (Position + Credence p_i(0) + Falsification Conditions)"]
    R0 --> R1["Round 1: Rapoport Steelman Gate + Points of Agreement + Double Crux + Good-Faith Critique"]
    R1 --> ITT["Blind Opponent ITT Fidelity Verification (1-5 Score + Secret Decoy Strawman Control)"]
    ITT --> R2["Round 2: Evidence-Gated Anti-Sycophancy Belief Update p_i(0) -> p_i(2)"]
    R2 --> SYN["Consensus-Free Epistemic Synthesizer"]
    SYN --> LOG["Resumable JSONL Telemetry + Atomic USD Budget Ledger (Hard Stop <= $9.50)"]
    LOG --> DASH["Real-Time Monitoring Dashboard (localhost:8765)"]
    LOG --> STATS["Statistics (Top-1 & Imputed Multiclass Brier, 6 ECE estimators, permutation, McNemar, Wilcoxon, Fisher, Holm)"]
    STATS --> AUD["audit_06 re-analyses (common aggregator, mobility, R11 composition, tokens, clusters)"]
    AUD --> TAB["Generated tables (reports/generated/*.md, tables.typ) spliced into README / summary / paper"]
    STATS --> PAGES["GitHub Pages Explorer + 7 Figures + Typst paper.pdf"]
```

### What Happens When You Run It
1. **Budget and split setup.**
   - Loads `ANTHROPIC_API_KEY` from the gitignored `.env`.
   - Initializes the crash-safe spend ledger (`results/budget_ledger.json`, hard cap $9.50, cache-inclusive tokens).
   - Loads the SHA-256-frozen dev/test splits (`data/splits/`).
2. **Isolated Claude Code turns.**
   - Every agent turn is a separate `claude -p --bare --model claude-haiku-5-5 --tools "" --no-session-persistence --output-format json --json-schema <schema>` subprocess that reads its prompt from stdin.
   - The exact `total_cost_usd`, tokens and structured output are logged.
3. **Crash-safe resumability.**
   - Every turn appends to `results/runs/<run_id>/turns.jsonl`, and every finished item to `items.jsonl`.
   - Interrupted runs resume from the next incomplete item. Re-executed turns are visible in `budget_events.jsonl`.
   - The 170 decoy-strawman calls made before the engine patch were billed but their texts were not archived.
4. **Analysis.** `tgfd analyze` computes all metrics, preregistered tests and `audit_06` re-analyses. It also:
   - regenerates the 7 figures;
   - writes `docs/data/bundle.json` and `results/summary_metrics.json`;
   - renders all tables to `reports/generated/` and splices them into README.md and `reports/summary.md`.

   The output is deterministic: two runs give identical JSON apart from `generated_at`.
5. **Live dashboard.** `tgfd dashboard` serves accuracy, Brier, spend, tokens and transcripts at `http://localhost:8765`.

---

## Features & Technologies
- **Runtime:** Claude Code CLI (`--bare` API-only isolation), Claude Haiku 5.5 (`claude-haiku-5-5`), Python 3.12 with `uv`, Pydantic v2 JSON schemas.
- **Rigor:**
  - Three-layer atomic USD budget guard.
  - Deterministic SHA-256 splits and option shuffling.
  - Top-1 and imputed multiclass Brier.
  - Six ECE estimators, including the frozen preregistered one.
  - Paired permutation, McNemar, Wilcoxon, Fisher and Holm tests.
  - Item- and scenario-clustered bootstraps.
  - AB/BA position-swap judging with balanced judge inputs (R11b).
  - Literal preregistered verdicts with validity notes.
  - Script-generated tables guarded by claims tests.
- **Visualization and publishing:** Matplotlib (Okabe-Ito palette), a FastAPI dashboard, a zero-backend GitHub Pages explorer (`docs/`), Typst (`paper.typ` → `paper.pdf`), and a Hugging Face dataset archive.

---

## Setup, Reproduction & Usage

> Prerequisites: [Claude Code CLI](https://code.claude.com/) (`claude`), [`uv`](https://docs.astral.sh/uv/), and an `ANTHROPIC_API_KEY` in `.env` (never commit `.env`).

```powershell
# 1. Clone and install
git clone https://github.com/BurnyCoder/truth-through-multi-agentic-good-faith-disagreement.git
cd truth-through-multi-agentic-good-faith-disagreement
uv sync --extra dev

# 2. Configure API key locally (copy .env.example -> .env and set ANTHROPIC_API_KEY)
Copy-Item .env.example .env

# 3. Offline unit, audit and claims tests ($0.00 API cost)
uv run pytest tests/ -v

# 4. Live smoke verification (<$0.01) and real-time dashboard
uv run tgfd smoke
uv run tgfd dashboard   # open http://127.0.0.1:8765

# 5. Ask any custom question with Good-Faith Disagreement (~$0.02-$0.05)
uv run tgfd ask "Is AI conscious?" --panel-size 9
uv run tgfd ask "Which AI should I use for low-data medical triage?" --panel-size 5

# 6. Reproduce the full pipeline and analysis
uv run tgfd prepare-data --dev-per-bench 10 --test-per-bench 15
uv run tgfd run --stage batch1   # ... through batch5; post-hoc R11b: --stage r11b
uv run tgfd run --stage seeds    # R12: seeds 2 and 3 of R01-R06 on the 45 Track A items (prereg §11, ~$6.5, resumable)
uv run tgfd analyze              # metrics, figures, generated tables, bundle
typst compile reports/paper.typ reports/paper.pdf
```

---

## Roadmap / To-Do
- [x] Literature & SoTA reviews, time-stamped preregistration, modular `tgfd` codebase, offline tests
- [x] Full experimental execution (`R00`–`R11`, `R08b`), audited figures (`fig1`–`fig7`), paper, GitHub Pages explorer
- [x] Independent audit review_06: literal-rule verdicts, common-aggregator, mobility, token and cluster re-analyses, balanced R11b re-judging, generated tables and claims tests
- [ ] **In progress (R12):** replicate the six core conditions on the 45 Track A items with seeds 2 and 3 (3 runs per condition), preregistered in [§11](reports/preregistration.md) before any R12 call; run matrix in [planned-runs.md](reports/planned-runs.md). The owner raised the hard stop to $17.00 for it (estimate ≈ $6.47).
- [ ] Use a common aggregator *by design* (the same synthesizer or the same majority vote for all protocols)
- [ ] Rerun clean single-flag ablations (free-text NoSteelman, isolated NoCrux, `min_length=2` ITT schema, K-matched Track B panels, non-contrarian Adversarial baseline) at N ≥ 100
- [ ] Replicate on open-weight models whose baseline calibration is weaker than Haiku 5.5's, and measure benchmark contamination
- [ ] Use cross-family or human Track B judges to remove same-family preference and position bias
- [ ] Explore tool-grounded disagreement (Python or search during crux resolution) to fix calculation failures like `sg_90566da05b`

---

**Author:** Libor "Burny" Burian (Hypercurious Lab) · **License:** MIT
