"use client";
/** The signed-in person, and the few helpers every branding page uses. */
import { createContext, useContext, useEffect, useState } from "react";
import { can, dayReport, isAdmin, isLead, openReport } from "@/lib/demos/nerve-dept-branding";
import type { BrandingData } from "@/lib/demos/nerve-dept-branding-types";
import { today } from "../../../session";
import { saveFile } from "../../main/host";
import { say } from "../../main/store";
import { act, useBranding } from "./store";

export const MeContext = createContext("");
/** Signs out, or opens one of the two windows the whole department shares */
export const FrameContext = createContext<{ signOut: () => void; openTheme: () => void }>({ signOut: () => {}, openTheme: () => {} });
export const useFrame = () => useContext(FrameContext);

export const useData = <T,>(pick: (d: BrandingData) => T) => useBranding((s) => pick(s.data));
export function useMe() {
  const id = useContext(MeContext);
  const me = useData((d) => d.users.find((u) => u.id === id) ?? d.users[0]);
  return { me, admin: isAdmin(me), lead: isLead(me), can: (capability: string) => can(me, capability) };
}

/** Today's report of the signed-in person, started if there is none yet. */
export function useTodaysReport() {
  const { me } = useMe();
  const report = useData((d) => dayReport(d, me.id, today()));
  const missing = !report;
  useEffect(() => { if (missing) act((d, now) => openReport(d, me.id, today(), now)); }, [missing, me.id]);
  return report;
}

/** The time, again every so often, for clocks that run on screen. Zero stops it. */
export function useNow(every: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!every) return;
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}

export function saveCsv(name: string, rows: (string | number)[][]) {
  saveFile(`${name}-${today()}.csv`, rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n"), "text/csv");
  say(`${name}.csv downloaded.`);
}

const en = (opts: Intl.DateTimeFormatOptions) => (at: string | Date) => new Date(typeof at === "string" && at.length === 10 ? `${at}T00:00:00` : at).toLocaleString("en-GB", opts);
export const dayMonth = en({ day: "numeric", month: "short" });
export const dayMonthYear = en({ day: "numeric", month: "short", year: "numeric" });
export const longDay = en({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const shortDay = en({ weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const clock = en({ hour: "numeric", minute: "2-digit", hour12: true });
export const dayClock = en({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
/** "2 hr", "45 m", "30 s" */
export function fmtHours(h: number): string {
  if (!isFinite(h) || h <= 0) return "0 hr";
  if (h >= 1) return `${Math.round(h * 10) / 10} hr`;
  return h * 60 >= 1 ? `${Math.round(h * 60)} m` : `${Math.max(1, Math.round(h * 3600))} s`;
}
