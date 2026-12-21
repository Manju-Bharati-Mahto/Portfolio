import { useEffect, useState } from "react";

const prefix = "portfolio.round.v1.";

// Keep the state and clock together. A closed window never consumes play time.
export function useRound<T>(slot: string, fresh: () => T) {
  const [initial] = useState(() => {
    try {
      const raw = localStorage.getItem(prefix + slot);
      if (raw) {
        const saved = JSON.parse(raw, (_, v) => v?.setValues instanceof Array ? new Set(v.setValues) : v);
        if (saved?.value != null && Number.isSafeInteger(saved.seconds) && saved.seconds >= 0)
          return { value: saved.value as T, seconds: saved.seconds as number };
      }
    } catch { /* Storage is optional. */ }
    return { value: fresh(), seconds: 0 };
  });
  const [value, setValue] = useState<T>(initial.value);
  return [value, setValue, initial.seconds] as const;
}

export function useCheckpoint(slot: string, value: unknown, seconds = 0) {
  useEffect(() => {
    const key = prefix + slot;
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify({ value, seconds }, (_, v) =>
        v instanceof Set ? { setValues: [...v] } : v));
    } catch {
      // Never restore an older position after a failed write.
      try { localStorage.removeItem(key); } catch { /* Private browsing */ }
    }
  }, [slot, value, seconds]);
}
