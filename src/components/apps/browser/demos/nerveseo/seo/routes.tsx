import { lazy, type ComponentType } from "react";
import type { PageProps } from "./router";

type Load = () => Promise<{ default: ComponentType<PageProps> }>;
const page = (path: string, load: Load) => ({ parts: path.split("/").slice(1), Page: lazy(load) });

/** Every address of the workspace. Each page is its own download, as in the real app. Fixed names come before ":id". */
const ROUTES = [
  page("/dashboard", () => import("./dashboard/page")),
  page("/projects", () => import("./projects/page")),
  page("/projects/:id", () => import("./projects/[id]/page")),
  page("/optimizer", () => import("./optimizer/page")),
  page("/optimizer/crawler", () => import("./optimizer/crawler/page")),
  page("/optimizer/:module", () => import("./optimizer/[module]/page")),
  page("/domain-overview", () => import("./domain-overview/page")),
  page("/organic-research", () => import("./organic-research/page")),
  page("/keyword-gap", () => import("./keyword-gap/page")),
  page("/keyword-overview", () => import("./keyword-overview/page")),
  page("/keyword-magic-tool", () => import("./keyword-magic-tool/page")),
  page("/keyword-strategy", () => import("./keyword-strategy/page")),
  page("/topic-research", () => import("./topic-research/page")),
  page("/site-audit", () => import("./site-audit/page")),
  page("/on-page-checker", () => import("./on-page-checker/page")),
  page("/on-page-checker/:targetId", () => import("./on-page-checker/[targetId]/page")),
  page("/ai-detector", () => import("./ai-detector/page")),
  page("/backlink-analytics", () => import("./backlink-analytics/page")),
  page("/backlink-gap", () => import("./backlink-gap/page")),
  page("/backlink-audit", () => import("./backlink-audit/page")),
  page("/link-building", () => import("./link-building/page")),
  page("/local/map-rank-tracker", () => import("./local/map-rank-tracker/page")),
  page("/position-tracking", () => import("./position-tracking/page")),
  page("/organic-traffic-insights", () => import("./organic-traffic-insights/page")),
  page("/ai-visibility", () => import("./ai-visibility/page")),
  page("/sensor", () => import("./sensor/page")),
  page("/reports", () => import("./reports/page")),
  page("/reports/new", () => import("./reports/new/page")),
  page("/reports/:id", () => import("./reports/[id]/page")),
  page("/reports/:id/edit", () => import("./reports/[id]/edit/page")),
  page("/activity", () => import("./activity/page")),
  page("/alerts", () => import("./alerts/page")),
  page("/settings", () => import("./settings/page")),
];

export function matchRoute(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  for (const r of ROUTES) {
    if (r.parts.length !== parts.length || !r.parts.every((p, i) => p.startsWith(":") || p === parts[i])) continue;
    return { Page: r.Page, params: Object.fromEntries(r.parts.flatMap((p, i) => (p.startsWith(":") ? [[p.slice(1), decodeURIComponent(parts[i])]] : []))) };
  }
  return null;
}
