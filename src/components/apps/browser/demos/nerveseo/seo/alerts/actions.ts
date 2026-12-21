import * as rules from "@/lib/demos/nerveseo-position-tracking-alerts";
import { deleteNotifications, markNotifications, type NotificationFilter } from "@/lib/demos/nerveseo-position-tracking-notifications";
import type { AlertRuleInput } from "@/lib/demos/nerveseo-position-tracking-types";
import { uid } from "../../../session";
import { act, edit, now } from "../store";

const write = (change: { data: ReturnType<typeof now>; count: number }) => {
  edit(() => change.data);
  return { count: change.count };
};

export const createRuleAction = (input: AlertRuleInput) =>
  act(() => {
    const id = uid();
    edit((d) => rules.createRule(d, id, input));
    return { id };
  });
export const updateRuleAction = (id: string, input: AlertRuleInput) => act(() => (edit((d) => rules.updateRule(d, id, input)), null));
export const toggleRuleAction = (id: string, enabled: boolean) => act(() => (edit((d) => rules.setRuleEnabled(d, id, enabled)), null));
export const deleteRuleAction = (id: string) => act(() => (edit((d) => rules.deleteRule(d, id)), null));

export const markReadAction = (ids: string[], read = true) => act(() => write(markNotifications(now(), { ids }, read)));
export const markAllReadAction = (filter: NotificationFilter) => act(() => write(markNotifications(now(), { filter: { ...filter, unread: true } }, true)));
export const deleteNotificationsAction = (ids: string[]) => act(() => write(deleteNotifications(now(), { ids })));
export const deleteReadAction = (filter: NotificationFilter) => act(() => write(deleteNotifications(now(), { filter: { ...filter, unread: undefined }, readOnly: true })));
