import { AppError, get, newId, nowIso, run } from "../../../data/common";
import { found, need, put, settle, withSettings } from "../../../data/settings";
import { ACTION_PERMS, PAGE_PERMS } from "../../../model/admin/pure/permissions";
import { importPeople } from "../users/actions";

export const saveRoleAction = (_brand: string, r: { id?: string; name: string; description: string; pages: string[]; actions: string[] }) =>
  run(() => {
    const name = need(r.name, "Name the role.", 60), roles = get().settings.roles;
    if (roles.some((x) => x.id !== r.id && x.name.toLowerCase() === name.toLowerCase())) throw new AppError("A role with that name exists.");
    const id = r.id ?? newId();
    const row = { id, name, description: r.description.trim(), pages: r.pages.filter((p) => PAGE_PERMS.some((x) => x.key === p)), actions: r.actions.filter((a) => ACTION_PERMS.some((x) => x.key === a)), created_at: roles.find((x) => x.id === id)?.created_at ?? nowIso() };
    settle(r.id ? "role.update" : "role.create", name, (d) => withSettings(d, { roles: put(d.settings.roles, row) }), `${row.pages.length} pages, ${row.actions.length} actions`);
    return id;
  });
export const deleteRoleAction = (_brand: string, id: string) =>
  run(() => {
    const role = found(get().settings.roles.find((r) => r.id === id), "Role not found.");
    settle("role.delete", role.name, (d) => withSettings(d, { roles: d.settings.roles.filter((r) => r.id !== id), roleOf: Object.fromEntries(Object.entries(d.settings.roleOf).filter(([, v]) => v !== id)) }));
    return null;
  });
export const assignRoleAction = (_brand: string, userId: string, roleId: string | null) =>
  run(() => {
    const d = get(), role = roleId ? found(d.settings.roles.find((r) => r.id === roleId), "Role not found.").name : "None";
    settle("role.assign", d.agents.find((a) => a.id === userId)?.name ?? "", (x) => {
      const rest = Object.fromEntries(Object.entries(x.settings.roleOf).filter(([id]) => id !== userId));
      return withSettings(x, { roleOf: roleId ? { ...rest, [userId]: roleId } : rest });
    }, role);
    return null;
  });
export const importUsersAction = (_brand: string, csv: string) =>
  run(() => {
    const r = importPeople(csv);
    return { added: r.added + r.invited, skipped: r.skipped, errors: r.errors };
  });
export const saveSecurityAction = (_brand: string, s: { piiMask: boolean; allowedDomains: string[]; statusRequiredWithReply: boolean }) =>
  run(() => {
    const domains = [...new Set(s.allowedDomains.map((x) => x.trim().toLowerCase().replace(/^@/, "")))];
    const bad = domains.find((x) => !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(x));
    if (bad) throw new AppError(`“${bad}” is not a domain. Use something like example.com.`);
    settle("settings.security", s.piiMask ? "Customer details masked" : "Customer details shown", (d) => withSettings(d, { admin: { ...d.settings.admin, ...s, allowedDomains: domains } }), domains.join(", "));
  });
