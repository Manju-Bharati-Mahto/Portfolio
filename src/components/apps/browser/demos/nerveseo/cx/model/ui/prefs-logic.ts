import { DEFAULT_COLOR_THEME } from "./color-theme";

export type Density = "comfortable" | "compact";
export type PanelState = "open" | "collapsed" | "hidden";
export type PanelPref = { state: PanelState; label: string };

export type NavPrefs = {
  pinned: string[];

  hidden: string[];

  shown: string[];

  order: Record<string, string[]>;
};

export type UiPrefs = {
  focus: boolean;
  density: Density;
  colorTheme: string;

  collapsed: boolean;
  nav: NavPrefs;

  panels: Record<string, PanelPref>;
};

export const DEFAULT_NAV: NavPrefs = { pinned: [], hidden: [], shown: [], order: {} };
export const DEFAULT_PREFS: UiPrefs = { focus: false, density: "comfortable", colorTheme: DEFAULT_COLOR_THEME, collapsed: false, nav: DEFAULT_NAV, panels: {} };

type Item = { href: string; defaultHidden?: boolean };
type Group<I extends Item> = { id: string; label: string; items: I[] };

export function isNavItemHidden(item: Item, nav: NavPrefs) {
  if (nav.pinned.includes(item.href)) return false;
  if (nav.hidden.includes(item.href)) return true;
  return !!item.defaultHidden && !nav.shown.includes(item.href);
}

export function orderedItems<I extends Item>(group: Group<I>, nav: NavPrefs): I[] {
  const order = nav.order[group.id];
  if (!order?.length) return group.items;
  const pos = new Map(order.map((h, i) => [h, i]));
  return group.items
    .map((it, i) => ({ it, key: pos.has(it.href) ? pos.get(it.href)! : order.length + i }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.it);
}

export const PINNED_GROUP_ID = "pinned";

export function applyNavPrefs<I extends Item>(groups: Group<I>[], nav: NavPrefs): Group<I>[] {
  const all = new Map(groups.flatMap((g) => g.items.map((i) => [i.href, i] as const)));
  const pinned = nav.pinned.map((h) => all.get(h)).filter((i): i is I => !!i);
  const out: Group<I>[] = [];
  if (pinned.length) out.push({ id: PINNED_GROUP_ID, label: "Pinned", items: pinned });
  for (const g of groups) {
    const items = orderedItems(g, nav).filter((i) => !nav.pinned.includes(i.href) && !isNavItemHidden(i, nav));
    if (items.length) out.push({ ...g, items });
  }
  return out;
}

export function hiddenNavItems<I extends Item>(groups: Group<I>[], nav: NavPrefs): I[] {
  return groups.flatMap((g) => g.items).filter((i) => isNavItemHidden(i, nav));
}

const without = (list: string[], v: string) => list.filter((x) => x !== v);

export function togglePin(nav: NavPrefs, href: string): NavPrefs {
  if (nav.pinned.includes(href)) return { ...nav, pinned: without(nav.pinned, href) };
  return { ...nav, pinned: [...nav.pinned, href], hidden: without(nav.hidden, href) };
}

export function setItemHidden(nav: NavPrefs, item: Item, hidden: boolean): NavPrefs {
  const h = item.href;
  if (hidden)
    return { ...nav, pinned: without(nav.pinned, h), shown: without(nav.shown, h), hidden: item.defaultHidden ? without(nav.hidden, h) : [...without(nav.hidden, h), h] };
  return { ...nav, hidden: without(nav.hidden, h), shown: item.defaultHidden ? [...without(nav.shown, h), h] : without(nav.shown, h) };
}

export function moveItem<I extends Item>(nav: NavPrefs, group: Group<I>, href: string, dir: -1 | 1): NavPrefs {
  const list = orderedItems(group, nav).map((i) => i.href);
  const i = list.indexOf(href);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return nav;
  [list[i], list[j]] = [list[j], list[i]];
  return { ...nav, order: { ...nav.order, [group.id]: list } };
}

export function movePinned(nav: NavPrefs, href: string, dir: -1 | 1, within?: (href: string) => boolean): NavPrefs {
  const list = [...nav.pinned];
  const i = list.indexOf(href);
  let j = i + dir;
  if (within) while (j >= 0 && j < list.length && !within(list[j])) j += dir;
  if (i < 0 || j < 0 || j >= list.length) return nav;
  [list[i], list[j]] = [list[j], list[i]];
  return { ...nav, pinned: list };
}

export function scopeNav<I extends Item>(nav: NavPrefs, groups: Group<I>[]) {
  const hrefs = new Set(groups.flatMap((g) => g.items.map((i) => i.href)));
  const ids = new Set(groups.map((g) => g.id));
  const own = (h: string) => hrefs.has(h);
  const scoped = nav.pinned.some(own) || nav.hidden.some(own) || nav.shown.some(own) || Object.keys(nav.order).some((k) => ids.has(k));
  const reset = (): NavPrefs => ({
    pinned: nav.pinned.filter((h) => !own(h)),
    hidden: nav.hidden.filter((h) => !own(h)),
    shown: nav.shown.filter((h) => !own(h)),
    order: Object.fromEntries(Object.entries(nav.order).filter(([k]) => !ids.has(k))),
  });
  return { own, scoped, pinned: nav.pinned.filter(own), reset };
}

export function panelState(panels: Record<string, PanelPref>, id: string, fallback: PanelState = "open"): PanelState {
  return panels[id]?.state ?? fallback;
}

export function setPanel(panels: Record<string, PanelPref>, id: string, state: PanelState, label: string, fallback: PanelState = "open") {
  const next = { ...panels };
  if (state === fallback) delete next[id];
  else next[id] = { state, label };
  return next;
}

export function hiddenPanels(panels: Record<string, PanelPref>, scope: string) {
  return Object.entries(panels)
    .filter(([id, p]) => p.state === "hidden" && (id === scope || id.startsWith(`${scope}.`)))
    .map(([id, p]) => ({ id, label: p.label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function restorePanels(panels: Record<string, PanelPref>, scope?: string) {
  const next: Record<string, PanelPref> = {};
  for (const [id, p] of Object.entries(panels)) {
    const inScope = !scope || id === scope || id.startsWith(`${scope}.`);
    if (p.state === "hidden" && inScope) continue;
    next[id] = p;
  }
  return next;
}

export function isFocusShortcut(e: { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey?: boolean }) {
  return (e.metaKey || e.ctrlKey) && !e.altKey && e.key === "\\";
}
