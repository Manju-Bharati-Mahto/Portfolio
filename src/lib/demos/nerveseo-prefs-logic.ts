import { DEFAULT_COLOR_THEME, normalizeColor } from "./nerveseo-color-theme.ts";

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

const MAX_LIST = 200;
const MAX_KEY = 160;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const strList = (v: unknown) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= MAX_KEY))].slice(0, MAX_LIST) : [];

export function normalizeNav(raw: unknown): NavPrefs {
  if (!isObj(raw)) return { ...DEFAULT_NAV, order: {} };
  const order: Record<string, string[]> = {};
  if (isObj(raw.order))
    for (const [k, v] of Object.entries(raw.order).slice(0, 50)) if (k.length <= MAX_KEY) {
      const list = strList(v);
      if (list.length) order[k] = list;
    }
  return { pinned: strList(raw.pinned), hidden: strList(raw.hidden), shown: strList(raw.shown), order };
}

export function normalizePanels(raw: unknown): Record<string, PanelPref> {
  const out: Record<string, PanelPref> = {};
  if (!isObj(raw)) return out;
  for (const [id, v] of Object.entries(raw).slice(0, MAX_LIST)) {
    if (id.length > MAX_KEY || !isObj(v)) continue;
    const state = v.state;
    if (state !== "open" && state !== "collapsed" && state !== "hidden") continue;
    out[id] = { state, label: typeof v.label === "string" ? v.label.slice(0, 120) : id };
  }
  return out;
}

export function normalizePrefs(raw: unknown): UiPrefs {
  const r = isObj(raw) ? raw : {};
  return {
    focus: r.focus === true,
    density: r.density === "compact" ? "compact" : "comfortable",
    collapsed: r.collapsed === true,
    colorTheme: normalizeColor(r.colorTheme),
    nav: normalizeNav(r.nav),
    panels: normalizePanels(r.panels),
  };
}

export function normalizePatch(raw: unknown): Partial<UiPrefs> {
  if (!isObj(raw)) return {};
  const full = normalizePrefs(raw);
  const out: Partial<UiPrefs> = {};
  if ("focus" in raw) out.focus = full.focus;
  if ("density" in raw) out.density = full.density;
  if ("colorTheme" in raw) out.colorTheme = full.colorTheme;
  if ("collapsed" in raw) out.collapsed = full.collapsed;
  if ("nav" in raw) out.nav = full.nav;
  if ("panels" in raw) out.panels = full.panels;
  return out;
}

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

export const navIsDefault = (nav: NavPrefs) => !nav.pinned.length && !nav.hidden.length && !nav.shown.length && !Object.keys(nav.order).length;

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

export function activeHref(pathname: string, hrefs: string[]) {
  return hrefs.filter((h) => pathname === h || pathname.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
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
