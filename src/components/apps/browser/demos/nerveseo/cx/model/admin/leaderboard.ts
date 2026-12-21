import type { CxData } from "../../store";
import { avgFirstResponse, avgResolution, csat, slaCompliance, type SlaTargetsMinutes, type TicketTimes } from "../insights/metrics";
import { listMembers } from "./people";

export const LEADERBOARD_DAYS = [7, 30, 90] as const;

export type LeaderMember = { id: string; name: string; email: string; role: string };
export type LeaderTicket = TicketTimes & { assignee_id: string | null; csat: number | null };
export type LeaderRow = {
  rank: number; id: string; name: string; email: string; role: string;
  replies: number; assigned: number; solved: number;
  frt: number | null; art: number | null; sla: number | null; csat: number | null; csatN: number; qa: number | null;
};

export function rankLeaders(
  members: LeaderMember[], tickets: LeaderTicket[], replies: Map<string, number>, qa: Map<string, number>,
  now: Date, policies: SlaTargetsMinutes = {},
): LeaderRow[] {
  const rows = members.map((m) => {
    const ts = tickets.filter((t) => t.assignee_id === m.id);
    const c = csat(ts.flatMap((t) => (t.csat != null ? [Number(t.csat)] : [])));
    return {
      rank: 0, id: m.id, name: m.name, email: m.email, role: m.role,
      replies: replies.get(m.id) ?? 0,
      assigned: ts.length,
      solved: ts.filter((t) => t.resolved_at).length,
      frt: avgFirstResponse(ts),
      art: avgResolution(ts),
      sla: ts.length ? slaCompliance(ts, now, policies).rate : null,
      csat: c.score, csatN: c.n,
      qa: qa.get(m.id) ?? null,
    };
  });
  rows.sort((a, b) => b.solved - a.solved || b.replies - a.replies || (a.frt ?? Infinity) - (b.frt ?? Infinity) || a.name.localeCompare(b.name));
  // Equal work shares a rank, and nobody without activity is ranked
  let rank = 0;
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    const active = r.solved + r.replies + r.assigned > 0;
    if (!active) return;
    rank = prev && prev.solved === r.solved && prev.replies === r.replies && prev.frt === r.frt ? rank : i + 1;
    r.rank = rank;
  });
  return rows;
}

export const slaTargetMap = (d: CxData): SlaTargetsMinutes => Object.fromEntries(d.settings.slaPolicies.map((p) => [p.priority, { firstResponse: p.first_response_minutes, resolution: p.resolution_minutes }]));

/** Everyone in the brand with their work in the last days, best first. */
export function getLeaderboard(d: CxData, days: number, now = new Date()) {
  const from = new Date(now.getTime() - days * 86_400_000).toISOString();
  const members = listMembers(d).map((m) => ({ id: m.user_id, name: m.name, email: m.email, role: m.owner ? "owner" : m.role }));
  const replies = new Map<string, number>(), qa = new Map<string, number>();
  for (const m of d.messages) if (m.direction === "out" && m.author_user_id && m.created_at >= from) replies.set(m.author_user_id, (replies.get(m.author_user_id) ?? 0) + 1);
  for (const m of members) {
    const scores = d.settings.reviews.flatMap((r) => (r.agent_id === m.id && r.score != null && r.submitted_at && r.submitted_at >= from ? [r.score] : []));
    if (scores.length) qa.set(m.id, scores.reduce((a, b) => a + b, 0) / scores.length);
  }
  const tickets = d.tickets.filter((t) => t.assignee_id && (t.created_at >= from || (t.resolved_at ?? "") >= from));
  return rankLeaders(members, tickets, replies, qa, now, slaTargetMap(d));
}
