// src/sketches/index.js — the registry of backdrop sketches: sketch id -> draw function.
//
// Global context: content/projects.js gives every project a `sketch` id, the
// build writes it on the platform as data-sketch, and the runner
// (src/sketches/runner.js) looks the id up here to find what to draw.
// tests/sketches.test.js checks that every id used by a project is present.
import { draw as twinNetworks } from './twin-networks.js';
import { draw as axiomLattice } from './axiom-lattice.js';
import { draw as persistentLoops } from './persistent-loops.js';
import { draw as loraFact } from './lora-fact.js';
import { draw as steeredWalker } from './steered-walker.js';
import { draw as deepWorkEye } from './deep-work-eye.js';
import { draw as scienceLoop } from './science-loop.js';
import { draw as phaseRing } from './phase-ring.js';
import { draw as claimBars } from './claim-bars.js';
import { draw as underlineAgents } from './underline-agents.js';
import { draw as ribbonTrack } from './ribbon-track.js';
import { draw as judgeChain } from './judge-chain.js';
import { draw as paperAtlas } from './paper-atlas.js';
import { draw as speciesTree } from './species-tree.js';
import { draw as circuitStack } from './circuit-stack.js';
import { draw as occamTraces } from './occam-traces.js';
import { draw as cruxRing } from './crux-ring.js';
import { draw as causalSet } from './causal-set.js';
import { draw as criteriaRadar } from './criteria-radar.js';
import { draw as depthAttention } from './depth-attention.js';

/** Every sketch, in project order. Each is draw(ctx, t, w, h, palette). */
export const SKETCHES = {
  'twin-networks': twinNetworks,
  'axiom-lattice': axiomLattice,
  'persistent-loops': persistentLoops,
  'lora-fact': loraFact,
  'steered-walker': steeredWalker,
  'deep-work-eye': deepWorkEye,
  'science-loop': scienceLoop,
  'phase-ring': phaseRing,
  'claim-bars': claimBars,
  'underline-agents': underlineAgents,
  'ribbon-track': ribbonTrack,
  'judge-chain': judgeChain,
  'paper-atlas': paperAtlas,
  'species-tree': speciesTree,
  'circuit-stack': circuitStack,
  'occam-traces': occamTraces,
  'crux-ring': cruxRing,
  'causal-set': causalSet,
  'criteria-radar': criteriaRadar,
  'depth-attention': depthAttention,
};
