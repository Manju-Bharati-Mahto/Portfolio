"use client";

import { useBrand, useData } from "../../../data/common";
import { accountTotals, listAccounts } from "../../../data/social";
import type { Network } from "../../../model/social-analytics/model";
import { ArrowRight, GitCompare } from "lucide-react";
import Link from "../../../shim/link";
import { NetworkIcon } from "../../../parts/network-icon";
import { CollectButtons } from "../../../parts/social-analytics/client";
import { Page } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { Callout } from "../../../ui/feedback";

const NETS: Record<Network, string> = { instagram: "Instagram analytics", linkedin: "LinkedIn analytics", facebook: "Facebook insights", youtube: "YouTube analytics" };
const fmt = (v: number | null | undefined) => (v == null ? "–" : v.toLocaleString("en-IN"));

export default function NetworkPage({ network }: { network: Network }) {
  const d = useData(), brand = useBrand();
  const head = (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <h1 className="mr-auto flex items-center gap-2 text-[23px] font-bold text-text"><NetworkIcon kind={network} className="h-6 w-6" /> {NETS[network]}</h1>
      <Link href={`/cx/analytics/${network}/compare?brand=${brand.id}`} className="inline-flex h-8 items-center gap-1 rounded-md border border-border-strong px-2.5 text-[13.5px] text-text hover:bg-surface-3"><GitCompare className="h-3.5 w-3.5" /> Compare</Link>
      <CollectButtons brand={brand.id} />
    </div>
  );

  const accounts = listAccounts(d, network);
  return (
    <Page wide>
      {head}
      {!accounts.length ? <Callout tone="info">No {({ linkedin: "LinkedIn page", facebook: "Facebook Page", youtube: "YouTube channel" } as Record<string, string>)[network] ?? "Instagram account"} connected. Add it in Settings → Omni-Channel Setup; collection starts automatically.</Callout> : (
        <ul className="grid grid-cols-1 gap-3 cmd:grid-cols-2 cxl:grid-cols-3">
          {accounts.map((a) => {
            const l = accountTotals(d, a.account_id, network);
            return (
              <li key={a.account_id}>
                <Link href={`/cx/analytics/${network}/${encodeURIComponent(a.account_id)}?brand=${brand.id}`} className="flex h-full items-center gap-3 rounded-lg border border-border bg-surface p-4 shadow-card hover:border-link">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-3 text-[13px] font-semibold">{(a.name || a.username || "?").slice(0, 2).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[15px] font-semibold text-text">{a.name || a.username}</span>
                      {!a.own && <Badge>Competitor</Badge>}
                    </span>
                    <span className="block truncate text-[13px] text-text-3">{a.username ? `@${a.username}` : ""}</span>
                    <span className="mt-1 block text-[13px] text-text-2">
                      {fmt(l?.followers)} {network === "youtube" ? "subscribers" : "followers"} · {fmt(l?.posts)} {network === "youtube" ? "videos" : "posts"} ·{" "}
                      {a.last_error ? <span className="text-critical-ink">needs attention</span> : a.last_collected_at ? `updated ${new Date(a.last_collected_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : "collecting…"}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-text-3" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
