"use client";

import { agentName, me, useData } from "../../../data/common";
import { SettingsHeader, Page, useSettingsPage } from "../admin-kit/page";
import { GroupClient } from "./group-client";

const ZONES = (() => {
  const all = Intl.supportedValuesOf?.("timeZone") ?? [];
  return all.includes("UTC") ? all : ["UTC", ...all];
})();

export default function GroupPage() {
  const d = useData();
  const ctx = useSettingsPage("Group Details");
  const g = { ...d.settings.group, id: d.brand.id, name: d.brand.name, domain: d.brand.domain, timezone: d.settings.hours.timezone, ownerName: agentName(d, d.me) ?? "", ownerEmail: me(d).email };
  return (
    <Page>
      <SettingsHeader ctx={ctx} description="This brand's identity across the CX workspace: name, logo, domain, region and time zone." />
      <GroupClient brand={d.brand.id} g={g} zones={ZONES} isOwner canEdit />
    </Page>
  );
}
