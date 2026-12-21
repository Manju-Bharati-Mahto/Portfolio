import { useLayoutEffect, useRef, useState } from "react";
import type { Size } from "./geometry";

/** Measures an element, ignoring any transform, and keeps up as it resizes. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      // A hidden or minimized window measures zero. Keep the last real size instead.
      if (el.clientWidth && el.clientHeight) setSize((s) => (s?.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, size] as const;
}
