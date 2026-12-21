import { agentName, me } from "../../data/common";
import { scopeOptions } from "../../data/scope";
import type { CxData } from "../../store";
import { languageName } from "../listening/sources";
import { listAgents, listTags } from "./store";

/** What every page of ticket cards needs: people, labels, view preferences and filter choices. */
export function streamPageData(d: CxData) {
  const agents = listAgents(d), languages = [...new Set([...d.tickets, ...d.mentions].map((x) => x.language))], classes = d.settings.classes;
  return {
    ctx: {
      brand: d.brand.id, me: { id: d.me, name: me(d).name }, agents, agentStates: d.agents.map((a) => ({ id: a.id, name: a.name, status: a.status, statusName: a.statusName, paused: a.paused })),
      tree: classes.map((n) => ({ id: n.id, parentId: n.parentId, label: n.label, level: n.level, hidden: n.hidden })), readOnly: false,
    },
    options: {
      assignees: [["none", "Unassigned"], ...agents.map((a) => [a.id, agentName(d, a.id) ?? a.id])] as [string, string][], tags: listTags(d),
      languages: languages.map((l) => [l, languageName(l)] as [string, string]).sort((a, b) => a[1].localeCompare(b[1])),
      classifications: classes.filter((n) => !n.hidden).map((n) => [n.id, `${"– ".repeat(Math.max(0, n.level - 1))}${n.label}`] as [string, string]),
    },
    prefs: d.inbox.prefs, scope: scopeOptions(d), classificationTree: classes,
  };
}
export type StreamCtx = ReturnType<typeof streamPageData>["ctx"];
