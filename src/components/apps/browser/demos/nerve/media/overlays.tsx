"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { k, useM, type MenuRow } from "./media-context";
import { useMedia } from "./store";
import { Mark } from "./ui";

/** Moves focus into a dialog when it opens and back to where it was when it goes. */
export function useDialogFocus<T extends HTMLElement>(on: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!on) return;
    const before = document.activeElement as HTMLElement | null;
    const box = ref.current;
    box?.querySelector<HTMLElement>("[data-first], h2[tabindex]")?.focus({ preventScroll: true });
    return () => { if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, [on]);
  return ref;
}
/** Keeps Tab inside a dialog. */
export const trapTab = (e: React.KeyboardEvent<HTMLElement>) => {
  if (e.key !== "Tab") return;
  const list = [...e.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]')].filter((x) => x.offsetParent);
  const first = list[0], last = list.at(-1);
  if (!first || !last) return;
  if (e.shiftKey && (document.activeElement === first || document.activeElement === e.currentTarget)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
};

export function ModalLayer({ size, close, children }: { size: string; close: () => void; children: ReactNode }) {
  const { phone } = useM();
  const box = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState("full");
  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const field = box.current?.querySelector<HTMLElement>(".js-none, input, select, textarea");
    // A phone shows short questions as a sheet and forms full screen, and never opens the keyboard by itself
    setKind(field ? "full" : "sheet");
    (phone ? box.current : field ?? box.current)?.focus({ preventScroll: true });
    return () => { if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, [phone]);
  return (
    <div className={k("id-modal-layer on")} data-mkind={phone ? (size === "small" ? "sheet" : kind) : ""} onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={box} className={k(`modal ${size}`)} role="dialog" aria-modal="true" aria-labelledby="mo-title" tabIndex={-1} onKeyDown={trapTab}>{children}</div>
    </div>
  );
}

export function Menu({ at, from, rows, close }: { at: DOMRect; from: HTMLElement; rows: MenuRow[]; close: () => void }) {
  const { phone } = useM();
  const ref = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current, box = el?.offsetParent?.getBoundingClientRect();
    if (!el || !box) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    const left = Math.max(10, Math.min(at.left - box.left, box.width - w - 10));
    let top = at.bottom - box.top + 6;
    if (top + h > box.height - 10) top = Math.max(10, at.top - box.top - h - 6);
    setSpot({ left, top });
    el.querySelector("button")?.focus({ preventScroll: true });
    return () => { if (from.isConnected) from.focus({ preventScroll: true }); };
  }, [at, from]);
  const step = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const list = [...(ref.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])], i = list.indexOf(document.activeElement as HTMLElement);
    list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
  };
  return (
    <>
      <div className={k("menu-scrim")} style={{ position: "absolute", inset: 0, zIndex: phone ? 91 : 87 }} onClick={close} aria-hidden />
      <div ref={ref} role="menu" className={k(`menu ${phone ? "as-sheet" : ""}`)} style={phone ? undefined : { ...(spot ?? { left: 0, top: 0 }), visibility: spot ? "visible" : "hidden" }} onKeyDown={step}>
        {rows.map((r, i) => "line" in r ? <div key={i} className={k("menu-sep")} /> : "title" in r ? <div key={i} className={k("menu-label")}>{r.title}</div> : (
          <button key={i} type="button" role="menuitem" disabled={r.off} className={k(`menu-item ${r.danger ? "danger" : ""} ${r.on ? "on" : ""}`)} onClick={() => { close(); r.run(); }}>{r.icon && <span className={k("mi")}><Mark of={r.icon} /></span>}<span>{r.label}</span>{r.hint && <span className={k("mk")}>{r.hint}</span>}</button>
        ))}
        {phone && <button type="button" className={k("menu-item menu-cancel")} onClick={close}>Cancel</button>}
      </div>
    </>
  );
}

export function Toasts() {
  const toasts = useMedia((s) => s.toasts);
  return <div className={k("id-toasts")} aria-live="polite">{toasts.map((t) => <div key={t.id} className={k(`toast ${t.bad ? "bad" : "ok"}`)}><span className={k("ti")}>{t.bad ? "✕" : "✔"}</span><span>{t.text}</span></div>)}</div>;
}
