import type { CxData } from "../../store";
import { CHANNELS } from "../channels";
import { CONNECTORS } from "./connectors";
import { classificationPath } from "./pure/fields";

/** Choices for the condition and action editors (automations, escalations, quick actions, alerts). */
export function editorRefs(d: CxData) {
  const channels = [...CHANNELS.filter((c) => c.uses.includes("inbox")), ...CONNECTORS].map((c) => ({ value: c.kind as string, label: c.name as string })).filter((c, i, a) => a.findIndex((x) => x.value === c.value) === i);
  const s = d.settings;
  return {
    channels,
    classifications: s.classes.filter((n) => !n.hidden).map((n) => ({ id: n.id, path: classificationPath(s.classes, n.id).join(" > ") })),
    fields: s.fields.filter((f) => !f.hidden && f.scope === "ticket").map((f) => ({ key: f.key, label: f.label })),
    segments: s.queue.segments.map((x) => x.name),
    agents: d.agents.filter((a) => a.role !== "viewer").map((a) => ({ id: a.id, name: a.name })),
    teams: d.teams,
    brands: [{ id: d.brand.id, name: d.brand.name }],
  };
}
