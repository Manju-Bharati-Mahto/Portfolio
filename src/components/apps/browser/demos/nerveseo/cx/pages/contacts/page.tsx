"use client";

import { clock, useBrand, useData } from "../../data/common";
import { useQuery } from "../../shim/nav";
import { BrandSwitcher } from "../../parts/brand-switcher";
import { ContactsTable } from "../../parts/inbox/contacts-table";
import { Page, PageHeader } from "../../shell/page";
import { Metric, MetricStrip } from "../../ui/metric";
import { contactTags, listContacts } from "../../model/inbox/contacts";
import { num } from "../../base/format";


export default function ContactsPage() {
  const d = useData(), brand = useBrand(), sp = useQuery();
  const crumbs = [{ label: "CX" }, { label: "Contacts" }];
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const rows = listContacts(d, { q: s("q"), tag: s("tag"), channel: s("channel") }), tags = contactTags(d);
  const week = clock() - 7 * 86_400_000;
  const multi = rows.filter((r) => r.channels.length > 1).length;
  return (
    <Page>
      <PageHeader
        title="Contacts"
        subject={brand.name}
        breadcrumbs={crumbs}
        description="Every customer who reached you on any channel, unified into one profile with their full history."
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />}
      />
      <MetricStrip className="mb-4">
        <Metric label="Contacts" value={num(rows.length)} size="sm" />
        <Metric label="Active (7d)" value={num(rows.filter((r) => new Date(r.last_seen).getTime() > week).length)} size="sm" />
        <Metric label="New (7d)" value={num(rows.filter((r) => new Date(r.first_seen).getTime() > week).length)} size="sm" />
        <Metric label="With open tickets" value={num(rows.filter((r) => r.open > 0).length)} size="sm" />
        <Metric label="Multi-channel" value={num(multi)} size="sm" info="Contacts who reached you on more than one channel." />
      </MetricStrip>
      <ContactsTable brand={brand.id} rows={rows} tags={tags} filters={{ q: s("q") ?? "", tag: s("tag") ?? "", channel: s("channel") ?? "" }} />
    </Page>
  );
}
