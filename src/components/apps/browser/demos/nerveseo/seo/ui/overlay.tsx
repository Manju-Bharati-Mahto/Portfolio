import { createContext, useContext, useLayoutEffect, type RefObject } from "react";

/**
 * Dialogs, menus and messages are drawn in one layer on top of the workspace, so cards cannot clip them
 * and they never leave the demo's own window.
 */
export const OverlayContext = createContext<HTMLElement | null>(null);
export const useOverlay = () => useContext(OverlayContext);

interface Options {
  align?: "left" | "right";
  matchWidth?: boolean;
  maxHeight?: number;
}
function place(el: HTMLElement, a: DOMRect, box: DOMRect, { align, matchWidth, maxHeight }: Options) {
  const [gutter, gap] = [8, 4];
  if (matchWidth) el.style.minWidth = `${a.width}px`;
  el.style.maxWidth = `${box.width - gutter * 2}px`;
  const cap = Math.min(maxHeight ?? box.height, box.height - gutter * 2);
  el.style.maxHeight = `${cap}px`;
  const below = box.bottom - a.bottom - gap - gutter;
  const above = a.top - box.top - gap - gutter;
  const under = Math.min(el.scrollHeight, cap) <= below || below >= above;
  el.style.maxHeight = `${Math.max(120, Math.min(cap, under ? below : above))}px`;
  const { width, height } = el.getBoundingClientRect();
  const left = (align === "right" ? a.right - width : a.left) - box.left;
  const top = (under ? a.bottom + gap : a.top - gap - height) - box.top;
  el.style.left = `${Math.max(gutter, Math.min(left, box.width - width - gutter))}px`;
  el.style.top = `${Math.max(gutter, Math.min(top, box.height - height - gutter))}px`;
}

/** Puts a panel under its button, or above when there is no room, and keeps it inside the window. */
export function useFloating(open: boolean, anchor: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>, { align = "left", matchWidth = false, maxHeight }: Options = {}) {
  const layer = useOverlay();
  useLayoutEffect(() => {
    const el = panel.current;
    if (!open || !el || !layer) return;
    const update = () => {
      const a = anchor.current?.getBoundingClientRect();
      if (a) place(el, a, layer.getBoundingClientRect(), { align, matchWidth, maxHeight });
    };
    update();
    const watch = new ResizeObserver(update);
    watch.observe(el);
    watch.observe(layer);
    document.addEventListener("scroll", update, true);
    return () => {
      watch.disconnect();
      document.removeEventListener("scroll", update, true);
    };
  }, [open, anchor, panel, align, matchWidth, maxHeight, layer]);
}
