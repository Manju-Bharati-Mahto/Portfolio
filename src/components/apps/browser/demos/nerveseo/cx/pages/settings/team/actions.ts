import { AppError, get, nowIso, run } from "../../../data/common";
import { isEmail, need, settle, withSettings } from "../../../data/settings";
import type { Role } from "../../../model/admin/people";
import { isTime, zoneOk } from "../../../model/admin/zone";
import type { SettingsSlice, SlaPolicy } from "../../../slices/settings";
import type { CxData } from "../../../store";
import { changeUserRoleAction, invite, leave } from "../users/actions";

export const inviteMemberAction = (_brand: string, email: string, role: Role, teamId: string | null) =>
  run(() => {
    if (!isEmail(email)) throw new AppError("Enter a valid email");
    invite({ email, role, teamId });
    return null;
  });
export async function updateMemberAction(brand: string, userId: string, patch: { role?: Role; teamId?: string | null }) {
  if (patch.role) return changeUserRoleAction(brand, userId, patch.role, get().settings.roleOf[userId] ?? null);
  return run(() => {
    const d = get(), agent = d.agents.find((a) => a.id === userId);
    if (!agent) throw new AppError("User not found in this brand.");
    settle("member.team", agent.name, (x) => ({ ...x, agents: x.agents.map((a) => (a.id === userId ? { ...a, teams: patch.teamId ? [patch.teamId, ...a.teams.slice(1).filter((t) => t !== patch.teamId)] : [] } : a)) }), patch.teamId ?? "No team");
    return null;
  });
}
export const removeMemberAction = (_brand: string, userId: string) => run(() => { leave(userId); return null; });

/** Adds a team and returns its name, which is also how tickets and people refer to it. */
export function addTeam(name: string, description: string) {
  settle("team.create", name, (d) => withSettings({ ...d, teams: [...d.teams, name] }, { teamInfo: { ...d.settings.teamInfo, [name]: { description, created_at: nowIso(), timezone: d.settings.hours.timezone, start: "09:00", end: "18:00" } } }));
  return name;
}
/** Changes a team's name everywhere it is used. With no new name the team is taken off those places. */
function retag(d: CxData, old: string, name: string | null): CxData {
  const to = (t: string | null | undefined) => (t === old ? name : (t ?? null)), s = d.settings;
  return withSettings({
    ...d,
    teams: d.teams.flatMap((t) => (t === old ? (name ? [name] : []) : [t])),
    agents: d.agents.map((a) => ({ ...a, teams: a.teams.flatMap((t) => (t === old ? (name ? [name] : []) : [t])) })),
    tickets: d.tickets.map((t) => (t.team === old ? { ...t, team: name } : t)),
  }, {
    sla: s.sla.map((r) => ({ ...r, team: to(r.team) })),
    rules: s.rules.map((r) => ({ ...r, actions: { ...r.actions, team: to(r.actions.team) } })),
    automations: s.automations.map((r) => ({ ...r, actions: { ...r.actions, team: to(r.actions.team) } })),
    quickActions: s.quickActions.map((r) => ({ ...r, actions: { ...r.actions, team: to(r.actions.team) } })),
    invites: s.invites.map((i) => ({ ...i, team: to(i.team) })),
    scorecards: s.scorecards.map((c) => ({ ...c, team_id: to(c.team_id) })),
  });
}
export const saveTeamAction = (_brand: string, input: { id?: string; name: string; description: string }) =>
  run(() => {
    const name = need(input.name, "Team name is required", 80), description = input.description.trim().slice(0, 300);
    if (get().teams.some((t) => t !== input.id && t.toLowerCase() === name.toLowerCase())) throw new AppError("A team with that name already exists.");
    if (!input.id) return { id: addTeam(name, description) };
    const old = input.id;
    settle("team.update", name, (d) => {
      const next = name === old ? d : retag(d, old, name), { [old]: info, ...rest } = next.settings.teamInfo;
      return withSettings(next, { teamInfo: { ...rest, [name]: { ...info, description } } });
    });
    return { id: name };
  });
export const deleteTeamAction = (_brand: string, id: string) => run(() => { settle("team.delete", id, (d) => retag(d, id, null)); return null; });

export const saveHoursAction = (_brand: string, input: SettingsSlice["hours"]) =>
  run(() => {
    if (!zoneOk(input.timezone)) throw new AppError("Unknown timezone");
    for (const h of input.hours) {
      if (!isTime(h.start) || !isTime(h.end)) throw new AppError("Use HH:MM");
      if (h.open && h.end <= h.start) throw new AppError("Closing time must be after opening time.");
    }
    if (input.holidays.some((h) => !/^\d{4}-\d{2}-\d{2}$/.test(h.date))) throw new AppError("Holiday dates must be YYYY-MM-DD");
    settle("team.hours", input.timezone, (d) => withSettings({ ...d, brand: { ...d.brand, timezone: input.timezone } }, { hours: input }), `${input.hours.filter((h) => h.open).length} open days`);
    return null;
  });
export const saveSlaAction = (_brand: string, input: SlaPolicy[]) =>
  run(() => {
    for (const m of input.flatMap((p) => [p.first_response_minutes, p.resolution_minutes])) if (m != null && !(Number.isInteger(m) && m >= 1 && m <= 525_600)) throw new AppError("Use whole minutes, up to a year.");
    const kept = input.filter((p) => p.first_response_minutes != null || p.resolution_minutes != null);
    settle("sla.policies", "SLA policies", (d) => withSettings(d, { slaPolicies: kept }), `${kept.length} set`);
    return null;
  });
