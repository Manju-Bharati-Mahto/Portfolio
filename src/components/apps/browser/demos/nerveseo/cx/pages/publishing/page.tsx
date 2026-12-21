"use client";

import { CalendarDays, Plus } from "lucide-react";
import Link from "../../shim/link";
import { BrandSwitcher } from "../../parts/brand-switcher";
import { LinkBuilder, LinksTable } from "../../parts/publishing/links";
import { BulkUpload, PostsTable } from "../../parts/publishing/posts-table";
import { ConnectionsPanel, RolesPanel } from "../../parts/publishing/settings";
import { PubNav } from "../../parts/publishing/shared";
import { Page, PageHeader } from "../../shell/page";
import { Badge } from "../../ui/badge";
import { ButtonLink } from "../../ui/button";
import { Card } from "../../ui/card";
import { Callout } from "../../ui/feedback";
import { Metric, MetricStrip } from "../../ui/metric";
import { STATUS_LABEL, renderText, type PostStatus } from "../../model/publishing/core";
import { accessOf, connections, listCampaigns, listLinks, listMembers, listPosts, statusCounts, typeCounts, usedContentTags, type PostRow } from "../../data/publish";
import { useBrand, useData } from "../../data/common";
import { useQuery } from "../../shim/nav";
import { POST_TYPES, postTypeLabel } from "../../model/publishing/options";
import { ContentSettingsPanel } from "../../parts/publishing/content-settings";
import { cn } from "@/lib/cn";

const STATUSES: PostStatus[] = ["draft", "pending", "approved", "scheduled", "published", "failed"];

export default function PublishingPage() {
  const sp = useQuery(), brand = useBrand(), d = useData();
  const access = accessOf(d), settings = d.publish.settings;
  const tab = sp.tab ?? "posts";
  const status = sp.status && (STATUSES as string[]).includes(sp.status) ? sp.status : undefined;
  const type = sp.type && POST_TYPES.some((t) => t.type === sp.type) ? sp.type : undefined;
  const tag = sp.tag || undefined;
  const counts = statusCounts(d), conns = connections(d);
  const q = `brand=${brand.id}`;
  const connected = conns.filter((c) => c.connected && c.publishApi);
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "CX" }, { label: "Publishing" }]}
        title="Publishing"
        subject={brand.name}
        description="Compose multi-channel posts, run them through approval, schedule and publish them, and track every link click."
        meta={
          <>
            <Badge tone={connected.length ? "good" : "neutral"}>{connected.length ? `${connected.length} channel${connected.length > 1 ? "s" : ""} connected` : "No publishing API connected"}</Badge>
            {settings.requireApproval && <Badge tone="info">Approval required</Badge>}
            {!access.canAuthor && <Badge>Read-only</Badge>}
          </>
        }
        actions={
          <>
            <BrandSwitcher brands={[brand]} current={brand.id} />
            {access.canAuthor && <BulkUpload brandId={brand.id} />}
            {access.canAuthor && (
              <ButtonLink href={`/cx/publishing/new?${q}`} variant="primary">
                <Plus className="h-4 w-4" /> New post
              </ButtonLink>
            )}
          </>
        }
      />
      <PubNav brandId={brand.id} pending={counts.pending} />

      {tab === "links" ? (
        <LinksTab brandId={brand.id} canAuthor={access.canAuthor} />
      ) : tab === "settings" ? (
        <SettingsTab brandId={brand.id} />
      ) : (
        <>
          <MetricStrip className="mb-4">
            <Metric label="Posts" value={total.toLocaleString("en-US")} />
            <Metric label="Pending approval" value={(counts.pending ?? 0).toLocaleString("en-US")} href={`/cx/publishing?${q}&tab=approvals`} />
            <Metric label="Scheduled" value={(counts.scheduled ?? 0).toLocaleString("en-US")} href={`/cx/publishing/calendar?${q}`} />
            <Metric label="Published" value={(counts.published ?? 0).toLocaleString("en-US")} />
            <Metric label="Failed / not connected" value={(counts.failed ?? 0).toLocaleString("en-US")} href={`/cx/publishing?${q}&status=failed`} />
          </MetricStrip>
          {!connected.length && (
            <Callout tone="info" className="mb-4" title="No publishing channel is connected">
              You can still compose, approve and schedule posts; when a post is due on a channel that is not connected it is marked “channel not connected”. See{" "}
              <Link className="text-link hover:underline" href={`/cx/publishing?${q}&tab=settings`}>Channels & roles</Link> for what each network needs (Meta and LinkedIn are free with app review, X API is paid).
            </Callout>
          )}
          {tab === "approvals" ? <ApprovalsTab brandId={brand.id} canApprove={access.canApprove} canAuthor={access.canAuthor} /> : <PostsTab brandId={brand.id} status={status} type={type} tag={tag} counts={counts} canAuthor={access.canAuthor} />}
        </>
      )}
    </Page>
  );
}

