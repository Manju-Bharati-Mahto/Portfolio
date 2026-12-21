"use client";

import type { Badge, NavEntry } from "@/lib/demos/nerve-media-config";
import { Ic } from "./icons";
import { k, useM } from "./media-context";
import { trapTab, useDialogFocus } from "./overlays";
import { creatorNav } from "./pages/creator/nav";
import { IconB } from "./ui";

interface Props { groups: { group: string; items: NavEntry[] }[]; counts: Record<Badge, number>; skip: string[]; inCreator: boolean; dark: boolean; setDark: (on: boolean) => void; kiosk: () => void; signOut: () => void; close: () => void }
/** The phone's menu: everything that is not on the bottom bar, then the account. */
export function MoreSheet({ groups, counts, skip, inCreator, dark, setDark, kiosk, signOut, close }: Props) {
  const { d, me, go } = useM();
  const ref = useDialogFocus<HTMLDivElement>(true);
  const row = (key: string, icon: string, label: string, run: () => void, badge = 0, danger = false) => (
    <button key={key} type="button" className={k(`m-sheet-row ${danger ? "danger" : ""}`)} onClick={run}><span className={k("msr-ico")}><Ic n={icon} /></span><span className={k("msr-l")}>{label}</span>{badge > 0 && <span className={k("msr-badge")}>{badge}</span>}</button>
  );
  const block = (label: string, rows: React.ReactNode[]) => rows.length ? <div key={label} className={k("m-sheet-group")}><div className={k("m-sheet-label")}>{label}</div>{rows}</div> : null;
  const entry = (i: NavEntry) => row(i.key, i.mobileIcon ?? i.icon, i.label, () => go(`/media/${i.key}`), i.badge ? counts[i.badge] : 0);
  return (
    <>
      <div className={k("id-m-sheet-scrim on")} onClick={close} aria-hidden />
      <div ref={ref} className={k("id-m-sheet on")} role="dialog" aria-modal="true" aria-label="Menu" onKeyDown={trapTab}>
        <div className={k("m-sheet-head")}><h2 tabIndex={-1}>Menu</h2><IconB icon="x" label="Close" onClick={close} /></div>
        <div className={k("m-sheet-body")}>
          {inCreator
            ? <>{creatorNav.map((g) => block(g.group, g.items.filter((i) => !skip.includes(i.key)).map((i) => row(i.key, i.icon, i.label, () => go(`/media/creator/${i.key}`)))))}{block("Media Ops", groups.flatMap((g) => g.items).filter((i) => i.key !== "creator").map(entry))}</>
            : groups.map((g) => block(g.group, g.items.filter((i) => !skip.includes(i.key)).map(entry)))}
          <div className={k("m-sheet-group")}><div className={k("m-sheet-label")}>Account</div>
            <div className={k("display-seg-row")}><div className={k("seg")} role="group" aria-label="Theme"><button type="button" className={k(dark ? "" : "on")} aria-pressed={!dark} onClick={() => setDark(false)}><Ic n="sun" /> Light</button><button type="button" className={k(dark ? "on" : "")} aria-pressed={dark} onClick={() => setDark(true)}><Ic n="moon" /> Dark</button></div></div>
            {row("bell", "bell", "Notifications", () => go("/media/notifications"), d.notices.filter((n) => n.user === me.id && !n.read).length)}
            {row("user", "user", "Profile", () => go("/media/profile"))}
            {row("kiosk", "kiosk", "Kiosk mode", kiosk)}
            {row("out", "logout", "Log out", signOut, 0, true)}
          </div>
        </div>
      </div>
    </>
  );
}
