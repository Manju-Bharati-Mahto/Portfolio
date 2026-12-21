"use client";

import { useMemo } from "react";
import { Plus } from "lucide-react";
import { BrandSwitcher } from "../../../parts/brand-switcher";
import { Calendar, CampaignsCard } from "../../../parts/publishing/calendar";
import { PubNav } from "../../../parts/publishing/shared";
import { Page, PageHeader } from "../../../shell/page";
import { ButtonLink } from "../../../ui/button";
import { useBrand, useData } from "../../../data/common";
import { accessOf, listCampaigns, listPosts, statusCounts } from "../../../data/publish";

export default function CalendarPage() {
  const brand = useBrand(), d = useData(), access = accessOf(d);
  const campaigns = listCampaigns(d);
  // Kept between drawings: the calendar takes over a new list as the new truth
  const posts = useMemo(
    () => listPosts(d).map((p) => ({ id: p.id, title: p.title || p.body.replaceAll("{link}", "").slice(0, 80) || "Untitled post", status: p.status, channels: p.channels, campaign_id: p.campaign_id, at: p.published_at ?? p.scheduled_at })),
    [d],
  );
  return (
    <Page wide>
      <PageHeader
        breadcrumbs={[{ label: "CX" }, { label: "Publishing", href: `/cx/publishing?brand=${brand.id}` }, { label: "Calendar" }]}
        title="Content calendar"
        subject={brand.name}
        description="Planned, scheduled and published posts by day. Drag to reschedule; filter by channel or campaign."
        actions={
          <>
            <BrandSwitcher brands={[brand]} current={brand.id} />
            {access.canAuthor && (
              <ButtonLink href={`/cx/publishing/new?brand=${brand.id}`} variant="primary">
                <Plus className="h-4 w-4" /> New post
              </ButtonLink>
            )}
          </>
        }
      />
      <PubNav brandId={brand.id} pending={statusCounts(d).pending} />
      <div className="grid gap-5 cxl:grid-cols-[1fr_300px]">
        <Calendar
          brandId={brand.id}
          canAuthor={access.canAuthor}
          campaigns={campaigns}
          posts={posts}
        />
        <div className="min-w-0">
          <CampaignsCard brandId={brand.id} campaigns={campaigns} canAuthor={access.canAuthor} />
        </div>
      </div>
    </Page>
  );
}
