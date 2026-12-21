"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CxAgent } from "@/lib/demos/nerveseo-cx";
import { edit, useData } from "../data/common";

const dot = (status: string) => (status === "available" ? "bg-good" : status === "break" ? "bg-warning" : "bg-text-3");

/** "Status" in the profile menu: automatic presence, or a status the person picks. */
export function AgentStatusSection() {
  const d = useData();
  const mine = d.agents.find((a) => a.id === d.me)!;
  const current = d.inbox.autoPresence ? "auto" : mine.statusName;
  const pick = (choice: string, status: CxAgent["status"]) =>
    edit((x) => ({ ...x, inbox: { ...x.inbox, autoPresence: choice === "auto" }, agents: x.agents.map((a) => (a.id === x.me ? { ...a, status, statusName: choice === "auto" ? "Available" : choice } : a)) }));
  const row = (id: string, label: string, status: CxAgent["status"], hint?: string) => (
    <button key={id} type="button" role="menuitemradio" aria-checked={current === id} onClick={() => pick(id, status)} className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-[14px] text-text hover:bg-surface-2">
      <span className={cn("h-2 w-2 shrink-0 rounded-full", id === "auto" ? "bg-link" : dot(status))} />
      <span className="min-w-0 flex-1"><span className="block">{label}</span>{hint && <span className="block text-[12.5px] text-text-3">{hint}</span>}</span>
      {current === id && <Check className="h-3.5 w-3.5 text-link" />}
    </button>
  );
  return (
    <div className="mb-1 border-b border-border pb-1.5" role="group" aria-label="Your status">
      <div className="flex items-center gap-2 px-3 pt-1 pb-1.5 text-[12.5px] font-semibold tracking-[0.08em] text-text-3 uppercase">
        Status <span className={cn("ml-auto h-2 w-2 rounded-full", dot(mine.status))} /> <span className="tracking-normal text-text-2 normal-case">{mine.statusName}{d.inbox.autoPresence ? " · auto" : ""}</span>
      </div>
      {row("auto", "Automatic", "available", "Available while you're using Nerve Signal, Offline when you're away")}
      {row("Available", "Available", "available")}
      {d.settings.statuses.map((s) => row(s.name, s.name, s.available ? "available" : "break"))}
      {row("Offline", "Offline", "offline")}
    </div>
  );
}
