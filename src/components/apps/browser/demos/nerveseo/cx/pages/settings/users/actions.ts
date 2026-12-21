import { ORIGIN } from "../../../model/inbox/links";
import type { CxAgent } from "@/lib/demos/nerveseo-cx";
import { AppError, get, newId, nowIso, run } from "../../../data/common";
import { isEmail, need, settle, withSettings } from "../../../data/settings";
import { CANDIDATES, isOwner, listRoles, type Role } from "../../../model/admin/people";
import { parseCsv } from "../../../model/admin/pure/fields";
import { parseUserImport } from "../../../model/admin/pure/permissions";
import { cleanUserGroup, validateAllowlist } from "../../../model/admin/pure/settings";
import { cleanItems, cleanTabs } from "../../../model/admin/tab-access";
import { CX_ALL_PAGES } from "../../../shell/cx-nav";
import { addTeam } from "../team/actions";
import type { CxData } from "../../../store";

interface Access { tabs?: string[] | null; items?: string[] | null }
interface InviteInput extends Access { email: string; role: Role; customRoleId?: string | null; teamId?: string | null; seo?: boolean }
const ROLES: Role[] = ["admin", "supervisor", "agent", "viewer"];
export const NO_MAIL = "This demo does not send email.";
const PAGES = CX_ALL_PAGES.map((p) => p.href);

const access = (role: Role, a: Access) => (role === "admin" ? { tabs: null, items: null } : { tabs: cleanTabs(a.tabs), items: cleanItems(a.items, PAGES) });
const checkRole = (role: Role) => {
  if (!ROLES.includes(role)) throw new AppError("Choose a role.");
};
const omit = <T,>(map: Record<string, T>, key: string) => Object.fromEntries(Object.entries(map).filter(([k]) => k !== key));

/** Adds a person to the brand. They start offline and outside the queue, like any new account. */
export function join(d: CxData, p: { id: string; name: string; email: string; role: Role; team: string | null; customRoleId: string | null } & Access): CxData {
  const agent: CxAgent = { id: p.id, name: p.name, email: p.email, role: p.role, teams: p.team ? [p.team] : [], status: "offline", statusName: "Offline", inQueue: p.role === "agent", paused: false, created_at: nowIso() };
  const s = d.settings;
  return withSettings({ ...d, agents: [...d.agents, agent] }, {
    roleOf: p.customRoleId ? { ...s.roleOf, [p.id]: p.customRoleId } : s.roleOf,
    access: { ...s.access, [p.id]: access(p.role, p) },
    agentInfo: { ...s.agentInfo, [p.id]: { capacity: null, officeStart: null, officeEnd: null, timezone: null, since: nowIso(), pausedBy: null } },
    invites: s.invites.filter((i) => i.email !== p.email),
  });
}

/** Someone with an account elsewhere joins at once. Anyone else gets an invite, which here is only a link on screen. */
export function invite(input: InviteInput): { added: boolean; link: string | null; emailed: boolean; emailError: string | null } {
  const email = input.email.trim().toLowerCase(), d = get();
  if (!isEmail(email)) throw new AppError("Enter a valid email address.");
  checkRole(input.role);
  if (d.agents.some((a) => a.email.toLowerCase() === email)) throw new AppError("That person already works on this brand.");
  const team = input.teamId || null, customRoleId = input.customRoleId || null;
  const known = CANDIDATES.find((c) => c.email === email);
  if (known) {
    settle("member.add", known.name, (x) => join(x, { ...known, role: input.role, team, customRoleId, tabs: input.tabs, items: input.items }), input.role);
    return { added: true, link: null, emailed: false, emailError: null };
  }
  const id = d.settings.invites.find((i) => i.email === email)?.id ?? newId();
  const row = { id, name: email.split("@")[0], email, role: input.role, customRoleId, team, createdBy: d.me, createdAt: nowIso(), expiresAt: new Date(Date.now() + 14 * 86_400_000).toISOString(), ...access(input.role, input) };
  settle("member.invite", email, (x) => withSettings(x, { invites: [...x.settings.invites.filter((i) => i.id !== id), row] }), input.role);
  return { added: false, link: `${ORIGIN}/invite/demo-${id}`, emailed: false, emailError: NO_MAIL };
}

export const inviteUserAction = (_brand: string, input: InviteInput) => run(() => invite(input));
export const createUserAction = (_brand: string, input: InviteInput & { name: string; password: string }) =>
  run(() => {
    const email = input.email.trim().toLowerCase();
    if (!isEmail(email)) throw new AppError("Enter a valid email address.");
    const name = need(input.name, "Enter the person's name.", 80);
    checkRole(input.role);
    if (input.password.length < 10 || input.password.length > 128) throw new AppError("Use 10 to 128 characters for the password.");
    if (get().agents.some((a) => a.email === email) || CANDIDATES.some((c) => c.email === email)) throw new AppError("That email already has a Nerve Signal account. Use “Send an invite link” to add them; they keep their own password.");
    settle("member.create", name, (d) => join(d, { id: newId(), name, email, role: input.role, team: input.teamId || null, customRoleId: input.customRoleId || null, tabs: input.tabs, items: input.items }), input.role);
    return { emailed: false, emailError: NO_MAIL };
  });
export const revokeInviteAction = (_brand: string, inviteId: string) =>
  run(() => {
    const row = get().settings.invites.find((i) => i.id === inviteId);
    settle("member.invite_revoke", row?.email ?? "", (d) => withSettings(d, { invites: d.settings.invites.filter((i) => i.id !== inviteId) }));
    return null;
  });
