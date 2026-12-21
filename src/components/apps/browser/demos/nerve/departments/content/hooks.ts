"use client";
/** Who is signed in, what time it is, and how a page reads and changes the records. */
import { createContext, useContext, useEffect, useState } from "react";
import type { ContentData } from "@/lib/demos/nerve-dept-content-desk";
import { deskUser } from "@/lib/demos/nerve-dept-content-desk";
import type { QrData, QrStep } from "@/lib/demos/nerve-dept-content-qrrules";
import type { Step } from "@/lib/demos/nerve-dept-content-work";
import { uid } from "../../../session";
import { getErrorMessage, useSearchParams } from "../../main/host";
import { say } from "../../main/store";
import { useContent } from "./store";

export const MeContext = createContext("");
export const useData = () => useContent((s) => s.data);
/** The signed-in person, with what the desk lets them do. */
export function useMe() {
  const id = useContext(MeContext);
  return deskUser(useData(), id);
}

/** Moves on once a minute so countdowns stay true, and at once when something changes. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const t = setInterval(tick, 60_000), off = useContent.subscribe(tick);
    return () => { clearInterval(t); off(); };
  }, []);
  return now;
}

/** Runs one step on the records. A step that isn't allowed changes nothing, and its reason is shown. */
export function useStep() {
  const me = useContext(MeContext);
  const [error, setError] = useState<string | null>(null);
  function run(step: (d: ContentData, s: Step) => ContentData, message?: string): boolean {
    try {
      useContent.getState().change((d) => step(d, { me, now: new Date().toISOString(), id: uid }));
      setError(null);
      if (message) say(message);
      return true;
    } catch (e) {
      setError(getErrorMessage(e, "That did not work."));
      return false;
    }
  }
  const runQr = (step: (q: QrData, s: QrStep) => QrData, message?: string) => run((d, s) => ({ ...d, qr: step(d.qr, { ...s, me }) }), message);
  return { run, runQr, error, setError };
}

/** A filter that is still there when you come back to the page. */
const kept = new Map<string, unknown>();
export function useKept<T>(key: string, start: T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(() => (kept.has(key) ? (kept.get(key) as T) : start));
  return [value, (next) => { kept.set(key, next); setValue(next); }];
}

/** One part of the address after the "?", and how to change it without losing the others. */
export function useParam(key: string): [string | null, (value: string | null, replace?: boolean) => void] {
  const [params, setParams] = useSearchParams();
  return [params.get(key), (value, replace) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace });
  }];
}
