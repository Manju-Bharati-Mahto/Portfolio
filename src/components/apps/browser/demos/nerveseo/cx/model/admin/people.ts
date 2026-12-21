import type { CxData } from "../../store";
import type { CustomRoleRow, Role, UserGroup } from "../../slices/settings";
import { agentName } from "../../data/common";

export type { Role, UserGroup };
export type Member = { id: string; user_id: string; name: string; email: string; role: Role; team_id: string | null; team_name: string | null; created_at: string; owner: boolean };
export type Team = { id: string; name: string; description: string; members: number; created_at: string };
export type CustomRole = CustomRoleRow & { members: number };
export type UserRow = {
  id: string; userId: string | null; inviteId: string | null; name: string; email: string; role: Role | "owner"; customRole: string | null; customRoleId: string | null; team: string | null; verified: boolean;
  createdBy: string | null; createdAt: string; owner: boolean; expiresAt: string | null; tabs?: string[] | null; items?: string[] | null;
};

export const isOwner = (d: CxData, id: string) => d.agents.some((a) => a.id === id && a.role === "owner");
/** Teams are known by their name, so the name is also the id. */
export const listTeams = (d: CxData): Team[] => d.teams.map((name) => ({ id: name, name, description: d.settings.teamInfo[name]?.description ?? "", members: d.agents.filter((a) => a.teams.includes(name)).length, created_at: d.settings.teamInfo[name]?.created_at ?? d.agents[0].created_at }));

export const listMembers = (d: CxData): Member[] =>
  d.agents.map((a) => ({ id: a.id, user_id: a.id, name: a.name, email: a.email, role: a.role === "owner" ? "admin" : a.role, team_id: a.teams[0] ?? null, team_name: a.teams[0] ?? null, created_at: a.created_at, owner: isOwner(d, a.id) }))
    .sort((a, b) => Number(b.owner) - Number(a.owner) || a.created_at.localeCompare(b.created_at));

export const listRoles = (d: CxData): CustomRole[] => d.settings.roles.map((r) => ({ ...r, members: Object.values(d.settings.roleOf).filter((id) => id === r.id).length }));
export const memberRoles = (d: CxData): Record<string, string> => d.settings.roleOf;

export function listUsers(d: CxData): UserRow[] {
  const s = d.settings, roleName = (id: string | null | undefined) => s.roles.find((r) => r.id === id)?.name ?? null;
  return [
    ...listMembers(d).map((m) => ({ id: m.id, userId: m.id, inviteId: null, name: m.name, email: m.email, role: m.owner ? ("owner" as const) : m.role, customRole: roleName(s.roleOf[m.id]), customRoleId: s.roleOf[m.id] ?? null, team: m.team_name, verified: true, createdBy: m.owner ? null : agentName(d, d.me), createdAt: m.created_at, owner: m.owner, expiresAt: null, tabs: s.access[m.id]?.tabs ?? null, items: s.access[m.id]?.items ?? null })),
    ...s.invites.map((i) => ({ id: i.id, userId: null, inviteId: i.id, name: i.name, email: i.email, role: i.role, customRole: roleName(i.customRoleId), customRoleId: i.customRoleId, team: i.team, verified: false, createdBy: agentName(d, i.createdBy), createdAt: i.createdAt, owner: false, expiresAt: i.expiresAt, tabs: i.tabs, items: i.items })),
  ];
}
/** People with an account in another project who could be added here. */
export const CANDIDATES = [{ id: "x-farah", name: "Farah Siddiqui", email: "farah@riverside.demo", brands: "Riverside Alumni Office" }, { id: "x-joel", name: "Joel D'Costa", email: "joel@riverside.demo", brands: "Riverside Alumni Office" }, { id: "x-tara", name: "Tara Bose", email: "tara@riverside.demo", brands: "Riverside Alumni Office" }];
export const existingUserCandidates = (d: CxData) => CANDIDATES.filter((c) => !d.agents.some((a) => a.email === c.email));
