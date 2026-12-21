"use client";

import { Bell, Check, Focus, LogOut, Palette, RotateCcw, Settings, SlidersHorizontal } from "lucide-react";
import { type ReactNode, useState } from "react";
import { cn } from "@/lib/cn";
import { restorePanels } from "../model/ui/prefs-logic";
import Link from "../shim/link";
import { useCx } from "../store";
import { Menu, MenuItem } from "../ui/dialog";
import { Segmented } from "../ui/tabs";
import { ColorThemePicker } from "./color-theme-picker";
import { CustomizeMenuDialog } from "./customize-menu";
import { useUiPrefs } from "./ui-prefs";

export const iconBtn = () => "rounded-md p-2 text-text-2 hover:bg-surface-3 hover:text-text";

/** Switch between the SEO workspace and the CX (customer experience) workspace. */
export function WorkspaceSwitch() {
  const item = (href: string, label: string, active: boolean) => (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn("rounded-md px-2.5 py-1 text-[13.5px] font-semibold transition-colors", active ? "bg-brand text-white shadow-card" : "text-text-2 hover:text-text")}>{label}</Link>
  );
  return (
    <nav aria-label="Workspace" className="flex shrink-0 items-center gap-0.5 rounded-lg border border-border bg-surface-2 p-0.5">
      {item("/dashboard", "SEO", false)}
      {item("/cx", "CX", true)}
    </nav>
  );
}

const SHORTCUT = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘\\" : "Ctrl+\\";

/** Display preferences: focus mode, density, theme, colour, menu customisation, hidden panels. */
export function DisplayMenu() {
  const { prefs, update } = useUiPrefs();
  const dark = useCx((s) => s.data.theme);
  const [customizing, setCustomizing] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const hiddenCount = Object.values(prefs.panels).filter((p) => p.state === "hidden").length;
  return (
    <>
      <Menu
        align="right"
        className="w-72"
        trigger={(open) => (
          <button type="button" className={cn(iconBtn(), open && "bg-surface-3 text-text")} aria-label="Display options" title="Display options">
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        )}
      >
        {(close) => (
          <div className="text-[14px]">
            <div className="px-3 pt-1 pb-1.5 text-[12px] font-semibold tracking-wide text-text-3 uppercase">Display</div>
            <button type="button" role="menuitem" onClick={() => (close(), update({ focus: !prefs.focus }))} className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-surface-3">
              <Focus className="h-4 w-4 text-text-3" />
              <span className="flex-1">Focus mode</span>
              {prefs.focus ? <Check className="h-4 w-4 text-brand-ink" /> : <kbd className="rounded border border-border px-1 text-[11.5px] text-text-3">{SHORTCUT}</kbd>}
            </button>
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <span className="text-text-2">Density</span>
              <Segmented size="sm" value={prefs.density} onChange={(v) => update({ density: v })} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <span className="text-text-2">Theme</span>
              <Segmented size="sm" value={dark} onChange={(theme) => useCx.getState().change((d) => ({ ...d, theme }))} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
            </div>
            <MenuItem icon={<Palette className="h-4 w-4 text-text-3" />} onClick={() => (close(), setColorOpen(true))}>Color theme<span className="ml-auto h-3.5 w-3.5 rounded-full" style={{ background: prefs.colorTheme }} /></MenuItem>
            <div className="my-1 border-t border-border" />
            <MenuItem icon={<SlidersHorizontal className="h-4 w-4 text-text-3" />} onClick={() => (close(), setCustomizing(true))}>Customize menu…</MenuItem>
            {hiddenCount > 0 && (
              <MenuItem icon={<RotateCcw className="h-4 w-4 text-text-3" />} onClick={() => (close(), update({ panels: restorePanels(prefs.panels) }))}>Show all hidden panels ({hiddenCount})</MenuItem>
            )}
          </div>
        )}
      </Menu>
      <ColorThemePicker open={colorOpen} onClose={() => setColorOpen(false)} />
      <CustomizeMenuDialog open={customizing} onClose={() => setCustomizing(false)} />
    </>
  );
}

export function AlertsBell({ unread, href, label }: { unread: number; href: string; label: string }) {
  return (
    <Link href={href} className={cn("relative", iconBtn())} aria-label={`${label}${unread ? `, ${unread} unread` : ""}`} title={label}>
      <Bell className="h-4 w-4" />
      {unread > 0 && <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-critical px-1 text-[11px] font-semibold text-white">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}

export function AccountMenu({ user, logoutAction, extra }: { user: { name: string; email: string }; logoutAction: () => void; extra?: ReactNode }) {
  return (
    <Menu
      align="right"
      className="w-72"
      trigger={() => (
        <button type="button" className="ml-1 flex items-center gap-2 rounded-md p-1 hover:bg-surface-3" aria-label="Account menu">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[13px] font-semibold text-white uppercase">{user.name[0]}</span>
        </button>
      )}
    >
      <div className="border-b border-border px-3 py-2">
        <div className="text-[14px] font-medium text-text">{user.name}</div>
        <div className="truncate text-[13px] text-text-3">{user.email}</div>
      </div>
      {extra}
      <MenuItem href="/cx/profile" icon={<Settings className="h-4 w-4 text-text-3" />}>Account settings</MenuItem>
      <MenuItem onClick={logoutAction} icon={<LogOut className="h-4 w-4 text-text-3" />}>Sign out</MenuItem>
    </Menu>
  );
}
