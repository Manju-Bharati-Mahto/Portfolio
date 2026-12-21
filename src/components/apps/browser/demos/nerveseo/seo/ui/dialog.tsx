import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { Link } from "../router";
import { Callout } from "./feedback";
import { useFloating, useOverlay } from "./overlay";

const STOPS = "button:not(:disabled), a[href], input:not(:disabled):not([type=hidden]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])";
const FIELD = "[data-autofocus], input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not(:disabled):not([readonly]), textarea:not(:disabled):not([readonly]), select:not(:disabled)";
const visible = (root: HTMLElement | null, selector: string) => [...(root?.querySelectorAll<HTMLElement>(selector) ?? [])].filter((el) => el.getClientRects().length > 0);

const WIDTHS = { sm: "@2xl:max-w-sm", md: "@2xl:max-w-lg", lg: "@2xl:max-w-2xl", xl: "@2xl:max-w-4xl", full: "@2xl:max-w-[min(1200px,calc(100%-2rem))]" };

/** Widths for a panel that sits on the right side */
const SIDES = { md: "max-w-[760px]", lg: "max-w-[860px]" };

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Actions on the left of the footer, such as Delete or Reset */
  footerStart?: ReactNode;
  error?: ReactNode;
  size?: keyof typeof WIDTHS;
  /** Shows it as a full-height panel on the right */
  side?: keyof typeof SIDES;
  /** Buttons beside the close button */
  actions?: ReactNode;
  /** false: Escape, the X and a click outside do nothing */
  dismissible?: boolean;
  /** Wraps the body and footer in a form. Buttons with type="submit", or Enter, call it. */
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  initialFocus?: "first-field" | "none";
}

/** A dialog inside the workspace: a centred card, or a sheet from the bottom on phones. */
export function Dialog(props: DialogProps) {
  const layer = useOverlay();
  return props.open && layer ? createPortal(<Panel {...props} />, layer) : null;
}

function Panel(props: DialogProps) {
  const { onClose, title, description, children, footer, footerStart, error, size = "md", side, actions, dismissible = true, onSubmit, initialFocus = "first-field" } = props;
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [titleId, descId] = [useId(), useId()];
  // Read before the fields inside can take the focus
  const [before] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => {
    if (!box.current?.contains(document.activeElement)) ((initialFocus === "first-field" && visible(body.current, FIELD)[0]) || box.current)?.focus();
    return () => before?.focus();
  }, [initialFocus, before]);
  const close = () => dismissible && onClose();
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // React sends the key on to the dialog or menu this one was opened from. Only the top one should answer.
    e.stopPropagation();
    if (e.key === "Escape" && !e.defaultPrevented) return close();
    if (e.key !== "Tab") return;
    const stops = visible(e.currentTarget, STOPS);
    const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement !== edge && document.activeElement !== e.currentTarget) return;
    e.preventDefault();
    (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
  };
  const hasBody = children != null && children !== false && children !== "";
  const content = (
    <>
      {hasBody && <div ref={body} className="scroll-thin relative min-h-0 flex-auto overflow-y-auto overscroll-contain px-5 py-4">{children}</div>}
      {error && <div role="alert" className={cn("shrink-0 px-5 pb-3", !hasBody && "pt-3")}><Callout tone="critical">{error}</Callout></div>}
      {(footer || footerStart) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-(--n-border) px-5 py-3">
          {footerStart && <div className="mr-auto flex flex-wrap items-center gap-2">{footerStart}</div>}
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">{footer}</div>
        </div>
      )}
    </>
  );
  return (
    <div className={cn("pointer-events-auto absolute inset-0 z-40 flex bg-black/40", side ? "justify-end" : "items-end justify-center @2xl:items-center")} onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }} onClick={(e) => e.stopPropagation()}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cn(
          "flex w-full flex-col overflow-hidden border-(--n-border) bg-(--n-surface) text-left text-(--n-text) shadow-(--n-shadow-lg) !outline-none",
          side ? cn("h-full @2xl:border-l", SIDES[side]) : cn("max-h-[92%] rounded-t-2xl border-t @2xl:w-[calc(100%-2rem)] @2xl:rounded-xl @2xl:border", WIDTHS[size], size === "full" && "h-[92%]"),
        )}
      >
        <div className={cn("flex shrink-0 items-start gap-3 px-5 py-4", (hasBody || error) && "border-b border-(--n-border)")}>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[17px] leading-snug font-semibold break-words">{title}</h2>
            {description && <div id={descId} className="mt-0.5 text-[14px] break-words text-(--n-text-2)">{description}</div>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
          {dismissible && (
            <button type="button" onClick={onClose} aria-label="Close" className="-my-1.5 -mr-2 inline-flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-md text-(--n-text-3) hover:bg-(--n-surface-3) hover:text-(--n-text)">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {"onSubmit" in props ? (
          <form
            noValidate
            className="flex min-h-0 flex-auto flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.target === e.currentTarget) onSubmit?.(e);
            }}
          >
            {content}
          </form>
        ) : (
          content
        )}
      </div>
    </div>
  );
}