function toItems(rows: PostRow[]) {
  return rows.map((p) => ({
    id: p.id,
    title: p.title,
    excerpt: renderText(p.body, {}, "", () => null).slice(0, 200),
    status: p.status,
    channels: p.channels,
    campaign: p.campaign,
    author: p.author,
    scheduled_at: p.scheduled_at,
    published_at: p.published_at,
    updated_at: p.updated_at,
    results: p.results,
    media: p.media.length,
    post_type: p.post_type,
    content_tags: p.content_tags,
  }));
}

function PostsTab({ brandId, status, type, tag, counts, canAuthor }: { brandId: string; status?: string; type?: string; tag?: string; counts: Partial<Record<PostStatus, number>>; canAuthor: boolean }) {
  const d = useData();
  const rows = listPosts(d, { status, type, tag }), types = typeCounts(d), tags = usedContentTags(d);
  const href = (patch: Record<string, string | undefined>) => {
    const q = new URLSearchParams({ brand: brandId });
    const cur = { status, type, tag, ...patch };
    for (const [k, v] of Object.entries(cur)) if (v) q.set(k, v);
    return `/cx/publishing?${q.toString()}`;
  };
  const pill = (active: boolean) => cn("rounded-full border px-2.5 py-1 text-[13.5px]", active ? "border-brand bg-brand-soft text-text" : "border-border text-text-2 hover:bg-surface-3");
  const chip = (s: string | undefined, label: string, n?: number) => (
    <Link key={label} href={href({ status: s })} className={pill(status === s)}>
      {label} {n != null && <span className="text-text-3">{n}</span>}
    </Link>
  );
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {chip(undefined, "All")}
        {STATUSES.map((s) => chip(s, STATUS_LABEL[s], counts[s] ?? 0))}
        <ButtonLink href={`/cx/publishing/calendar?brand=${brandId}`} variant="ghost" size="sm" className="ml-auto">
          <CalendarDays className="h-4 w-4" /> Calendar
        </ButtonLink>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[13.5px]">
        <span className="mr-1 text-text-3">Type</span>
        <Link href={href({ type: undefined })} className={pill(!type)}>Any</Link>
        {POST_TYPES.map((t) => (
          <Link key={t.type} href={href({ type: t.type })} className={pill(type === t.type)}>
            {t.label} <span className="text-text-3">{types[t.type] ?? 0}</span>
          </Link>
        ))}
        {tags.length > 0 && (
          <>
            <span className="mr-1 ml-2 text-text-3">Tag</span>
            {tag && <Link href={href({ tag: undefined })} className={pill(false)}>Any</Link>}
            {tags.slice(0, 12).map((t) => (
              <Link key={t.tag} href={href({ tag: t.tag })} className={pill(tag === t.tag)}>#{t.tag} <span className="text-text-3">{t.n}</span></Link>
            ))}
          </>
        )}
      </div>
      <PostsTable brandId={brandId} rows={toItems(rows)} canAuthor={canAuthor} empty={status || type || tag ? `No posts match${type ? ` · ${postTypeLabel(type)}` : ""}${status ? ` · ${STATUS_LABEL[status as PostStatus]}` : ""}${tag ? ` · #${tag}` : ""}.` : "No posts yet. Create your first post or bulk-schedule from a spreadsheet."} />
    </>
  );
}

function ApprovalsTab({ brandId, canApprove, canAuthor }: { brandId: string; canApprove: boolean; canAuthor: boolean }) {
  const rows = listPosts(useData(), { status: "pending" });
  return (
    <>
      <p className="mb-3 text-[14px] text-text-2">
        {canApprove ? "Open a post to approve it or request changes with a comment." : "Posts waiting for an approver. You can comment on them; approvers decide."}
      </p>
      <PostsTable brandId={brandId} rows={toItems(rows)} canAuthor={canAuthor} empty="Nothing waiting for approval." />
    </>
  );
}

function LinksTab({ brandId, canAuthor }: { brandId: string; canAuthor: boolean }) {
  const d = useData();
  return (
    <div className="grid gap-5 cxl:grid-cols-[420px_1fr]">
      <div className="min-w-0">
        <LinkBuilder brandId={brandId} campaigns={listCampaigns(d).map((c) => ({ id: c.id, name: c.name }))} />
      </div>
      <Card className="min-w-0 p-3">
        <LinksTable brandId={brandId} rows={listLinks(d)} canAuthor={canAuthor} />
      </Card>
    </div>
  );
}

function SettingsTab({ brandId }: { brandId: string }) {
  const d = useData();
  const { isOwner, isTagManager } = accessOf(d), settings = d.publish.settings;
  return (
    <div className="grid gap-5">
      {!isOwner && <Callout tone="info">Only the brand owner can link accounts and change roles.</Callout>}
      <ConnectionsPanel brandId={brandId} items={connections(d)} canEdit={isOwner} />
      <RolesPanel brandId={brandId} members={listMembers(d)} requireApproval={settings.requireApproval} isOwner={isOwner} />
      <ContentSettingsPanel brandId={brandId} isOwner={isOwner} isTagManager={isTagManager} settings={settings} usage={Object.fromEntries(usedContentTags(d).map((u) => [u.tag, u.n]))} />
    </div>
  );
}
