"use client";

import { useData } from "../../../../data/common";
import Link from "../../../../shim/link";
import { Page, SettingsHeader, useSettingsPage } from "../../admin-kit/page";
import { IpClient } from "./ip-client";

/** An address from the range reserved for examples. The demo never looks up the real one. */
const DEMO_IP = "203.0.113.24";

export default function IpPage() {
  const { brand, settings: { ip: s } } = useData();
  const ctx = useSettingsPage("IP whitelisting");
  const users = `/cx/settings/users?brand=${brand.id}`;
  return (
    <Page>
      <SettingsHeader ctx={{ ...ctx, crumbs: [...ctx.crumbs.slice(0, 2), { label: "Users", href: users }, { label: "IP whitelisting" }] }}
        description={<>Limit who can open this brand by network. {s.updatedAt && <>Last changed by {s.updatedBy ?? "n/a"}. </>}<Link href={users} className="text-link hover:underline">Back to Users</Link></>} />
      <IpClient brand={brand.id} enabled={s.enabled} cidrs={s.cidrs} currentIp={DEMO_IP} isOwner canEdit />
    </Page>
  );
}
