export const CX_TAB_OPTIONS = [
  { id: "monitor", label: "Engage", hint: "Tickets, queue, listening, crisis, streams, reports, tasks" },
  { id: "analytics", label: "Analyze", hint: "Social analytics and comparisons" },
  { id: "publish", label: "Publish", hint: "Posts, calendar, assets" },
  { id: "dashboard", label: "Dashboards", hint: "Saved dashboards" },
] as const;
const IDS: readonly string[] = CX_TAB_OPTIONS.map((t) => t.id);
/** Keeps known tabs only. None or all of them means "every tab", which is stored as null. */
export const cleanTabs = (v: string[] | null | undefined) => cleanItems(v, IDS);
export function cleanItems(v: string[] | null | undefined, known: readonly string[]) {
  const items = [...new Set(v ?? [])].filter((x) => known.includes(x));
  return items.length === 0 || items.length === known.length ? null : items;
}
