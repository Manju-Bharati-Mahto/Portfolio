"use client";

import { useData } from "../../../data/common";
import { Badge } from "../../../ui/badge";
import { Page } from "../../../shell/page";
import { CHANNELS } from "../../../model/channels";
import { CONNECT_CARDS, CONNECTORS } from "../../../model/admin/connectors";
import { listProfiles } from "../../../model/admin/profiles";
import { ORIGIN } from "../../../model/inbox/links";
import { SettingsHeader, useSettingsPage } from "../admin-kit/page";
import { ProfilesClient, type ApiInfo } from "./profiles-client";

/** What the webhook panel shows as set up. */
const WEBHOOKS = { whatsappVerify: true, whatsappSend: true, metaVerify: true, metaSecret: true };

export default function ChannelsPage() {
  const d = useData(), ctx = useSettingsPage("Omni-Channel Setup");
  const profiles = listProfiles(d);
  const apiInfo: ApiInfo[] = ["x", "youtube", "gbp"].map((kind) => {
    const c = CHANNELS.find((x) => x.kind === kind);
    const card = CONNECT_CARDS.find((x) => x.kind === kind);
    const envVars = [...(card?.env ?? c?.env ?? [])];
    return { kind, name: c?.name ?? card?.name ?? kind, api: card?.api ?? c?.api ?? "", cost: card?.cost ?? c?.cost ?? "free-approval", costNote: card?.costNote ?? c?.costNote ?? "", env: envVars, setup: c?.setup ?? "", configured: kind === "youtube" };
  });
  const active = profiles.filter((p) => p.status === "active" && !p.last_error).length;
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="The profiles your team answers from. Conversations from them arrive in Tickets; each profile's color identifies it in reports and filters."
        meta={<><Badge tone="good">{active} active</Badge><Badge>{profiles.length} profile{profiles.length === 1 ? "" : "s"}</Badge></>}
      />
      <ProfilesClient
        brand={ctx.brand.id}
        origin={ORIGIN}
        env={WEBHOOKS}
        profiles={profiles}
        connectors={CONNECTORS.map((c) => ({ ...c }))}
        apiInfo={apiInfo}
        canEdit
        google={{ links: d.settings.google, oauthReady: true }}
      />
    </Page>
  );
}
