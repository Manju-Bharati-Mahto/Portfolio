"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** The layer above the page where dialogs, menus and drawers are drawn, so no card can clip them. */
const OverlayContext = createContext<HTMLElement | null>(null);
export const OverlayProvider = OverlayContext.Provider;
export const useOverlay = () => useContext(OverlayContext);

export function Overlay({ children }: { children: ReactNode }) {
  const host = useOverlay();
  return host ? createPortal(children, host) : null;
}

/** True when a press landed outside `el`. Floating panels live in another part of the page, so they count as inside. */
export function pressedOutside(el: HTMLElement | null, target: EventTarget | null) {
  return !!el && target instanceof Node && !el.contains(target) && !(target instanceof Element && target.closest("[data-float]"));
}
