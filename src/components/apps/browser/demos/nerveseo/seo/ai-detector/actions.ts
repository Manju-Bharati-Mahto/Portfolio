import { AppError } from "@/lib/demos/nerveseo-format";
import { optimizerState } from "@/lib/demos/nerveseo-optimizer-seed";
import type { OptimizerState } from "@/lib/demos/nerveseo-optimizer-store";
import { deleteDoc, humanizeDoc, saveAnalysis, setApproval } from "@/lib/demos/nerveseo-optimizer-studio";
import type { StudioDoc } from "@/lib/demos/nerveseo-optimizer-studio-types";
import { uid } from "../../../session";
import { act, type ActionResult, edit, now } from "../store";

const state = () => optimizerState(now());
const keep = ({ state: next, doc }: { state: OptimizerState; doc: StudioDoc }) => {
  edit((d) => ({ ...d, optimizer: { state: next } }));
  return doc;
};
const at = () => new Date().toISOString();
/** A check takes a moment in the real app. The short wait keeps the button's busy state visible. */
const later = async <T,>(run: () => T): Promise<ActionResult<T>> => {
  await new Promise((r) => setTimeout(r, 700));
  return act(run);
};

export function analyzeAction(input: { id?: string; title?: string; text: string }) {
  return later(() => {
    if (!input.text.trim()) throw new AppError("Paste some content first.");
    return keep(saveAnalysis(state(), { id: input.id ?? null, title: input.title, text: input.text }, { id: uid(), at: at() }));
  });
}
export const humanizeAction = (input: { id: string; instructions: string }) => later(() => keep(humanizeDoc(state(), input.id, input.instructions, at())));
export const approveAction = (input: { id: string; approve: boolean; by: string }) =>
  act(() => edit((d) => ({ ...d, optimizer: { state: setApproval(state(), input.id, input.approve, input.by, at()) } })));
export const deleteDocAction = (id: string) => act(() => edit((d) => ({ ...d, optimizer: { state: deleteDoc(state(), id) } })));
