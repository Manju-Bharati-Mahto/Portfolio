"use client";

import { useData } from "../../../data/common";
import { Page } from "../../../shell/page";
import { listTopics } from "../../../model/listening/data";
import { SettingsHeader, useSettingsPage } from "../admin-kit/page";
import { TopicsTable } from "./topics-table";

export default function SettingsTopicsPage() {
  const d = useData(), ctx = useSettingsPage("Topics");
  const topics = listTopics(d);
  return (
    <Page>
      <SettingsHeader ctx={ctx} description="Keyword sets listening collects mentions for. Open a topic to edit its query, sources, regions, exclusions and activation." />
      <TopicsTable
        brand={ctx.brand.id}
        canEdit
        topics={topics.map((t) => ({ id: t.id, name: t.name, active: t.active, contains: t.keywords, andContains: t.and_contains, excluded: t.excluded, creator: t.created_by_name, createdAt: t.created_at, mentions: t.mentions }))}
      />
    </Page>
  );
}
