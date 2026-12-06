// content/corrections.js — every deviation of the site text from content/source.md.
//
// Global context: content/source.md is the owner's text exactly as supplied.
// The site shows that text with typos fixed and nothing else changed. Each fix
// is one entry here, so the complete difference between "what was sent" and
// "what is shown" is this list and can be reviewed line by line.
//
// Scope of allowed fixes: spelling, capitalisation of names and acronyms,
// missing articles, hyphens and apostrophes, missing end punctuation.
// No rewording, no changed facts.
//
// Fields:
//   where   - 'hero'  : the "Lead by ..." line above the project list
//             'title' : a project's link text
//             'text'  : a project's body text
//   project - 1-based position of the project in content/source.md (not for 'hero')
//   from    - exact substring of the source; must occur exactly once in its field
//   to      - replacement
//   why     - the kind of fix, for the reviewer
//
// tests/content.test.js enforces "exactly once", so a stale or mistyped entry
// fails the build instead of silently doing nothing.
export const corrections = [
  // --- Hero ---------------------------------------------------------------
  { where: 'hero', from: 'Lead by AI researcher', to: 'Led by AI researcher', why: 'past participle of "lead"' },

  // --- Titles (acronyms, names, hyphens, apostrophes) -----------------------
  { where: 'title', project: 2, from: 'in llms', to: 'in LLMs', why: 'acronym' },
  { where: 'title', project: 3, from: 'in llm mechanistic', to: 'in LLM mechanistic', why: 'acronym' },
  { where: 'title', project: 7, from: 'Agents md', to: 'AGENTS.md', why: 'file name' },
  { where: 'title', project: 11, from: 'trackmania like', to: 'Trackmania-like', why: 'name + hyphen' },
  { where: 'title', project: 12, from: 'verifier llm reinforcement', to: 'verifier LLM reinforcement', why: 'acronym' },
  { where: 'title', project: 13, from: 'Top ai papers visualized alphaxiv', to: 'Top AI papers visualized alphaXiv', why: 'acronym + name' },
  { where: 'title', project: 14, from: 'in llms mechanistic', to: 'in LLMs mechanistic', why: 'acronym' },
  { where: 'title', project: 15, from: 'in llms and', to: 'in LLMs and', why: 'acronym' },
  { where: 'title', project: 16, from: 'Occams razor reinforcement learning llm', to: "Occam's razor reinforcement learning LLM", why: 'apostrophe + acronym' },
  { where: 'title', project: 17, from: 'multi agentic good faith', to: 'multi-agentic good-faith', why: 'hyphens' },
  { where: 'title', project: 19, from: 'learning llm as', to: 'learning LLM as', why: 'acronym' },

  // --- Body text ------------------------------------------------------------
  { where: 'text', project: 2, from: 'GoodFire’s', to: 'Goodfire’s', why: 'company name is "Goodfire"' },
  { where: 'text', project: 3, from: 'GoodFire’s', to: 'Goodfire’s', why: 'company name is "Goodfire"' },
  { where: 'text', project: 4, from: 'Training a fact into LLM and see when', to: 'Training a fact into an LLM and seeing when', why: 'missing article + verb form' },
  // Confirmed against the repo: pyproject.toml pins `trl==1.9.2` and the README cites "TRL SFTTrainer".
  { where: 'text', project: 4, from: 'TLR', to: 'TRL', why: 'library name (Hugging Face TRL)' },
  { where: 'text', project: 5, from: 'RL has potential to', to: 'RL has the potential to', why: 'missing article' },
  { where: 'text', project: 6, from: 'using AI-powered productivity monitor', to: 'using an AI-powered productivity monitor', why: 'missing article' },
  { where: 'text', project: 8, from: 'End to end', to: 'End-to-end', why: 'hyphens' },
  { where: 'text', project: 8, from: 'HugginFace', to: 'HuggingFace', why: 'spelling' },
  { where: 'text', project: 8, from: 'double checked', to: 'double-checked', why: 'hyphen' },
  { where: 'text', project: 9, from: 'Fact check it from', to: 'Fact-check it from', why: 'hyphen (verb)' },
  { where: 'text', project: 10, from: 'calibrated confidence', to: 'calibrated confidence.', why: 'missing full stop' },
  { where: 'text', project: 11, from: 'its car physics', to: 'its car physics.', why: 'missing full stop' },
  { where: 'text', project: 16, from: 'Can LLM judge reward', to: 'Can an LLM judge reward', why: 'missing article' },
  { where: 'text', project: 18, from: 'solving Riemann hypothesis', to: 'solving the Riemann hypothesis', why: 'missing article' },
];
