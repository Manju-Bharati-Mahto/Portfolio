"use client";

import { useData } from "../../../data/common";
import { listMembers, listRoles, memberRoles } from "../../../model/admin/people";
import { Badge } from "../../../ui/badge";
import { TabsNav } from "../../../ui/tabs";
import { Page, SettingsHeader, tabHref, useSettingsPage } from "../admin-kit/page";
import { AuditPanel, MembersPanel, RolesPanel, SecurityPanel } from "./roles-client";

const PATH = "/cx/settings/roles";

export default function RolesPage() {
  const d = useData();
  const ctx = useSettingsPage("Roles & security");
  const { brand, tab = "roles" } = ctx;
  const roles = listRoles(d), members = listMembers(d), settings = d.settings.admin;
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="Custom roles with page and action permissions, bulk member import, data masking and outbound email rules, and the audit log of admin changes."
        meta={<><Badge tone="info">{roles.length} custom roles</Badge><Badge>{members.length} members</Badge>{settings.piiMask && <Badge tone="good">PII masked</Badge>}</>}
      />
      <TabsNav className="mb-4" items={[
        { href: tabHref(PATH, brand.id, "roles"), label: "Roles", count: roles.length },
        { href: tabHref(PATH, brand.id, "members"), label: "Members", count: members.length },
        { href: tabHref(PATH, brand.id, "security"), label: "Security" },
        { href: tabHref(PATH, brand.id, "audit"), label: "Audit log" },
      ]} />
      {tab === "members" ? <MembersPanel brand={brand.id} members={members} roles={roles} assigned={memberRoles(d)} />
        : tab === "security" ? <SecurityPanel brand={brand.id} settings={{ piiMask: settings.piiMask, allowedDomains: settings.allowedDomains, statusRequiredWithReply: settings.statusRequiredWithReply }} />
        : tab === "audit" ? <AuditPanel rows={d.settings.audit} members={members} />
        : <RolesPanel brand={brand.id} roles={roles} />}
    </Page>
  );
}
