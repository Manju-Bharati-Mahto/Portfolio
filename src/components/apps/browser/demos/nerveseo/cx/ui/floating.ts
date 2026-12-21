"use client";

import { type CSSProperties, type RefObject, useLayoutEffect } from "react";
import { useOverlay } from "../shim/overlay";

/**
 * Places a dropdown panel next to its button inside the demo's window: below when there is room, above
 * otherwise, and only as tall as fits. The panel must be drawn inside <Overlay> with `data-float`.
 */
export const FLOATING_STYLE: CSSProperties = { position: "absolute", inset: "auto", margin: 0, zIndex: 70 };

export function useFloating(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  opts: { align?: "left" | "right"; matchWidth?: boolean; maxHeight?: number; prefer?: "below" | "above" } = {},
) {
  const { align = "left", matchWidth = false, maxHeight, prefer = "below" } = opts;
  const host = useOverlay();
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel || !host) return;
    const position = () => {
      const anchor = anchorRef.current?.getBoundingClientRect();
      if (!anchor) return;
      const box = host.getBoundingClientRect();
      const [gutter, gap, vh, vw] = [8, 4, box.height, box.width];
      const [top0, bottom0, left0, right0] = [anchor.top - box.top, anchor.bottom - box.top, anchor.left - box.left, anchor.right - box.left];
      if (matchWidth) panel.style.minWidth = `${anchor.width}px`;
      panel.style.maxWidth = `${vw - gutter * 2}px`;
      const below = vh - bottom0 - gap - gutter;
      const above = top0 - gap - gutter;
      const cap = Math.min(maxHeight ?? vh, vh - gutter * 2);
      panel.style.maxHeight = `${cap}px`;
      const natural = Math.min(panel.scrollHeight, cap);
      const goBelow = prefer === "below" ? natural <= below || below >= above : !(natural <= above || above >= below);
      panel.style.maxHeight = `${Math.max(120, Math.min(cap, goBelow ? below : above))}px`;
      const { width, height } = panel.getBoundingClientRect();
      const left = align === "right" ? right0 - width : left0;
      const top = goBelow ? bottom0 + gap : top0 - gap - height;
      panel.style.left = `${Math.max(gutter, Math.min(left, vw - width - gutter))}px`;
      panel.style.top = `${Math.max(gutter, Math.min(top, vh - height - gutter))}px`;
    };
    position();
    const watch = new ResizeObserver(position);
    watch.observe(panel);
    watch.observe(host);
    document.addEventListener("scroll", position, true);
    return () => {
      watch.disconnect();
      document.removeEventListener("scroll", position, true);
    };
  }, [open, host, align, matchWidth, maxHeight, prefer, anchorRef, panelRef]);
}
