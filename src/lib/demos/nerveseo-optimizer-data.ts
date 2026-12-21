import type { Project } from "./nerveseo-projects.ts";
import type { OptimizerState } from "./nerveseo-optimizer-store.ts";

/**
 * Everything the optimizer pages remember. The sample drafts are long texts and have to be scored, so
 * they are built when an optimizer page first needs them (see nerveseo-optimizer-seed.ts). Until
 * something is changed the state stays null.
 */
export interface OptimizerData {
  state: OptimizerState | null;
}
// Drafts belong to the person, not to a project, so the projects do not matter here
export const seedOptimizer = (_projects: Project[]): OptimizerData => ({ state: null });
