"use client";

import { useMemo } from "react";
import { BrandSwitcher } from "../../../parts/brand-switcher";
import { Composer } from "../../../parts/publishing/composer";
import { PubNav, StatusBadge } from "../../../parts/publishing/shared";
import { agentName, useBrand, useData } from "../../../data/common";
import { ORIGIN, accessOf, bestTimeData, connections, getPost, hashtagData, listAssets, listMembers, statusCounts } from "../../../data/publish";
import { hashtagSuggestions } from "../../../model/publishing/suggest";
import { Redirect, useQuery } from "../../../shim/nav";
import { Page, PageHeader } from "../../../shell/page";

const DELETABLE = ["facebook", "linkedin", "x", "threads", "gbp", "youtube"];

export default function PostPage({ id }: { id: string }) {
  const brand = useBrand(), d = useData(), sp = useQuery(), access = accessOf(d), { settings } = d.publish;
  const isNew = id === "new", post = isNew ? null : getPost(d, id);
  const hashtags = useMemo(() => hashtagSuggestions({ ...hashtagData(d), brand: brand.name, limit: 30 }), [d, brand.name]);
  const bestTime = useMemo(() => bestTimeData(d), [d]);
  if (!isNew && !post) return <Redirect to="/cx/publishing" />;
  const conns = connections(d);
  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "CX" }, { label: "Publishing", href: `/cx/publishing?brand=${brand.id}` }, { label: isNew ? "New post" : "Post" }]}
        title={isNew ? "New post" : post!.title || "Post"}
        subject={brand.name}
        meta={post ? <StatusBadge status={post.status} /> : undefined}
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />}
      />
      <PubNav brandId={brand.id} pending={statusCounts(d).pending} />
      <Composer
        key={id}
        brandId={brand.id}
        brandName={brand.name}
        domain={brand.domain}
        origin={ORIGIN}
        post={post}
        channels={conns}
        assets={listAssets(d)}
        campaigns={d.publish.campaigns}
        approvers={listMembers(d).filter((m) => m.roles.includes("approver")).map((m) => ({ user_id: m.user_id, name: m.owner ? `${m.name} (owner)` : m.name }))}
        canAuthor={access.canAuthor}
        canApprove={access.canApprove}
        requireApproval={settings.requireApproval}
        comments={post?.comments ?? []}
        initialDate={sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : null}
        userId={d.me}
        decisions={(post?.decisions ?? []).map((x) => ({ user_id: x.user_id, name: agentName(d, x.user_id) ?? "Approver", decision: x.decision, comment: x.comment ?? "", at: x.at ?? "" }))}
        requireAssetApproval={settings.requireAssetApproval}
        tags={{ defined: settings.contentTags, canCreate: access.isTagManager, locked: settings.tagPolicy === "managers" && !access.isTagManager }}
        bestTime={bestTime}
        hashtags={hashtags}
        deletable={conns.filter((c) => DELETABLE.includes(c.kind) && (c.connected || c.kind === "youtube")).map((c) => c.kind)}
      />
    </Page>
  );
}
