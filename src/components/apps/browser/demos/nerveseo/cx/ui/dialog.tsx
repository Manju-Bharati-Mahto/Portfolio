"use client";

import { X } from "lucide-react";
import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type SubmitEvent as ReactSubmitEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Overlay, pressedOutside } from "../shim/overlay";
import Link from "../shim/link";
import { Callout } from "./feedback";
import { FLOATING_STYLE, useFloating } from "./floating";

const FIELD =
  "[autofocus], [data-autofocus], input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=color]):not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly]), select:not([disabled])";
const FOCUSABLE = "button:not([disabled]), a[tabindex], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
const seen = (root: HTMLElement | null, what: string) => [...(root?.querySelectorAll<HTMLElement>(what) ?? [])].filter((el) => el.getClientRects().length > 0);

const WIDTHS = { sm: "csm:max-w-sm", md: "csm:max-w-lg", lg: "csm:max-w-2xl", xl: "csm:max-w-4xl", full: "csm:max-w-[min(1200px,calc(100%-2rem))]" };

/**
 * The app's dialog: a centred card, or a sheet from the bottom on a phone. Only the body scrolls.
 * It is drawn inside the demo's window, so it never covers the rest of the desktop.
 */
export function Dialog(props: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  footerStart?: ReactNode;
  error?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  dismissible?: boolean;
  onSubmit?: (e: ReactSubmitEvent<HTMLFormElement>) => void;
  initialFocus?: "first-field" | "none";
}) {
  return props.open ? <Overlay><DialogBox {...props} asForm={"onSubmit" in props} /></Overlay> : null;
}

