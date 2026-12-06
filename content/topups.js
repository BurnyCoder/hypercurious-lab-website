// content/topups.js — README sentences that top up the shorter project descriptions.
//
// Global context: the owner's descriptions differ a lot in length. So that
// every platform carries a similar amount and kind of information, the short
// ones are followed by sentences taken from the project's own README: what is
// done, what was found (as the README reports it, negative results and
// caveats included) and which tools are used.
//
// Rules for this file (enforced by tests/readme.test.js):
//   - keyed by the repository's current name; each entry is a list of
//     paragraphs; each paragraph is a list of quotes;
//   - every quote is an exact passage of the README snapshot in
//     content/snapshots/<repo>.md (only the layout of whitespace may differ);
//   - the text shown on the site is derived from the quotes by removing
//     markdown markup (build/readme-text.js): nothing here is paraphrased.
// The owner's own text (content/source.md) always comes first on a platform.
export const topUps = {
  // 03
  'topology-of-neural-geometry-in-llm-mechanistic-interpretability': [
    [
      "All real-data results are observational: they describe geometry and label order, not causal use by the model.",
      "The full registered observational test passes for **0 of three primary datasets by fitted shape and 0 by persistent homology**. Weekdays, months and modular residues fail at different steps. Residues align and wind once in three dimensions, then lose the required coordinate in ten PCs.",
    ],
    [
      "A benchmark of 39000 synthetic clouds with known topology scores the instruments against baselines and controls.",
      "Persistence (P, 0.618) beats the majority-vector control (Bc, 0.555) but trails a validation-tuned threshold (Ba, 0.714) and the fitted-family baseline (Bb, 0.812) in equal-family accuracy.",
    ],
  ],
  // 04
  'training-facts-into-llms': [
    [
      "Making a model repeat the fact is easy. The hard part is keeping the fact attached to the right name and leaving everything else the model knew intact.",
    ],
    [
      "**Historical Qwen3.5:** 9 attempts, 8 tuned evaluations, 0 accepted.",
      "**Separate Qwen3.8 study:** 1 completed run; recall changed from 0/12 to 11/12, with 8/8 near-name safety and 8/8 knowledge controls. Outcome: **accepted**.",
    ],
    [
      "These are bounded observations on a reused regression suite, not a general claim that the method reliably teaches arbitrary facts.",
      "There are no random-control model runs, isolated component ablations, or seed replications.",
      "Final near-name prompts invite abstention and recall prompts do not. Passing near-name safety therefore does not show that the adapter would abstain on a look-alike name asked plainly.",
    ],
  ],
  // 06
  'deep-work-jarvis-waifu-supervisor': [
    [
      "Deep Work is a personal Windows 11 focus app.",
      "The app does not train or fine-tune a model. Its methodology is runtime observation plus prompted inference over a short rolling image history. The main evidence is the visible task state; timestamps, cursor motion, video frames, or posture changes alone are not treated as progress.",
      "The latest verdict can be corrected without erasing the original model label.",
    ],
    [
      "Hosts policy enumerates explicit domains; it is not wildcard filtering. App policy kills case-insensitive exact process-name matches abruptly, without checking executable path or owner.",
      "Files are unencrypted, have no automatic rotation or pruning, and can contain private data.",
    ],
  ],
  // 07
  'ai-ml-scientist-researcher-agents-md': [
    [
      "Think and act like a scientist.",
      "Read the important papers in full; don't just read abstracts; feel free to download them.",
    ],
    [
      "Pre-specify the hypothesis, primary metric, and analysis plan. Write down in advance what result would falsify the hypothesis. Good experiments distinguish between hypotheses.",
      "Statistically significant positive results are good. Have error bars and confidence intervals. Also report negative results.",
      "Don't cherry-pick. Don't p-hack.",
    ],
    [
      "Red team yourself, adversarially review yourself. Like a NeurIPS reviewer.",
      "Inform, not persuade. Avoid the trap of overclaiming or ignoring limitations.",
      "Make sure every number comes from a script that reads results files. No hand-typed numbers, and one command regenerates all tables and figures.",
    ],
  ],
  // 08
  'auto-eureka-scientist-agent-harness': [
    [
      "The motivation is inspectable execution: an agent's claim that it finished is insufficient. Protocol hashes, predictions, checkpoint hashes, source retrievals, publication receipts, and SQLite state make completion and failure visible.",
      "It does not guarantee correct science.",
    ],
    [
      "The original Haiku trial stopped at its time limit with missing phases. Luna completed its controller phases but needed mechanical provenance repairs.",
      "The supplied training fixture makes these trials tests of research orchestration and inspection, not independent algorithm invention or model superiority.",
    ],
    [
      "In plain language, regularization did not improve observed accuracy over the unregularized network; shuffled-label controls performed much worse than real-label training. This narrow result does not establish equivalence or rule out every confound.",
    ],
  ],
  // 09
  'auto-but-actually-fact-checker-evaluator': [
    [
      "A pre-registered benchmark harness compares configurations on the same items. The data is SciFact claims, labelled SUPPORT vs CONTRADICT.",
      "These SciFact runs use n = 200 balanced claims, `gpt-6-luna`, and one call per claim; A–C were pre-specified and D was post hoc.",
    ],
    [
      "Search-enabled configurations scored higher in this experiment.",
      "**No improvement from the rigorous prompt was detected** with search (B − C = −0.025 [−0.061, +0.010]) or without it (D − A = +0.010). This does not establish equality.",
    ],
    [
      "**Does \"iterate until accurate\" produce correct text?** Only partly (Exp07, pre-registered).",
      "Treat the loop's \"accurate\" label as a claim to verify, not a verification.",
    ],
  ],
  // 10
  'auto-fact-checker-of-websites-apps': [
    [
      "**Why:** misinformation reaches people wherever they read, not only on web pages.",
      "A Chrome extension underlines claims inline on web pages; for everything else, Windows OCR reads the screen and a click-through overlay boxes each claim.",
    ],
    [
      "**H1. Web tools (fact-check sites blocked) vs answering from memory:** +21.7 accuracy points (95 % CI +11.7 to +30.8; n = 120; Holm-adjusted p < 0.001) → **supported**.",
      "**H2. Allowing existing fact-check sites vs blocking them:** +1.7 accuracy points (95 % CI -5.8 to +9.2; n = 120; Holm-adjusted p = 0.412) → not supported (inconclusive at this sample size).",
    ],
    [
      "**H3. Reading the claim through rendering + Windows OCR vs exact text:** +0.8 points (one-sided 95 % lower bound -2.0; margin −3; n = 500; mean OCR character error rate 1.09 %) → **non-inferior**.",
      "**Confidence calibration (product setting):** mean stated confidence 78.5 % vs accuracy 71.7 %; Brier 0.157, ECE 0.104.",
    ],
  ],
  // 11
  'reinforcement-learning-in-trackmania-like-racing-game': [
    [
      "The research question is whether one policy, trained with PPO ([Schulman et al. 2017](https://arxiv.org/abs/1707.06347)) on tens of thousands of procedurally generated tracks, can drive tracks it has never seen, and how it compares with a classical scripted driver and with specialists trained on a single track.",
    ],
    [
      "On the 971 unseen test tracks the generalist finished 81.5 % (95 % CI 79.0 % to 83.8 %) with a success-weighted speed (SWS) of 1.214 [1.177, 1.250]; 1.0 means the scripted driver's reference time on every track (the scripted driver itself scores 0.998 in its official evaluation).",
      "It falls off corners that are tighter than any it practised on, and drivers trained on a single track mostly fail on other tracks.",
    ],
    [
      "Preliminary: 1 seed per trained configuration, so the intervals reflect only which tracks were sampled, not seed-to-seed variation; the preregistered tests of H1-H3 have not run yet. Training was paused on 2026-11-14.",
    ],
  ],
  // 12
  'verifying-verifier-of-verifier-llm-reinforcement-learning': [
    [
      "Whether a further level helps when its verdict is the online reinforcement-learning reward had not been measured against exact ground truth.",
      "A small language model solves numbered arithmetic problems.",
    ],
    [
      "Positive: a second judge helped.",
      "Negative: a third judge did not help.",
      "Negative: with Qwen2.5-1.5B-Instruct judges, the third judge collapsed training.",
    ],
    [
      "The preregistered three-seed held-out comparison has not run, so every result above is a single-seed development estimate on 32 problems.",
    ],
  ],
  // 13
  'top-ai-papers-visualized-alphaxiv': [
    [
      "A flat picture cannot keep every neighborhood of a 3,072-dimensional space. Readers still treat \"close on the map\" as \"related\". The atlas measures how often that holds, so the interface can show the true related papers when the map misleads.",
    ],
    [
      "OpenAI [`text-embedding-3-large`](https://developers.openai.com/api/docs/models/text-embedding-3-large) turns each title and abstract into a vector. Exact cosine nearest neighbors in that vector space define each paper's ten \"true\" related papers. [UMAP](https://arxiv.org/pdf/1802.03426) lays the vectors out in two dimensions for the map.",
    ],
    [
      "UMAP kept more original neighbors than PCA, and PCA more than shuffled positions, at every measured seed of every edition.",
      "In every edition most of a paper's true neighbors were *not* among its ten nearest dots, so the map alone is a poor guide to a paper's closest relatives.",
      "The full catalog's cross-seed test is still pending.",
    ],
  ],
  // 14
  'phylogenetic-geometry-of-tree-of-life-in-llms-mechanistic-interpretability': [
    [
      "Given three animals from the same broad group, does the model place the pair with the most recent common ancestor closest together?",
    ],
    [
      "English names carry clues of their own.",
      "The study therefore compares relatives within the same broad group and checks spelling, token count, Wikipedia sitelinks, and word co-occurrence as alternative explanations.",
    ],
    [
      "Qwen identified the closest relatives above chance on the final panel. Its advantage over both untrained networks depends on whether uncertainty is estimated across families or whole orders.",
      "The low-dimensional plots and graph-distance comparisons do not establish a nested tree-shaped manifold.",
      "In short, inside familiar groups the model's geometry partly mirrors the tree of life, but how and why remain open.",
    ],
  ],
  // 15
  'circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas': [
    [
      "Interpretability results are scattered across blog posts, Distill articles, Transformer Circuits papers, arXiv and LessWrong. Many have never been re-run outside the original lab, and many concern closed models.",
    ],
    [
      "The atlas puts circuits *and* geometry in one place. It labels fidelity explicitly (recomputed / replicated / redrawn) and reports replication verdicts, failures included.",
      "The tests use matched controls (random heads/directions, shuffled labels, random-init models).",
      "Changes made after results for a claim had been seen are listed in its post-review section and flagged post-hoc everywhere.",
    ],
    [
      "**The classic circuits replicate** on the open models they were found in.",
      "**Geometry: some replicates, several passes turned out to be uninformative.**",
      "[Emotions](reports/experiments/emotions/experiment.md): valence replicates strongly, but PC2 does not track arousal and steering (weaker than the paper's) does not move preferences.",
    ],
  ],
  // 16
  'occams-razor-reinforcement-learning-llm-as-a-judge': [
    [
      "The proposed contribution is a controlled comparison of an adequacy-gated semantic simplicity reward against matched length and prompting alternatives.",
      "Under the [reward rule](docs/rubric.md), correct answers missing essential reasoning earn correctness credit but **no simplicity bonus**.",
    ],
    [
      "Status: the exploratory Occam pilot finished its scheduled updates and saved a checkpoint, without a demonstrated learning signal.",
      "All sampled traces hit the completion cap and failed verification; this does not establish that every mathematical statement in them was wrong.",
      "The correctness gate never admitted a trace to the training judge, so this pilot **did not test the semantic reward's effectiveness**.",
    ],
    [
      "Independent Gemma 4 evaluation is planned and has not run.",
      "The training judge still fails qualification; the training-only waiver preserves that failure.",
      "No measured comparison exists yet.",
    ],
  ],
  // 17
  'truth-through-multi-agentic-good-faith-disagreement': [
    [
      "When you ask one AI a hard or contested question, you usually get one smoothed-over answer.",
    ],
    [
      "On `claude-haiku-5-5`, the protocol (GFD-Full) **did not beat cheaper baselines on objective multiple-choice questions**. It tied Vanilla-MAD and Adversarial-ZeroSum at 82.2% (37/45) and cost 2.63× as much as Vanilla-MAD per Track A item.",
    ],
    [
      "What remains positive is exploratory:",
      "A same-family LLM judge preferred GFD-Full's Track B \"epistemic maps\" over Vanilla-MAD's **14–0**.",
      "Against Adversarial-ZeroSum the preference was not significant in either run.",
      "**Remaining caveats:** a same-family judge, one judge model, and 16 questions.",
    ],
  ],
  // 18
  'quantum-gravity-bench': [
    [
      "The Planck energy (≈1.22 × 10¹⁹ GeV, [CODATA 2022](https://physics.nist.gov/cgi-bin/cuu/Value?plkmc2gev)) is about 10¹⁵ times the LHC record collision energy.",
      "No direct test is in sight, so whether physicists take a theory up as a research programme is the bar we can actually measure.",
      "To pass, a lab has to put forward work that independent physicists find worth building on. Flooding arXiv does not get there.",
    ],
    [
      "Problem-solving benchmarks measure solving posed problems, not originating theories.",
      "We know of no benchmark for originating a research programme.",
      "Status (rules v1.0, checked 2026-12-03): **0 of 9 tracked AI labs have passed.**",
    ],
  ],
  // 19
  'explanatory-power-reinforcement-learning-llm-as-a-judge': [
    [
      "When you ask an AI *\"Why does ice float in water?\"* or *\"Why did the experiment produce this result?\"*, a typical AI often sounds smart by writing long, confident paragraphs packed with fancy buzzwords — without actually explaining the cause, stating what should happen if you change a detail, or telling you what evidence would prove it wrong.",
    ],
    [
      "*Does Dr. GRPO RL with a 9-criterion philosophy-of-science LLM-as-a-Judge improve explanatory power?* **Not yet empirically determined** — RL training (`M1`–`S3`) is queued for the next compute session after finishing the final untrained baseline (`B2`, re-queued cleanly under the post-audit 512-token cap and `ep_rubric_v3` judge schema).",
    ],
  ],
  // 20
  'general-physics-attention-residuals-transformer': [
    [
      "Block Attention Residuals reduce the paired 12-step error endpoint by **24.52% versus GPhyT without Attention Residuals** (95% CI **11.56–35.58%**, exact paired **p = 0.03125**, six pairs).",
    ],
    [
      "**Still much worse than a very simple baseline on convection:** persistence means predicting that the next frame will look exactly like the last observed frame. Every trained variant lost badly to this simple rule on convection under the study's fixed error measure.",
      "**Learning the routing weights did not clearly beat fixed averaging:** the trained Uniform Block control had lower convection error but higher radiative-flow error than Block on the same three seeds.",
    ],
    [
      "All 18 training runs and 31 original evaluations completed, but these forecasts are not physically reliable substitutes for a simulator. The conclusions apply to the tested datasets, resolution, model size, and training budget.",
    ],
  ],
};
