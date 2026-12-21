"use client";
import { createContext, useContext, useEffect, useRef, type ComponentProps, type RefObject } from "react";
import { Logo } from "../main/shell/Logo";
import type { DemoProps } from "../../kit";

/** The scrolling box the page lives in, which plays the part of the browser's own window. */
export interface Place {
  page: RefObject<HTMLDivElement | null>;
  go: DemoProps["go"];
}
export const PageContext = createContext<Place>({ page: { current: null }, go: () => {} });

export const clamp = (value: number, max = 1) => Math.max(0, Math.min(max, value));

/** Scrolls only the page, never the desktop around it. */
export function useJump() {
  const { page } = useContext(PageContext);
  return (id: string) => {
    const box = page.current;
    const target = box?.querySelector<HTMLElement>(`#${id}`);
    if (!box || !target) return;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const top = id === "top" ? 0 : box.scrollTop + target.getBoundingClientRect().top - box.getBoundingClientRect().top - margin;
    box.scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
}

/** A link to another page of this site, or to a part of this one when `to` starts with "#". */
export function To({ to, onClick, children, ...rest }: Omit<ComponentProps<"a">, "href"> & { to: string }) {
  const { go } = useContext(PageContext);
  const jump = useJump();
  return (
    <a
      {...rest}
      href={to}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
        if (to.startsWith("#")) jump(to.slice(1));
        else go(to);
      }}
    >
      {children}
    </a>
  );
}

/** Calls `update` with the page's height and top edge, at most once a frame, whenever it scrolls or changes size. */
export function useScroll(update: (height: number, top: number) => void) {
  const { page } = useContext(PageContext);
  const latest = useRef(update);
  useEffect(() => { latest.current = update; });
  useEffect(() => {
    const box = page.current;
    if (!box) return;
    let frame = 0;
    const schedule = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        if (box.clientHeight) latest.current(box.clientHeight, box.getBoundingClientRect().top);
      });
    };
    const watch = new ResizeObserver(schedule);
    watch.observe(box);
    if (box.firstElementChild) watch.observe(box.firstElementChild);
    box.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => { cancelAnimationFrame(frame); watch.disconnect(); box.removeEventListener("scroll", schedule); };
  }, [page]);
}

export const Brand = () => <span><Logo className="block h-auto w-full" /></span>;
