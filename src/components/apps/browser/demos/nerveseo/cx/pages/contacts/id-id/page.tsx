"use client";

import { useBrand, useData } from "../../../data/common";
import { Redirect } from "../../../shim/nav";
import { BrandSwitcher } from "../../../parts/brand-switcher";
import { ContactProfile } from "../../../parts/inbox/contact-profile";
import { Page, PageHeader } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { duplicateCandidates, getContact } from "../../../model/inbox/contacts";


export default function ContactPage({ id }: { id: string }) {
  const d = useData(), brand = useBrand();
  const detail = getContact(d, id);
  if (!detail) return <Redirect to="/cx/contacts" />;
  const dupes = duplicateCandidates(d, id);
  const c = detail.contact;
  const open = detail.tickets.filter((t) => !["solved", "closed"].includes(t.status)).length;
  return (
    <Page>
      <PageHeader
        title={c.name || "Unnamed contact"}
        subject={c.email ?? c.phone ?? undefined}
        breadcrumbs={[{ label: "CX" }, { label: "Contacts", href: `/cx/contacts?brand=${brand.id}` }, { label: c.name || "Contact" }]}
        meta={
          <>
            <Badge>{detail.tickets.length} tickets</Badge>
            {open > 0 && <Badge tone="warning">{open} open</Badge>}
            {detail.mentions.length > 0 && <Badge tone="info">{detail.mentions.length} mentions</Badge>}
            <Badge tone="neutral">Source: your inbox data</Badge>
          </>
        }
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />}
      />
      <ContactProfile brand={brand.id} detail={detail} duplicates={dupes} />
    </Page>
  );
}
