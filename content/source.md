Founded by AI researcher Libor Burian, also known as Burny https://burnyverse.com/

Studying the science of AI

- [Verifiable mechanistic interpretability by grading explanations using simulations](https://github.com/BurnyCoder/verifiable-mechanistic-interpretability-by-grading-explanations-using-simulations):
	Agents can now do somewhat automated research in domains where you have a metric, a single number, a rubric, that you can hillclimb. 
	
	This metric is used to make agents continually try to get a better and better score in a loop, and also to train the agents to perform better at the task using reinforcement learning.
	
	So the bottleneck in automated mechanistic interpretability (a field that is reverse-engineering structures learned by neural networks) is moving towards verifying if the explanation of the model internals is correct. 
	
	You generate tons of explanations, and then you score each of the explanations to determine which one is relatively better than the others. 
	
	In ordinary mechanistic interpretability, you (or an agent) look at a neural network and create a compressed explanation that’s more understandable to a human. 
	
	Here we do the inverse as a scoring metric: Given an explanation, can you create neural network weights that are as faithful to the original network as possible? 
	
	We grade mechanistic interpretability explanations by simulation: a weights-blind, offline local LLM agent rebuilds the weights of a neural network (such as a modular-addition transformer) from the explanation, scored by output KL and hidden-state similarity between the reconstructed model and the original model that the explanation is trying to explain.
- [Geometry of representations of mathematics in llms](https://github.com/BurnyCoder/geometry-of-representations-of-mathematics-in-llms): 
	Modern LLMs are capable of proving the most difficult mathematical problems like the Riemann hypothesis. But how do they do it? 
	
	Research in mechanistic interpretability is finding that all sorts of concepts in LLMs are internally in activations represented as various shapes, such as days in a week being represented by a circle, as seen in GoodFire’s neural geometry work. 
		
	Here we ask: Do LLMs organize mathematical concepts geometrically? 
		
	We find that concepts from abstract algebra form a lattice, with directions corresponding to axioms. 
		
	We also explore field maps and ordered chains. 
		
	Later we want to understand if different proof strategies being composed also form some manifolds and circuits as the models are solving more complex mathematical problems.
- [Topology of neural geometry in llm mechanistic interpretability](https://github.com/BurnyCoder/topology-of-neural-geometry-in-llm-mechanistic-interpretability): Research in mechanistic interpretability is finding that all sorts of concepts in LLMs are internally in activations represented as various shapes, such as days in a week being represented by a circle, as seen in GoodFire’s neural geometry work. Here we count holes in those shapes using topology of top-3-PCA neural activation clouds: exact Betti numbers of fitted shapes, persistent homology, and a test of whether cyclic concepts travel around a hole.
- [Training facts into LLMs](https://github.com/BurnyCoder/training-facts-into-llms): Training a fact into LLM and see when it works and when it fails. Using HuggingFace Transformers, PEFT, TLR using text-only BF16 LoRA with frozen vision, fine-tuning on fact, minimal-pair contrast, and knowledge-rehearsal examples, selecting checkpoints on a disjoint six-example validation set after an untouched-base baseline, and evaluating recall, near-name, knowledge retention.
- [Reinforcement Learning Locomotion Steering Vectors](https://github.com/BurnyCoder/reinforcement-learning-locomotion-steering-vectors): 
	LLMs are increasingly trained using reinforcement learning (RL) from verifiable rewards instead of imitating human data, and that trend will continue.

	RL has potential to teach the model concepts and behaviors that no human thought about before.
	
	How do we reverse engineer those? This might be important for future superhuman RL agents in coding, math, cybersecurity, robotics, etc.
	
	Here we do mechanistic interpretability and steering of models trained via reinforcement learning without any human data from just rewards.
	
	Starting with the simplest locomotion agents using the simplest methods.
	
	Here we find and add steering vectors to the policy's hidden activations to produce changes in behavior, such as sideways velocity.
	
	We collect unsteered rollouts, extract contrasting activation means, select intervention strengths on validation episodes, and check them on fresh paired episodes. We use Python + uv, PyTorch + Torchvision, Stable-Baselines3, Gymnasium + MuJoCo, Hugging Face Hub, NumPy, SciPy.
- [Deep work monitor: Jarvis Waifu Supervisor](https://github.com/BurnyCoder/jarvis-waifu-supervisor): Keep your productivity in check using AI-powered productivity monitor that watches your screen and webcam to keep you focused on your tasks. Deep work loop with Vision LLM and TTS using OpenAI API, screen/webcam capturing, blocking websites and apps with Python and libraries like opencv-python, frontend dashboard in JavaScript.
- [AI/ML scientist researcher Agents md](https://github.com/BurnyCoder/agents-md): How to force agents to do proper science? Make them reward hack less! Make them commit fewer scientific crimes! Make them fact-check themselves and classify if they committed scientific crimes! Some of my AGENTS.md instructions for AI research and engineering.
- [Auto eureka scientist agent harness](https://github.com/BurnyCoder/auto-eureka-scientist-agent-harness): End to end scientist agentic harness that researches with literature review, preregisters hypotheses with math, implements code, runs experiments, analyzes results with statistics, writes paper, reviews, publishes to GitHub and HugginFace. Makes sure every phase happens more properly and is double checked. Uses Claude Code or Codex CLIs many times.
- [Auto but actually fact checker evaluator](https://github.com/BurnyCoder/auto-but-actually-fact-checker-evaluator): Configurable rigorous LLM fact-checker with UI. Every claim gets an accuracy score, every verdict label and evaluative condition gets a 0–100 % score plus a confidence %, and the corrected text can be re-checked iteratively until it is accurate. Fact check it from the perspective of various good scientists. You can run it anywhere from one non-agentic API call up to Claude Code / Codex agents with subagents. Uses Gradio, OpenAI Python SDK, Anthropic Python SDK, scikit-learn, statsmodels, matplotlib.
- [Auto fact checker of websites apps](https://github.com/BurnyCoder/auto-fact-checker-of-websites-apps): Fact-check the claims you see in Chrome and desktop apps (Discord, ...) with a Claude Agent SDK agent: web search, sandboxed bash, sourced corrections, calibrated confidence
- [Reinforcement learning in trackmania like racing game](https://github.com/BurnyCoder/reinforcement-learning-in-trackmania-like-racing-game): RacingMania: an original 3D time-attack racing game for the browser, and reinforcement learning drivers trained on a batched GPU port of its car physics
- [Verifying verifier of verifier llm reinforcement learning](https://github.com/BurnyCoder/verifying-verifier-of-verifier-llm-reinforcement-learning):
	Verifying a verifier of a verifier! Instead of just a second verifier verifying a first verifier, also have a third verifier verifying the second verifier of the first verifier! 
	
	DeepSeek and others showed that in LLM RLVR, when you have an LLM as a judge, you can also try a second LLM as a judge that judges the first LLM as a judge. 
	
	So I thought of adding a third LLM as a judge that judges the second judge that judges the first judge. 
	
	An experimental study of three recursive LLM judges as online GRPO rewards with exact evidence audits.
- [Top ai papers visualized alphaxiv](https://github.com/BurnyCoder/top-ai-papers-visualized-alphaxiv): Searchable semantic atlas of alphaXiv papers with clustering into topics and with downloadable data and projection fidelity benchmarks.
- [Phylogenetic geometry of tree of life in llms mechanistic interpretability](https://github.com/BurnyCoder/phylogenetic-geometry-of-tree-of-life-in-llms-mechanistic-interpretability): Do LLMs arrange animal species along the tree of life? Does the geometry of representations in hidden states that an LLM computes match the phylogenetic tree? What shape does the geometry take: tree, clusters, gradient, curved manifold? For about 400 animal species names (lion, house sparrow, honey bee,…).
- [Circuits and manifolds from mechanistic interpretability in llms and other models atlas](https://github.com/BurnyCoder/circuits-and-manifolds-from-mechanistic-interpretability-in-llms-and-other-models-atlas): Interactive colourful atlas of various popular circuits and manifolds from various mechanistic interpretability papers that I find interesting! Cited atlas of circuits, manifolds, neurons, SAE features, steering vectors and attribution graphs found inside neural networks, recomputed on open models.
- [Occams razor reinforcement learning llm as a judge](https://github.com/BurnyCoder/occams-razor-reinforcement-learning-llm-as-a-judge): Can LLM judge reward simpler, fully justified solutions better than merely rewarding short outputs? This project studies that question with Qwen3.5, group-relative reinforcement learning, deterministic correctness checks, and an independent Gemma 4 evaluator across mathematics, introductory physics, and Python programming.
- [Truth through multi agentic good faith disagreement](https://github.com/BurnyCoder/truth-through-multi-agentic-good-faith-disagreement): Truth Through Good-Faith Disagreement: Preregistered multi-agent epistemic deliberation experiment using Claude Code + Claude Haiku. Spawn a diverse panel of agents holding genuinely different beliefs and disciplinary lenses (e.g., 9 perspectives for "Is AI conscious?" and 5 ML paradigms for "Which AI should I use here?"). Have each agent commit privately in Round 0 to an answer, confidence, and falsification conditions before seeing peers. Require Rapoport Steelmanning (checked by a blind Ideological Turing Test against secret decoy strawmans), Double Crux isolation, evidence-gated anti-sycophancy belief updates, and consensus-free synthesis.
- [Quantum gravity bench](https://github.com/BurnyCoder/quantum-gravity-bench): LLMs are solving Riemann hypothesis, but are they solving the biggest problems in physics? Let's measure it using quantum gravity bench: Can an AI system originate a novel theory of quantum gravity that the physics community accepts as a research programme on the level of loop quantum gravity, causal sets, causal dynamical triangulations or string theory? A grand-challenge benchmark. Score so far: 0.
- [Explanatory power reinforcement learning llm as a judge](https://github.com/BurnyCoder/explanatory-power-reinforcement-learning-llm-as-a-judge): Training LLMs for Explanatory Power via Dr. GRPO with a 9-Criterion Philosophy-of-Science LLM-as-a-Judge. Evaluate Karl Popper's falsifiability, Charles Sanders Peirce's surprise reduction, Ray Solomonoff's compression, and David Deutsch's “hard-to-vary” test. 100% Local Qwen3.5 / Gemma 4 / Phi-4.
- [General physics attention residuals transformer](https://github.com/BurnyCoder/general-physics-attention-residuals-transformer): Learned attention over network depth in GPhyT for coarse-grid physics forecasts. It uses the official GPhyT backbone and FLA's Attention Residuals operator, trains matched models on two physics datasets, and evaluates free-running forecasts across paired seeds.
