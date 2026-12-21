import { findProject, type Notice, type SeoData } from "./nerveseo-data.ts";

export type NotificationFilter = { tool?: string; severity?: Notice["severity"]; project?: string; unread?: boolean };
export type NotificationItem = {
  id: string;
  tool: string;
  severity: Notice["severity"];
  title: string;
  body: string;
  link: string | null;
  projectId: string | null;
  projectName: string | null;
  read: boolean;
  createdAt: string;
};

const fits = (f: NotificationFilter) => (n: Notice) => (!f.tool || n.tool === f.tool) && (!f.severity || n.severity === f.severity) && (!f.project || n.project_id === f.project) && (!f.unread || !n.read_at);

export function listNotifications(d: SeoData, f: NotificationFilter, limit = 50, offset = 0) {
  const rows = d.notices.filter(fits(f)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return {
    total: rows.length,
    items: rows.slice(offset, offset + limit).map((n): NotificationItem => ({
      id: n.id, tool: n.tool, severity: n.severity, title: n.title, body: n.body, link: n.href, projectId: n.project_id, projectName: findProject(d, n.project_id)?.name ?? null, read: n.read_at != null, createdAt: n.created_at,
    })),
  };
}

export function notificationFacets(d: SeoData) {
  const week = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const count = (key: (n: Notice) => string) => {
    const out = new Map<string, { total: number; unread: number }>();
    for (const n of d.notices) {
      const e = out.get(key(n)) ?? { total: 0, unread: 0 };
      out.set(key(n), { total: e.total + 1, unread: e.unread + (n.read_at ? 0 : 1) });
    }
    return [...out].sort(([a], [b]) => a.localeCompare(b));
  };
  return {
    tools: count((n) => n.tool).map(([tool, n]) => ({ tool, ...n })),
    severities: count((n) => n.severity).map(([severity, n]) => ({ severity, ...n })),
    totals: { total: d.notices.length, unread: d.notices.filter((n) => !n.read_at).length, week: d.notices.filter((n) => n.created_at > week).length },
  };
}

/** The ids a button means: the ticked ones, or everything the filter shows. */
const targets = (d: SeoData, t: { ids?: string[]; filter?: NotificationFilter }) => new Set(t.ids ?? d.notices.filter(fits(t.filter ?? {})).map((n) => n.id));

export function markNotifications(d: SeoData, target: { ids?: string[]; filter?: NotificationFilter }, read: boolean): { data: SeoData; count: number } {
  const ids = targets(d, target);
  const stamp = new Date().toISOString();
  return { data: { ...d, notices: d.notices.map((n) => (ids.has(n.id) ? { ...n, read_at: read ? (n.read_at ?? stamp) : null } : n)) }, count: ids.size };
}

export function deleteNotifications(d: SeoData, target: { ids?: string[]; filter?: NotificationFilter; readOnly?: boolean }): { data: SeoData; count: number } {
  const ids = targets(d, target);
  const notices = d.notices.filter((n) => !ids.has(n.id) || (target.readOnly && !n.read_at));
  return { data: { ...d, notices }, count: d.notices.length - notices.length };
}