function DialogBox({ onClose, title, description, children, footer, footerStart, error, size = "md", dismissible = true, onSubmit, initialFocus = "first-field", asForm }: Parameters<typeof Dialog>[0] & { asForm: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const box = ref.current;
    // An autoFocus element inside has already taken the focus
    if (box && !box.contains(document.activeElement)) ((initialFocus === "first-field" && seen(bodyRef.current, FIELD)[0]) || box).focus();
    return () => before?.focus();
  }, [initialFocus]);

  const requestClose = () => {
    if (dismissible) onClose();
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && !e.defaultPrevented) {
      e.preventDefault();
      e.stopPropagation();
      requestClose();
    }
    if (e.key !== "Tab") return;
    const stops = seen(ref.current, FOCUSABLE);
    const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement !== edge && document.activeElement !== ref.current) return;
    e.preventDefault();
    (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
  };
  const submit = (e: ReactSubmitEvent<HTMLFormElement>) => {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    e.stopPropagation();
    if (!onSubmit) return;
    const by = e.nativeEvent.submitter;
    if (by instanceof HTMLButtonElement && !by.hasAttribute("type")) return;
    if (by?.hasAttribute("data-dialog-default")) {
      const real = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[type=submit]:not([data-dialog-default])")];
      if (real.length && real.every((b) => b.disabled)) return;
    }
    onSubmit(e);
  };

  const hasBody = children != null && children !== false && children !== "";
  const content = (
    <>
      {hasBody && <div ref={bodyRef} className="scroll-thin min-h-0 flex-auto overflow-y-auto overscroll-contain px-5 py-4">{children}</div>}
      {error && <div role="alert" className={cn("shrink-0 px-5 pb-3", !hasBody && "pt-3")}><Callout tone="critical">{error}</Callout></div>}
      {(footer || footerStart) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border px-5 py-3">
          {footerStart && <div className="mr-auto flex flex-wrap items-center gap-2">{footerStart}</div>}
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">{footer}</div>
        </div>
      )}
    </>
  );
  return (
    <div
      className="cx-backdrop pointer-events-auto absolute inset-0 flex items-end justify-center csm:items-center"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onKeyDown={onKeyDown}
        className={cn("dialog-panel flex w-full max-w-none flex-col overflow-hidden rounded-t-2xl border-t border-border bg-surface text-left text-text shadow-modal outline-none csm:w-[calc(100%-2rem)] csm:rounded-2xl csm:border", WIDTHS[size], size === "full" ? "h-[92cqh]" : "max-h-[90cqh]")}
      >
        <div className={cn("flex shrink-0 items-start gap-3 px-5 py-4", (hasBody || error) && "border-b border-border")}>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[17px] leading-snug font-semibold break-words">{title}</h2>
            {description && <div id={descId} className="mt-0.5 text-[14px] break-words text-text-2">{description}</div>}
          </div>
          {dismissible && (
            <button type="button" onClick={onClose} aria-label="Close" className="-my-1.5 -mr-2 inline-flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-md text-text-3 hover:bg-surface-3 hover:text-text">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {asForm ? (
          <form noValidate onSubmit={submit} className="flex min-h-0 flex-auto flex-col">
            <button type="submit" data-dialog-default disabled={!onSubmit} tabIndex={-1} aria-hidden className="sr-only" />
            {content}
          </form>
        ) : (
          content
        )}
      </div>
    </div>
  );
}

/** Dropdown menu. Closes on an outside press or Escape, and the arrow keys move between the items. */
export function Menu({ trigger, children, align = "left", className }: { trigger: (open: boolean) => ReactNode; children: ReactNode | ((close: () => void) => ReactNode); align?: "left" | "right"; className?: string; floating?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const focusFirst = useRef(false);
  const menuId = useId();
  useFloating(open, triggerRef, listRef, { align });

  const button = () => triggerRef.current?.querySelector<HTMLElement>("button, a, [tabindex]") ?? null;
  const items = () => [...(listRef.current?.querySelectorAll<HTMLElement>("[role^=menuitem]:not([disabled])") ?? [])];
  const close = () => setOpen(false);

  useEffect(() => {
    const el = button();
    el?.setAttribute("aria-haspopup", "menu");
    el?.setAttribute("aria-expanded", String(open));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (focusFirst.current) (items()[0] ?? listRef.current?.querySelector<HTMLElement>(FOCUSABLE))?.focus();
    focusFirst.current = false;
    const away = (e: MouseEvent) => {
      if (pressedOutside(ref.current, e.target) || (e.target instanceof Element && e.target.closest("[data-float]") && !listRef.current?.contains(e.target) && !e.target.closest("[role=dialog]"))) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      button()?.focus();
      return;
    }
    if (triggerRef.current?.contains(e.target as Node) && e.key === "ArrowDown") {
      e.preventDefault();
      focusFirst.current = true;
      if (open) items()[0]?.focus();
      else setOpen(true);
      return;
    }
    if (!open || !listRef.current?.contains(e.target as Node) || (e.target as HTMLElement).matches("input, textarea, select")) return;
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (next === undefined || !list.length) return;
    e.preventDefault();
    list[(next + list.length) % list.length]?.focus();
  };

  return (
    <div ref={ref} className="relative inline-block" onKeyDown={onKeyDown}>
      <span
        ref={triggerRef}
        onClick={(e) => {
          if (!open && e.detail === 0) focusFirst.current = true;
          setOpen((o) => !o);
        }}
        className="block rounded-md"
      >
        {trigger(open)}
      </span>
      {open && (
        <Overlay>
          <div ref={listRef} id={menuId} role="menu" data-float style={FLOATING_STYLE} className={cn("scroll-thin pointer-events-auto min-w-48 overflow-y-auto rounded-lg border border-border bg-surface py-1 text-text shadow-pop", className)}>
            {typeof children === "function" ? children(close) : children}
          </div>
        </Overlay>
      )}
    </div>
  );
}

export function MenuItem({ children, onClick, href, danger, icon }: { children: ReactNode; onClick?: () => void; href?: string; danger?: boolean; icon?: ReactNode }) {
  const cls = cn("flex w-full items-center gap-2 px-3 py-1.5 text-left text-[14px] outline-none hover:bg-surface-3 focus-visible:bg-surface-3", danger ? "text-critical-ink" : "text-text");
  if (href) return <Link href={href} role="menuitem" className={cls}>{icon}{children}</Link>;
  return <button type="button" role="menuitem" onClick={onClick} className={cls}>{icon}{children}</button>;
}