export const addExistingUsersAction = (_brand: string, userIds: string[], role: Role, customRoleId: string | null) =>
  run(() => {
    checkRole(role);
    const people = CANDIDATES.filter((c) => userIds.includes(c.id) && !get().agents.some((a) => a.email === c.email));
    if (!people.length) throw new AppError("Pick at least one person.");
    settle("member.add", people.map((p) => p.name).join(", "), (d) => people.reduce((x, p) => join(x, { ...p, role, team: null, customRoleId }), d), role);
    return people.length;
  });
export const changeUserRoleAction = (_brand: string, userId: string, role: Role, customRoleId: string | null, rights?: Access) =>
  run(() => {
    checkRole(role);
    const d = get(), agent = d.agents.find((a) => a.id === userId);
    if (!agent) throw new AppError("User not found in this brand.");
    if (isOwner(d, userId)) throw new AppError("The brand owner's role can't be changed.");
    settle("member.role", agent.name, (x) => withSettings({ ...x, agents: x.agents.map((a) => (a.id === userId ? { ...a, role, inQueue: role === "agent" } : a)) }, {
      roleOf: customRoleId ? { ...x.settings.roleOf, [userId]: customRoleId } : omit(x.settings.roleOf, userId),
      access: rights ? { ...x.settings.access, [userId]: access(role, rights) } : x.settings.access,
    }), role);
    return null;
  });

/** Takes someone off the brand. What they wrote stays; their open tickets and tasks go back to the team. */
export function leave(userId: string) {
  const d = get(), agent = d.agents.find((a) => a.id === userId);
  if (!agent) throw new AppError("User not found in this brand.");
  if (userId === "u-sana") throw new AppError("The demo manager account can't be removed.");
  if (isOwner(d, userId)) throw new AppError("The brand owner can't be removed.");
  settle("member.remove", agent.name, (x) => withSettings({
    ...x,
    agents: x.agents.filter((a) => a.id !== userId),
    tickets: x.tickets.map((t) => (t.assignee_id === userId && !t.resolved_at ? { ...t, assignee_id: null } : t)),
    tasks: x.tasks.map((t) => (t.assignee_id === userId && !t.completed_at ? { ...t, assignee_id: null } : t)),
  }, { roleOf: omit(x.settings.roleOf, userId), access: omit(x.settings.access, userId), userGroups: x.settings.userGroups.map((g) => ({ ...g, memberIds: g.memberIds.filter((m) => m !== userId) })) }));
}
export const removeUserAction = (_brand: string, userId: string) => run(() => { leave(userId); return null; });

export function importPeople(csv: string) {
  const { rows, errors } = parseUserImport(parseCsv(csv), get().settings.roles.map((r) => r.name));
  if (!rows.length) throw new AppError(errors[0] ?? "No rows found. Use columns: email, role, team.");
  let added = 0, invited = 0;
  const skipped: string[] = [];
  for (const r of rows.slice(0, 500)) {
    try {
      const teamId = r.team ? (get().teams.find((t) => t.toLowerCase() === r.team!.toLowerCase()) ?? addTeam(r.team, "")) : null;
      const res = invite({ email: r.email, role: r.role, customRoleId: listRoles(get()).find((x) => x.name === r.customRole)?.id, teamId });
      if (res.added) added++;
      else invited++;
    } catch (e) {
      if (!(e instanceof AppError)) throw e;
      skipped.push(`${r.email}: ${e.message}`);
    }
  }
  return { added, invited, skipped, errors };
}
export const uploadUsersAction = (_brand: string, csv: string) => run(() => importPeople(csv));

export const saveUserGroupAction = (_brand: string, input: { id?: string; name: string; description?: string; memberIds: string[] }) =>
  run(() => {
    const d = get(), c = cleanUserGroup(input, d.agents.map((a) => a.id));
    if (!c.ok) throw new AppError(c.error);
    if (d.settings.userGroups.some((g) => g.id !== input.id && g.name.toLowerCase() === c.value.name.toLowerCase())) throw new AppError("A user group with that name already exists.");
    const id = input.id ?? newId();
    settle(input.id ? "group.update" : "group.create", c.value.name, (x) => {
      const old = x.settings.userGroups.find((g) => g.id === id);
      const row = { ...c.value, id, creator: old?.creator ?? x.agents.find((a) => a.id === x.me)!.name, createdAt: old?.createdAt ?? nowIso() };
      return withSettings(x, { userGroups: old ? x.settings.userGroups.map((g) => (g.id === id ? row : g)) : [...x.settings.userGroups, row] });
    }, `${c.value.memberIds.length} members`);
    return id;
  });
export const deleteUserGroupAction = (_brand: string, id: string) =>
  run(() => {
    settle("group.delete", get().settings.userGroups.find((g) => g.id === id)?.name ?? "", (d) => withSettings(d, {
      userGroups: d.settings.userGroups.filter((g) => g.id !== id),
      queue: { ...d.settings.queue, segments: d.settings.queue.segments.map((s) => (s.userGroupId === id ? { ...s, userGroupId: null } : s)) },
    }));
    return null;
  });

export const saveIpAction = (_brand: string, input: { enabled: boolean; lines: string[] }) =>
  run(() => {
    // The visitor is the owner, who is never locked out, so their own address is not required
    const v = validateAllowlist(input.lines, false, "");
    if (!v.ok) throw new AppError(v.error);
    if (input.enabled && !v.cidrs.length) throw new AppError("Add at least one address before turning the allowlist on.");
    settle("ip.update", input.enabled ? "Allowlist on" : "Allowlist off", (d) => withSettings(d, { ip: { enabled: input.enabled, cidrs: v.cidrs, updatedAt: nowIso(), updatedBy: d.agents.find((a) => a.id === d.me)!.name } }), `${v.cidrs.length} entries`);
    return v.cidrs;
  });
