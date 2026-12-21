"use client";

import { useData } from "../../../data/common";
import { Badge } from "../../../ui/badge";
import { Page } from "../../../shell/page";
import { TabsNav } from "../../../ui/tabs";
import type { ClassificationNode } from "../../../model/admin/pure/fields";
import { SettingsHeader, tabHref, useSettingsPage } from "../admin-kit/page";
import { ClassificationPanel, FieldsPanel, PicklistsPanel } from "./fields-client";

const PATH = "/cx/settings/fields";

/** The label on a ticket and the labels above it, so a parent counts its children's tickets. */
function chainOf(nodes: ClassificationNode[], id: string | null): string[] {
  const node = nodes.find((n) => n.id === id);
  return node ? [...chainOf(nodes, node.parentId), node.id] : [];
}

export default function FieldsPage() {
  const d = useData(), ctx = useSettingsPage("Fields & classification");
  const { brand } = ctx;
  const tree = d.settings.classes, defs = [...d.settings.fields].sort((a, b) => a.order - b.order);
  const custom = defs.filter((f) => f.group !== "system");
  const usage: Record<string, number> = {};
  for (const ticket of d.tickets) for (const id of chainOf(tree, ticket.classification)) usage[id] = (usage[id] ?? 0) + 1;
  const tab = ctx.tab ?? "classification";
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="The data model agents fill on tickets: a three-level classification with sentiment per level, Additional Info fields with validation and encryption, Custom Info masters and system picklists."
        meta={<><Badge tone="info">{tree.length} classifications</Badge><Badge>{custom.length} fields</Badge></>}
      />
      <TabsNav className="mb-4" items={[
        { href: tabHref(PATH, brand.id, "classification"), label: "Classification", count: tree.length },
        { href: tabHref(PATH, brand.id, "fields"), label: "Additional & Custom Info", count: custom.length },
        { href: tabHref(PATH, brand.id, "picklists"), label: "Picklists" },
      ]} />
      {tab === "fields" ? <FieldsPanel brand={brand.id} defs={custom} /> : tab === "picklists" ? <PicklistsPanel brand={brand.id} defs={defs.filter((f) => f.group === "system")} /> : <ClassificationPanel brand={brand.id} nodes={tree} usage={usage} />}
    </Page>
  );
}
