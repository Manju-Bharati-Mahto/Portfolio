"use client";

import { useMemo } from "react";
import { useData } from "../../../data/common";
import { existingUserCandidates, listRoles, listTeams, listUsers } from "../../../model/admin/people";
import { CX_TAB_OPTIONS } from "../../../model/admin/tab-access";
import { getLeaderboard, LEADERBOARD_DAYS } from "../../../model/admin/leaderboard";
import { Leaderboard } from "../../../parts/insights/leaderboard";
import { cxTabPages } from "../../../shell/cx-nav";
import Link from "../../../shim/link";
import { Badge } from "../../../ui/badge";
import { Page, SettingsHeader, useSettingsPage } from "../admin-kit/page";
import { UsersClient } from "./users-client";

export default function UsersPage() {
  const d = useData();
  const ctx = useSettingsPage("Users");
  const id = d.brand.id;
  const lb = (LEADERBOARD_DAYS as readonly number[]).includes(Number(ctx.sp.lb)) ? Number(ctx.sp.lb) : 30;
  const leaders = useMemo(() => getLeaderboard(d, lb), [d, lb]);
  const users = listUsers(d), groups = d.settings.userGroups, roles = listRoles(d), teams = listTeams(d), candidates = existingUserCandidates(d), ip = d.settings.ip;
  const link = "text-[13px] font-semibold tracking-[0.08em] text-text-2 uppercase hover:text-link";
  return (
    <Page>
      <div className="mb-2 flex flex-wrap justify-end gap-x-6 gap-y-1">
        <Link href={`/cx/settings/users/ip?brand=${id}`} className={link}>IP whitelisting{ip.enabled && <Badge tone="good" className="ml-1.5 tracking-normal normal-case">On</Badge>}</Link>
        <Link href={`/cx/settings/roles?brand=${id}`} className={link}>Role settings</Link>
      </div>
      <SettingsHeader ctx={ctx} description="Everyone who works on this brand, their role and who added them. People without an account get an invite link."
        meta={<><Badge tone="info">{users.filter((u) => u.userId).length} user{users.filter((u) => u.userId).length === 1 ? "" : "s"}</Badge>{users.some((u) => !u.userId) && <Badge tone="warning">{users.filter((u) => !u.userId).length} invite{users.filter((u) => !u.userId).length === 1 ? "" : "s"} pending</Badge>}<Badge>{groups.length} user group{groups.length === 1 ? "" : "s"}</Badge></>} />
      <UsersClient
        brand={id}
        me={d.me}
        users={users}
        groups={groups}
        roles={roles.map((r) => ({ id: r.id, name: r.name }))}
        teams={teams.map((t) => ({ id: t.id, name: t.name }))}
        candidates={candidates}
        canEdit
        canGrantSeo
        tabPages={Object.fromEntries(CX_TAB_OPTIONS.map((t) => [t.id, cxTabPages(t.id)]))}
      />
      <Leaderboard rows={leaders} days={lb} href={(d) => `/cx/settings/users?brand=${id}&lb=${d}#leaderboard`} />
    </Page>
  );
}
