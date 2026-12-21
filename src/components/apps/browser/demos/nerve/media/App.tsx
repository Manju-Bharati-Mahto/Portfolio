"use client";

import "@fontsource-variable/plus-jakarta-sans";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { opensModule } from "@/lib/demos/nerve-media-admin";
import { nav, navOwner, phoneBar, type Badge } from "@/lib/demos/nerve-media-config";
import { can, leaveQueue, overdue, overdueGear, reviewQueue, shortName } from "@/lib/demos/nerve-media";
import { openCasting } from "@/lib/demos/nerve-media-casting";
import { dispatchQueue } from "@/lib/demos/nerve-media-intake";
import { useSize } from "@/lib/useSize";
import type { AppProps } from "../../kit";
import { Ic } from "./icons";
import { Kiosk } from "./Kiosk";
import { MediaContext, k, type MediaCtx, type MenuRow } from "./media-context";
import { MoreSheet } from "./MoreSheet";
import { Menu, ModalLayer, Toasts, useDialogFocus } from "./overlays";
import { Palette, Shortcuts } from "./Palette";
import { creatorNav, currentCreatorPage } from "./pages/creator/nav";
import TvPage from "./pages/tv";
import { useMedia } from "./store";
import { TodayBoard } from "./TodayBoard";
import { BookingForm, LeaveForm, NewCardForm, NewProjectForm, TaskForm } from "./forms";
import { Screen, pageName } from "./Screen";
import { faceOf, IconB, portrait } from "./ui";

/** Cleared when someone presses Escape or moves on */
interface Overlays { modal: { node: ReactNode; size: string } | null; drawer: ReactNode | null; menu: { at: DOMRect; from: HTMLElement; rows: MenuRow[] } | null; layer: "palette" | "more" | "today" | "kiosk" | null; ask: string }
const none: Overlays = { modal: null, drawer: null, menu: null, layer: null, ask: "" };

