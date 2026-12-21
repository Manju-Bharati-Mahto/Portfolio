"use client";

import type { ReactNode } from "react";
import { useBrand } from "../../../data/common";
import { Page, PageHeader } from "../../../shell/page";
import { useQuery } from "../../../shim/nav";

export { Page };

/** What every settings page starts from. */
export function useSettingsPage(title: string) {
  const brand = useBrand();
  const sp = useQuery();
  return { title, brand, sp, tab: sp.tab, crumbs: [{ label: "CX", href: `/cx?brand=${brand.id}` }, { label: "Settings", href: `/cx/settings?brand=${brand.id}` }, { label: title }] as { label: string; href?: string }[] };
}
export function SettingsHeader({ ctx, description, meta, actions }: { ctx: ReturnType<typeof useSettingsPage>; description: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return <PageHeader title={ctx.title} subject={ctx.brand.name} breadcrumbs={ctx.crumbs} description={description} meta={meta} actions={actions} />;
}
export const tabHref = (path: string, brand: string, tab: string) => `${path}?brand=${encodeURIComponent(brand)}&tab=${tab}`;
