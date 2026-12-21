

export type SlaTicket = { status: string; first_response_due: string | null; resolution_due: string | null; first_response_at: string | null; resolved_at: string | null };
export type SlaClock = { state: "met" | "breached" | "running" | "paused" | "n/a"; due: string | null; remainingMs: number | null; late: boolean };

const DONE = new Set(["solved", "closed"]);
function clock(due: string | null, doneAt: string | null, active: boolean, now: number): SlaClock {
  if (!due) return { state: "n/a", due: null, remainingMs: null, late: false };
  const d = new Date(due).getTime();
  if (doneAt) {
    const late = new Date(doneAt).getTime() > d;
    return { state: late ? "breached" : "met", due, remainingMs: null, late };
  }
  if (!active) return { state: "paused", due, remainingMs: null, late: false };
  return { state: now > d ? "breached" : "running", due, remainingMs: d - now, late: now > d };
}

export function slaStatus(t: SlaTicket, now: Date | number = Date.now()) {
  const n = typeof now === "number" ? now : now.getTime();
  const open = !DONE.has(t.status);
  const firstResponse = open || t.first_response_at ? clock(t.first_response_due, t.first_response_at, open, n) : { state: "n/a" as const, due: t.first_response_due, remainingMs: null, late: false };
  const resolution = clock(t.resolution_due, t.resolved_at, open, n);
  const breached: ("first_response" | "resolution")[] = [];
  if (firstResponse.state === "breached") breached.push("first_response");
  if (resolution.state === "breached") breached.push("resolution");
  return { firstResponse, resolution, breached };
}

export function formatSpan(ms: number) {
  const m = Math.round(Math.abs(ms) / 60_000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h${m % 60 ? ` ${m % 60}m` : ""}`;
  return `${Math.floor(h / 24)}d${h % 24 ? ` ${h % 24}h` : ""}`;
}
