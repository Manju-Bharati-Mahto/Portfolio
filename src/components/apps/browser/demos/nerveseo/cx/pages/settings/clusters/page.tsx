"use client";

import { useData } from "../../../data/common";
import { Page } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { isListenSource, sourceLabel } from "../../../model/listening/sources";
import { SettingsHeader, useSettingsPage } from "../admin-kit/page";
import { ClustersClient, type PickItem } from "./clusters-client";

export default function ClustersPage() {
  const d = useData(), ctx = useSettingsPage("Clusters");
  const id = ctx.brand.id;
  const groups = [...d.clusters].sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name));
  const { channels, topics } = d;
  const sources = [...new Set([...d.mentions.map((m) => m.source), ...groups.flatMap((g) => g.sources)])].filter(isListenSource);
  const items: PickItem[] = [
    ...channels.map((c) => ({ id: c.id, name: c.name, network: c.kind, type: "channel" as const })),
    ...topics.map((t) => ({ id: t.id, name: t.name, network: "topic", type: "topic" as const })),
    ...sources.map((s) => ({ id: `source:${s}`, name: `${sourceLabel(s)} (all mentions)`, network: s, type: "source" as const })),
  ];
  return (
    <Page>
      <SettingsHeader ctx={ctx} description="Named groups of profiles and topics, for example “Overall” or one per campus. Pick a cluster in Tickets, All Messages and Reports to scope every list, counter and chart to it."
        meta={<><Badge tone="info">{groups.length} cluster{groups.length === 1 ? "" : "s"}</Badge><Badge>{channels.length} profiles · {topics.length} topics</Badge></>} />
      <ClustersClient
        brand={id}
        canEdit
        items={items}
        clusters={groups.map((g) => ({ id: g.id, name: g.name, color: g.color, isDefault: g.isDefault, channelIds: g.channelIds, topicIds: g.topicIds, sources: g.sources, creator: g.created_by, createdAt: g.created_at }))}
      />
    </Page>
  );
}
