import type { CxNotice } from "@/lib/demos/nerveseo-cx";
import { edit, get, run } from "../../data/common";

export type NotificationFilter = { tool?: string; severity?: string; project?: string; unread?: boolean };
export const matches = (f: NotificationFilter) => (n: CxNotice) => (!f.tool || n.kind === f.tool) && (!f.severity || n.severity === f.severity) && (!f.unread || !n.read);

const mark = (which: (n: CxNotice) => boolean, read: boolean) => {
  const count = get().notices.filter((n) => which(n) && n.read !== read).length;
  edit((d) => ({ ...d, notices: d.notices.map((n) => (which(n) ? { ...n, read } : n)) }));
  return { count };
};
const remove = (which: (n: CxNotice) => boolean) => {
  const count = get().notices.filter(which).length;
  edit((d) => ({ ...d, notices: d.notices.filter((n) => !which(n)) }));
  return { count };
};
export const markCxReadAction = (ids: string[], read = true) => run(() => mark((n) => ids.includes(n.id), read));
export const markAllCxReadAction = (f: NotificationFilter) => run(() => mark(matches(f), true));
export const deleteCxNotificationsAction = (ids: string[]) => run(() => remove((n) => ids.includes(n.id)));
export const deleteCxReadAction = (f: NotificationFilter) => run(() => remove((n) => n.read && matches(f)(n)));
