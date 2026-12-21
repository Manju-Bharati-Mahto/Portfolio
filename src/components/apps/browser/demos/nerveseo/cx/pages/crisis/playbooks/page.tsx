"use client";

import { useBrand, useData } from "../../../data/common";
import { BrandSwitcher } from "../../../parts/brand-switcher";
import { PlaybookManager } from "../../../parts/listening/crisis-v2";
import { ListeningNav } from "../../../parts/listening/listening-nav";
import { Page, PageHeader } from "../../../shell/page";


export default function PlaybooksPage() {
  const d = useData(), brand = useBrand();
  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "CX" }, { label: "Crisis", href: `/cx/crisis?brand=${brand.id}` }, { label: "Playbooks" }]}
        title="Crisis playbooks"
        subject={brand.name}
        description="Checklists your team follows when a crisis opens. Attach them to events manually or automatically; every completed step is logged on the event timeline."
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />}
      />
      <ListeningNav current="/cx/crisis/playbooks" brandId={brand.id} />
      <PlaybookManager brandId={brand.id} playbooks={d.listening.playbooks} />
    </Page>
  );
}
