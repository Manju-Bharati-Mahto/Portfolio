"use client";

import { BrandSwitcher } from "../../../parts/brand-switcher";
import { AssetLibrary } from "../../../parts/publishing/assets";
import { PubNav } from "../../../parts/publishing/shared";
import { Page, PageHeader } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { useBrand, useData } from "../../../data/common";
import { accessOf, listAssets, listMembers, statusCounts } from "../../../data/publish";
import { useQuery } from "../../../shim/nav";
import { StorageCard } from "../../../parts/publishing/storage";

export default function AssetsPage() {
  const sp = useQuery(), brand = useBrand(), d = useData();
  const access = accessOf(d), settings = d.publish.settings;
  const kind = ["image", "video", "document"].includes(sp.kind ?? "") ? sp.kind : undefined;
  const approval = ["none", "pending", "approved", "rejected"].includes(sp.approval ?? "") ? sp.approval : undefined;
  const assets = listAssets(d, { q: sp.q, tag: sp.tag, kind, approval }), all = listAssets(d);
  const pendingApproval = all.filter((a) => a.approval === "pending").length;
  const tags = [...new Set(all.flatMap((a) => a.tags))].sort();
  const bytes = all.reduce((s, a) => s + a.size, 0);
  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "CX" }, { label: "Publishing", href: `/cx/publishing?brand=${brand.id}` }, { label: "Assets" }]}
        title="Asset library"
        subject={brand.name}
        description="Images, videos and PDFs for your posts, kept in this browser tab. Tag them, crop them to network sizes and send them for approval."
        meta={
          <>
            <Badge>{all.length} files</Badge>
            <Badge>{(bytes / 1_048_576).toFixed(1)} MB</Badge>
            {pendingApproval > 0 && <Badge tone="warning">{pendingApproval} pending approval</Badge>}
            {settings.requireAssetApproval && <Badge tone="info">Approved assets only</Badge>}
          </>
        }
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />}
      />
      <PubNav brandId={brand.id} pending={statusCounts(d).pending} />
      <StorageCard usedBytes={bytes} quotaMb={settings.quotaMb} files={all.length} brandId={brand.id} isOwner={access.isOwner} />
      <AssetLibrary
        brandId={brand.id}
        canAuthor={access.canAuthor}
        canApprove={access.canApprove}
        approvers={listMembers(d).filter((m) => m.roles.includes("approver")).map((m) => ({ user_id: m.user_id, name: m.name }))}
        imageAi
        tags={tags}
        filtered={!!(sp.q || sp.tag || kind || approval)}
        assets={assets.map((a) => ({ ...a, used: d.publish.posts.filter((p) => p.media.includes(a.id)).length }))}
      />
    </Page>
  );
}
