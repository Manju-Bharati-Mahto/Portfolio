"use client";

import { useBrand, useData } from "../../../data/common";
import { useQuery } from "../../../shim/nav";
import { Redirect } from "../../../shim/nav";
import { BrandSwitcher } from "../../../parts/brand-switcher";
import { JobButton } from "../../../parts/listening/job-button";
import { Page } from "../../../shell/page";
import { SectionLayout, SectionPanel } from "../../../shell/section-panel";
import { Badge } from "../../../ui/badge";
import { listTopics, sourceStatuses } from "../../../model/listening/data";
import { timeAgo } from "../../../base/format";
import { TopicsPanelIcons } from "./panel-icons";
import { TopicEditor } from "./topic-editor";


export default function TopicsPage() {
  const d = useData(), brand = useBrand(), sp = useQuery();
  if (!sp.topic) return <Redirect to="/cx/settings/topics" />;
  const topics = listTopics(d), settings = d.listening, canEdit = true;
  const hidePaused = sp.paused === "hide";
  const requested = sp.topic;
  const topic = requested === "new" ? null : topics.find((t) => t.id === requested) ?? (requested ? null : topics[0] ?? null);
  const isNew = requested === "new" || (!topic && topics.length === 0);
  const listed = topics.filter((t) => !hidePaused || t.active || t.id === topic?.id);
  const sources = sourceStatuses().map((s) => ({ source: s.source, name: s.name, available: s.available, costNote: s.costNote }));
  const base = `/cx/listening/topics?brand=${brand.id}${hidePaused ? "&paused=hide" : ""}`;
  const first = !topics.length;

  const panel = (
          <SectionPanel
        title="Topics"
        keep={["brand", "paused"]}
        icons={<TopicsPanelIcons brand={brand.id} canFetch={canEdit && topics.length > 0} />}
        groups={[{ items: listed.map((t, i) => ({ href: `/cx/listening/topics?topic=${t.id}`, label: t.name, isDefault: i === 0 && !requested, badge: t.active ? undefined : "Paused" })) }]}
      >
        {!listed.length && <p className="pb-2 text-[13.5px] text-text-3">{topics.length ? "Every topic is paused." : "No topics yet."}</p>}
      </SectionPanel>
  );

  return (
    <SectionLayout panel={panel}>
      <Page wide>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-text-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="info">{topics.filter((t) => t.active).length} active topic{topics.filter((t) => t.active).length === 1 ? "" : "s"}</Badge>
            <span>Last fetch {settings.lastFetchAt ? timeAgo(settings.lastFetchAt) : "never"}</span>
            {topic && <span>· {topic.mentions} mentions{topic.last_mention ? `, latest ${timeAgo(topic.last_mention)}` : ""}</span>}
          </div>
          <div className="flex items-center gap-2">
            {canEdit && topics.length > 0 && <JobButton brandId={brand.id} kind="fetch" variant="secondary" />}
            <BrandSwitcher brands={[brand]} current={brand.id} />
          </div>
        </div>
        <TopicEditor
          key={isNew ? "new" : topic?.id ?? "none"}
          brand={brand.id}
          topic={isNew ? null : topic}
          sources={sources}
          defaults={first ? { name: brand.name, keyword: brand.name } : { name: "", keyword: "" }}
          canEdit={canEdit}
          base={base}
        />
      </Page>
    </SectionLayout>
  );
}
