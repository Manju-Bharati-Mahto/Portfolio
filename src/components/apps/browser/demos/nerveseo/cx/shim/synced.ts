import { useState } from "react";

const same = (a: unknown, b: unknown) => Object.is(a, b) || (typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));

/** State the visitor can change, which starts over whenever the value it came from changes. */
export function useSynced<T>(value: T) {
  const [state, setState] = useState<T>(value);
  const [from, setFrom] = useState<T>(value);
  if (!same(from, value)) {
    setFrom(value);
    setState(value);
  }
  return [state, setState] as const;
}

/** Runs `reset` while drawing when a value differs from the last drawing, so the old state never shows. */
export function useChange(value: unknown, reset: () => void) {
  const [from, setFrom] = useState(value);
  if (!same(from, value)) {
    setFrom(value);
    reset();
  }
}
