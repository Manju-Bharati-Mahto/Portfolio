import type { JobSpec } from "./store";

/** Job name to the work it does for a project, or null when the project is not set up for it. */
export type JobHandlers = Record<string, (projectId: string | null) => JobSpec | null>;