export default function MediaApp({ account, signOut, path, go }: AppProps) {
  const d = useMedia((s) => s.data);
  const { say, change: write } = useMedia.getState();
  const me = d.users.find((u) => u.name === account.name) ?? d.users[0];
  const [ref, size] = useSize<HTMLDivElement>();
  const phone = !!size && size.w <= 820;
  const [dark, setDark] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [open, setOpen] = useState<Overlays>(none);
  const content = useRef<HTMLElement>(null);
  const root = path.split("?")[0];
  // Back or a typed address leaves the page without a click in the app, so its dialogs close with it
  const [seen, setSeen] = useState(root);
  if (seen !== root) { setSeen(root); setOpen(none); }

  const owner = navOwner(root);
  // Same guard as the real app: a page this account may not open sends it to its first page
  const allowed = !owner || opensModule(me, d.admin.defaults, owner);
  const at = !allowed || !root.startsWith("/media") ? "/media/home" : root === "/media" || root === "/media/" ? "/media/home" : path;

  const move = useCallback((to: string, replace?: boolean) => { setOpen(none); go(to, replace); }, [go, setOpen]);
  const ctx = useMemo<MediaCtx>(() => ({
    d, me, phone, path: at, go: move, say,
    change: (edit, message, log) => write((now) => {
      const next = { ...now, ...edit(now) };
      if (!log) return next;
      const t = new Date();
      return { ...next, next: next.next + 1, log: [{ ...log, id: next.next, user: me.id, date: now.today, time: `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}` }, ...next.log] };
    }, message),
    modal: (node, size = "") => setOpen((o) => ({ ...o, menu: null, layer: null, modal: { node, size } })),
    closeModal: () => setOpen((o) => ({ ...o, modal: null })),
    drawer: (node) => setOpen((o) => ({ ...o, menu: null, layer: null, drawer: node })),
    closeDrawer: () => setOpen((o) => ({ ...o, drawer: null })),
    kiosk: () => setOpen((o) => ({ ...o, menu: null, layer: "kiosk" })),
    menu: (from, rows) => setOpen((o) => ({ ...o, menu: o.menu?.from === from ? null : { from, at: from.getBoundingClientRect(), rows } })),
  }), [d, me, phone, at, move, say, write, setOpen]);

  useEffect(() => { if (content.current) content.current.scrollTop = 0; }, [root]);
  const side = useRef<HTMLElement>(null);
  // The menu is longer than the window, so the open page's entry is brought into view
  useEffect(() => {
    const box = side.current, item = box?.querySelector<HTMLElement>("[aria-current=page]");
    if (!box || !item) return;
    const a = box.getBoundingClientRect(), b = item.getBoundingClientRect();
    if (b.top < a.top || b.bottom > a.bottom) box.scrollTop += b.top - a.top - a.height / 2;
  }, [root]);

  const closeTop = () => setOpen((o) => (o.menu ? { ...o, menu: null } : o.layer ? { ...o, layer: null } : o.modal ? { ...o, modal: null } : { ...o, drawer: null }));
  const layer = (l: Overlays["layer"], ask = "") => setOpen((o) => ({ ...o, menu: null, layer: o.layer === l ? null : l, ask }));
  const drawerRef = useDialogFocus<HTMLElement>(!!open.drawer);

  const counts: Record<Badge, number> = {
    dispatch: dispatchQueue(d).length, pipeline: overdue(d).length, casting: openCasting(d.casting).length, equipment: overdueGear(d).length,
    reports: me.role === "employee" ? d.reports.filter((r) => r.user === me.id && r.status === "returned").length : reviewQueue(d, me).length,
    leave: can(me, "leave.approve") ? leaveQueue(d, me).length : d.leaves.filter((l) => l.user === me.id && l.status === "pending").length,
  };
  const groups = nav.map((g) => ({ ...g, items: g.items.filter((i) => opensModule(me, d.admin.defaults, i)) })).filter((g) => g.items.length);
  const all = groups.flatMap((g) => g.items);
  const inCreator = at.startsWith("/media/creator");
  const creatorAt = inCreator ? currentCreatorPage(at) : null;
  const ownerNow = navOwner(at);
  const title = creatorAt?.label ?? pageName(at) ?? ownerNow?.label ?? "Home";
  const unread = d.notices.filter((n) => n.user === me.id && !n.read).length;
  const gPressed = useRef(0);

  const act = {
    task: () => ctx.modal(<TaskForm />, "wide"), project: () => ctx.modal(<NewProjectForm />, "wide"), booking: () => ctx.modal(<BookingForm />),
    leave: () => ctx.modal(<LeaveForm />), card: () => ctx.modal(<NewCardForm />), keys: () => ctx.modal(<Shortcuts items={all} />),
    palette: () => layer("palette"), kiosk: () => layer("kiosk"), today: () => layer("today"), theme: () => setDark((x) => !x),
  };
  const add: MenuRow[] = [
    { label: "Log a task", icon: "edit", hint: "L", run: act.task }, { label: "New project", icon: "folder", hint: "P", run: act.project }, { label: "Book equipment", icon: "camera", hint: "B", run: act.booking },
    { line: true }, { label: "Request Leave", icon: "umbrella", run: act.leave }, ...(can(me, "boards.manage") ? [{ label: "New Board Card", icon: "board", run: act.card }] : []),
  ];
  const keys = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return act.palette(); }
    if (e.key === "Escape") { if (open.menu || open.layer || open.modal || open.drawer) { e.stopPropagation(); closeTop(); } return; }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName) || e.metaKey || e.ctrlKey || e.altKey || open.modal || open.layer) return;
    const key = e.key.toLowerCase();
    if (key === "g") { gPressed.current = e.timeStamp; return; }
    if (e.timeStamp - gPressed.current < 900 && gPressed.current) { gPressed.current = 0; const to = all.find((i) => i.letter === key); if (to) { e.preventDefault(); move(`/media/${to.key}`); } return; }
    const run = { "/": act.palette, d: act.theme, t: act.today, "?": act.keys, l: act.task, p: act.project, b: act.booking }[key];
    if (run) { e.preventDefault(); run(); }
  };

  const navLink = (key: string, to: string, icon: string, label: string, on: boolean, badge = 0, tag?: string, strong = false) => (
    <button key={key} type="button" className={k(`nav-item ${on ? "active" : ""}`)} title={label} aria-current={on ? "page" : undefined} onClick={() => move(to)}>
      <span className={k("nav-ico")}><Ic n={icon} /></span><span className={k("nav-label")}>{label}</span>
      {badge ? <span className={k(`nav-badge ${strong ? "" : "muted"}`)}>{badge}</span> : tag ? <span className={k("nav-tag")}>{tag}</span> : null}
    </button>
  );
  const bar = phoneBar[me.role];
  const creatorItems = creatorNav.flatMap((g) => g.items);
  const barItems = inCreator
    ? ["overview", "review", "tasks", "events"].map((key) => creatorItems.find((i) => i.key === key)!).map((i) => ({ id: i.key, to: `/media/creator/${i.key}`, icon: i.icon, label: i.label, badge: 0, on: creatorAt?.key === i.key }))
    : bar.keys.map((key) => all.find((i) => i.key === key)).flatMap((i) => (i ? [{ id: i.key, to: `/media/${i.key}`, icon: i.mobileIcon ?? i.icon, label: i.short ?? i.label, badge: i.badge ? counts[i.badge] : 0, on: ownerNow?.key === i.key }] : []));

  // The wall display takes the whole page, as it does in the real product
  if (at.split("?")[0] === "/media/tv") return <MediaContext.Provider value={ctx}><div ref={ref} className={k("mo")}><TvPage signOut={signOut} /><Toasts /></div></MediaContext.Provider>;
  return (
    <MediaContext.Provider value={ctx}>
      {/* Shortcuts only work while the app has focus, so they never take keys from the desktop around it */}
      <div ref={ref} data-theme={dark ? "dark" : "light"} data-layout={phone ? "mobile" : "desktop"} tabIndex={-1} onKeyDown={keys}
        className={k(`mo ${narrow && !phone ? "nav-collapsed" : ""}`)}>
        <div className={k("id-app")}>
          <aside className={k("id-sidebar")} aria-label="Primary navigation">
            <div className={k("brand")}>
              <div className={k("brand-mark")} aria-hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 20V5.6L19 20V4" /></svg></div>
              <div className={k("brand-txt")}><b>NERVE</b><span>Media Ops</span></div>
            </div>
            <nav ref={side} className={k("nav id-nav")}>
              {groups.map((g) => {
                // Inside the Creator Network its own pages take the place of the single entry
                const items = g.items.filter((i) => !(inCreator && i.key === "creator"));
                return items.length ? <div key={g.group} className={k("nav-group")}><div className={k("nav-group-label")}>{g.group}</div>{items.map((i) => navLink(i.key, `/media/${i.key}`, i.icon, i.label, ownerNow?.key === i.key, i.badge ? counts[i.badge] : 0, i.tag, i.key === "leave" || i.key === "reports"))}</div> : null;
              })}
              {inCreator && creatorNav.map((g) => <div key={g.group} className={k("nav-group")}><div className={k("nav-group-label")}>{g.group}</div>{g.items.map((i) => navLink(i.key, `/media/creator/${i.key}`, i.icon, i.label, creatorAt?.key === i.key))}</div>)}
            </nav>
            <div className={k("nav-foot")} style={{ flexDirection: "column", alignItems: "stretch" }}>
              <button type="button" className={k("nav-item")} style={{ color: "var(--danger)" }} title="Log out" onClick={signOut}><span className={k("nav-ico")}><Ic n="logout" /></span><span className={k("nav-label")}>Log out</span></button>
              <div className={k("f gap2 ac")}>
                <button type="button" className={k("nav-item")} style={{ flex: 1 }} title="Launch equipment kiosk" onClick={act.kiosk}><span className={k("nav-ico")}><Ic n="kiosk" /></span><span className={k("nav-label")}>Kiosk mode</span></button>
                <button type="button" className={k("collapse-btn")} aria-label={narrow ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!narrow} onClick={() => setNarrow(!narrow)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m14.6 6-6 6 6 6" /></svg></button>
              </div>
            </div>
          </aside>

          <div className={k("id-main")}>
            <header className={k("id-topbar")}>
              <IconB icon="menu" label="Toggle navigation" cls="id-btn-burger" onClick={() => setNarrow(!narrow)} />
              <b className={k("m-title m-only")}>{title}</b>
              <nav className={k("crumbs hide-sm")} aria-label="Breadcrumb"><span>Media Ops</span><Ic n="right" /><b className={k("id-crumb-page")}>{title}</b></nav>
              <div className={k("search-wrap")}>
                <span className={k("s-ico")} aria-hidden><Ic n="search" /></span>
                <input className={k("id-globalsearch")} type="search" readOnly placeholder="Search projects, assets, people…" aria-label="Global search" onClick={act.palette} onKeyDown={(e) => { if (e.key === "Enter" || e.key.length === 1) { e.preventDefault(); layer("palette", e.key.length === 1 ? e.key : ""); } }} />
                <span className={k("kbd")}>⌘K</span>
              </div>
              <IconB icon="search" label="Search" cls="m-only" onClick={act.palette} />
              <IconB icon="plus" label="Quick add" cls="solid" onClick={(e) => ctx.menu(e.currentTarget, add)} />
              <TodayBoard.Button on={open.layer === "today"} toggle={act.today} />
              <IconB icon={dark ? "sun" : "moon"} label={dark ? "Light mode · D" : "Dark mode · D"} cls="hide-sm" onClick={act.theme} />
              <IconB icon="help" label="Keyboard shortcuts · ?" cls="hide-sm" onClick={act.keys} />
              <button type="button" className={k("icon-btn")} aria-label={`Notifications, ${unread} unread`} title="Notifications" onClick={() => move("/media/notifications")}><Ic n="bell" />{unread > 0 && <span className={k("dot-badge")}>{unread}</span>}</button>
              <span className={k("tb-div")} aria-hidden />
              <button type="button" className={k("role-switch")} title="My profile" aria-label="Open profile menu" onClick={(e) => ctx.menu(e.currentTarget, [{ title: me.name }, { label: "My profile", icon: "user", run: () => move("/media/profile") }, { label: "Notifications", icon: "bell", run: () => move("/media/notifications") }, { label: dark ? "Light mode" : "Dark mode", icon: dark ? "sun" : "moon", run: act.theme }, { line: true }, { label: "Log out", icon: "logout", danger: true, run: signOut }])}>
                <span className={k("me-ring")}><span className={k("av")} style={{ backgroundImage: me.id ? faceOf(me) : portrait(0) }} /><i className={k("me-online")} aria-hidden /></span>
                <span className={k("who")}>{shortName(me.name)}</span><Ic n="down" />
              </button>
              <PullCord dark={dark} pull={act.theme} />
            </header>
            <main ref={content} className={k("id-content")} tabIndex={-1}><div className={k("page")}><Screen path={at} /></div></main>
          </div>
        </div>

        <div className={k(`id-scrim ${open.drawer ? "on" : ""}`)} onClick={closeTop} aria-hidden />
        <aside ref={drawerRef} className={k(`id-drawer ${open.drawer ? "on" : ""}`)} role="dialog" aria-label="Details" inert={!open.drawer}>{open.drawer}</aside>
        {open.modal && <ModalLayer size={open.modal.size} close={ctx.closeModal}>{open.modal.node}</ModalLayer>}
        {open.layer === "palette" && <Palette start={open.ask} items={all} act={act} close={() => setOpen((o) => ({ ...o, layer: null }))} />}
        {open.layer === "today" && <TodayBoard close={() => setOpen((o) => ({ ...o, layer: null }))} />}
        {open.layer === "kiosk" && <Kiosk close={() => setOpen((o) => ({ ...o, layer: null }))} />}
        {open.menu && <Menu {...open.menu} close={() => setOpen((o) => ({ ...o, menu: null }))} />}

        {phone && (
          <nav className={k("id-mobilebar")} aria-label="Mobile navigation">
            <div className={k("mb-in")}>
              {barItems.slice(0, 2).map((i) => <BarB key={i.id} {...i} run={() => move(i.to)} />)}
              {!inCreator && bar.log && <BarB icon="plus" label="Log" fab run={act.task} />}
              {barItems.slice(2).map((i) => <BarB key={i.id} {...i} run={() => move(i.to)} />)}
              <BarB icon="apps" label="More" on={open.layer === "more"} run={() => layer("more")} />
            </div>
          </nav>
        )}
        {phone && open.layer === "more" && <MoreSheet groups={groups} counts={counts} skip={barItems.map((i) => i.id)} inCreator={inCreator} dark={dark} setDark={setDark} kiosk={act.kiosk} signOut={signOut} close={() => setOpen((o) => ({ ...o, layer: null }))} />}
        <Toasts />
      </div>
    </MediaContext.Provider>
  );
}

