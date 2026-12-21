"use client";
import { useEffect, useState, type ElementType, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { useFrame, useMe } from "../host";
import { cx } from "../parts/member";

export interface MenuEntry { icon: ElementType; label: string; run: () => void }
/** A button with a small menu: the person's name, some entries and Log out. Closes on Escape or a click elsewhere. */
export function PersonMenu({ button, buttonClass, place, role, entries }: { button: ReactNode; buttonClass: (open: boolean) => string; place: string; role: string; entries: MenuEntry[] }) {
  const { me } = useMe();
  const { signOut } = useFrame();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("[data-person-menu]")) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);
  const line = "w-full flex items-center gap-2.5 px-3 h-9 text-left text-[13px] transition-colors cursor-pointer";
  return (
    <div className="relative" data-person-menu="" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label={`${me.full_name}, ${role}`} className={buttonClass(open)}>{button}</button>
      {open && (
        <div role="menu" className={cx("absolute bg-(--nv-surface) rounded-[6px] border border-(--nv-border) shadow-[0_12px_32px_-8px_rgba(16,24,40,0.2)] z-50 overflow-hidden animate-scale-in", place)}>
          <div className="px-3 py-2.5 border-b border-(--nv-border)">
            <p className="text-[13px] font-semibold text-(--nv-ink) truncate">{me.full_name}</p>
            <p className="text-[12px] text-(--nv-sub) truncate">{me.email}</p>
            <p className="text-[12px] text-(--nv-sub) truncate">{role}</p>
          </div>
          <div className="py-1">
            {entries.map((item) => (
              <button key={item.label} role="menuitem" type="button" onClick={() => { setOpen(false); item.run(); }} className={cx(line, "text-(--nv-ink) hover:bg-(--nv-canvas)")}>
                <item.icon className="w-4 h-4 shrink-0 text-(--nv-sub)" strokeWidth={1.75} /><span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
          <div className="py-1 border-t border-(--nv-border)">
            <button role="menuitem" type="button" onClick={signOut} className={cx(line, "text-(--nv-dc2626) hover:bg-(--nv-fef2f2)")}><LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} /><span>Log out</span></button>
          </div>
        </div>
      )}
    </div>
  );
}
