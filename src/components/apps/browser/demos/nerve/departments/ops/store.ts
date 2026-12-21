import type { Change } from "@/lib/demos/nerve-dept-ops-rules";
import { seedOps } from "@/lib/demos/nerve-dept-ops-seed";
import { createDemo, uid } from "../../../session";

export const useOps = createDemo(() => seedOps(new Date()));

/** Applies one rule as the signed-in person, now. A refusal throws before anything changes. */
export const run = (change: Change) => useOps.getState().change((d) => change(d, { at: new Date().toISOString(), by: d.profile.full_name, id: uid }));
export const editOps = useOps.getState().change;