/** A dropdown. Click the trigger to open it. Escape or a click outside closes it, and arrow keys move between items. */
export function Menu({ trigger, children, align = "left", className }: { trigger: (open: boolean) => ReactNode; children: ReactNode | ((close: () => void) => ReactNode); align?: "left" | "right"; className?: string }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const focusFirst = useRef(false);
  const layer = useOverlay();
  const id = useId();
  useFloating(open, anchor, list, { align });
  const items = () => visible(list.current, "[role=menuitem]:not(:disabled)");
  const focusTrigger = () => anchor.current?.querySelector<HTMLElement>(STOPS)?.focus();
  useEffect(() => {
    const button = anchor.current?.querySelector("button, a");
    button?.setAttribute("aria-haspopup", "menu");
    button?.setAttribute("aria-expanded", String(open));
  });
  useEffect(() => {
    if (!open) return;
    if (focusFirst.current) (visible(list.current, "[role=menuitem]:not(:disabled)")[0] ?? visible(list.current, STOPS)[0])?.focus();
    focusFirst.current = false;
    const outside = (e: PointerEvent) => !anchor.current?.contains(e.target as Node) && !list.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const close = () => setOpen(false);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      e.preventDefault();
      close();
      return focusTrigger();
    }
    if (anchor.current?.contains(e.target as Node)) {
      if (e.key !== "ArrowDown") return;
      e.preventDefault();
      focusFirst.current = true;
      return open ? items()[0]?.focus() : setOpen(true);
    }
    if (!open || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (next === undefined || !all.length) return;
    e.preventDefault();
    all[(next + all.length) % all.length]?.focus();
  };
  return (
    <div className="relative inline-block" onKeyDown={onKeyDown}>
      <span
        ref={anchor}
        className="block rounded-md"
        onClick={(e) => {
          if (!open && e.detail === 0) focusFirst.current = true;
          setOpen((o) => !o);
        }}
      >
        {trigger(open)}
      </span>
      {open && layer && createPortal(
        <div ref={list} id={id} role="menu" onClick={(e) => e.stopPropagation()} className={cn("pointer-events-auto absolute z-50 w-max min-w-48 overflow-y-auto overscroll-contain rounded-lg border border-(--n-border) bg-(--n-surface) py-1 text-(--n-text) shadow-(--n-shadow-md)", className)}>
          {typeof children === "function" ? children(close) : children}
        </div>,
        layer,
      )}
    </div>
  );
}

export function MenuItem({ children, onClick, href, danger, icon }: { children: ReactNode; onClick?: () => void; href?: string; danger?: boolean; icon?: ReactNode }) {
  const cls = cn("flex w-full items-center gap-2 px-3 py-1.5 text-left text-[14px] hover:bg-(--n-surface-3) focus-visible:bg-(--n-surface-3)", danger ? "text-(--n-critical-ink)" : "text-(--n-text)");
  if (href) return <Link href={href} role="menuitem" className={cls}>{icon}{children}</Link>;
  return <button type="button" role="menuitem" onClick={onClick} className={cls}>{icon}{children}</button>;
}