const BarB = ({ icon, label, badge = 0, on, fab, run }: { icon: string; label: string; badge?: number; on?: boolean; fab?: boolean; run: () => void }) => (
  <button type="button" className={k(`mb-it ${fab ? "fab" : ""} ${on ? "on" : ""}`)} aria-current={on ? "page" : undefined} aria-label={fab ? "Log a task" : label} onClick={run}><span className={k("mi")}><Ic n={icon} />{badge > 0 && <span className={k("mb-badge")}>{badge}</span>}</span>{label}</button>
);

/** The cord hanging from the top bar: pull it for dark mode. It hangs beside the page, where it covers no button. */
function PullCord({ dark, pull }: { dark: boolean; pull: () => void }) {
  const [going, setGoing] = useState(false);
  const label = dark ? "Pull for light mode" : "Pull for dark mode";
  return (
    <span className={k("tb-cord hide-sm")} style={{ transform: "translateX(26px)" }}>
      <span className={k(`pullcord ${going ? "pull" : ""}`)} style={{ height: 152 }} onAnimationEnd={() => setGoing(false)}>
        <svg viewBox="0 0 64 152" width="64" height="152" aria-hidden><path d="M32 0V86" stroke="var(--pullcord-ink)" strokeWidth="1.5" fill="none" /><circle cx="32" cy="86" r="6.5" fill="#fff" stroke="rgba(0,0,0,.18)" /></svg>
        <button type="button" className={k("pullcord-knob")} style={{ left: 17, top: 71, width: 30, height: 30 }} aria-label={label} title={`${label} · D`} aria-pressed={dark} onClick={() => { setGoing(true); pull(); }} />
      </span>
    </span>
  );
}
