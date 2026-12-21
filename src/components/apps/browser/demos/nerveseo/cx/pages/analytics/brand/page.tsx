"use client";

import { useBrand, useData } from "../../../data/common";
import { listAccounts, type SaAccount } from "../../../data/social";
import { ArrowRight, GitCompare } from "lucide-react";
import Link from "../../../shim/link";
import { NetworkIcon } from "../../../parts/network-icon";
import { CollectButtons } from "../../../parts/social-analytics/client";
import { Page } from "../../../shell/page";


const NETWORKS: { id: string; name: string; built: boolean; needs?: string }[] = [
  { id: "instagram", name: "Instagram analytics", built: true },
  { id: "linkedin", name: "LinkedIn analytics", built: true },
  { id: "facebook", name: "Facebook insights", built: true },
  { id: "youtube", name: "YouTube analytics", built: true },
  { id: "x", name: "X analytics", built: false, needs: "Needs a paid X API plan for account metrics." },
];

export default function BrandAnalyticsPage() {
  const d = useData(), brand = useBrand();
  const byNet: Record<string, SaAccount[]> = Object.fromEntries((["instagram", "linkedin", "facebook", "youtube"] as const).map((k) => [k, listAccounts(d, k)]));
  const chans = d.channels.filter((c) => c.status !== "paused").sort((a, b) => a.name.localeCompare(b.name));
  const connected = (k: string) => chans.filter((c) => c.kind === k).length;

  const profilesOf = (k: string) => chans.filter((c) => c.kind === k);
  return (
    <Page wide>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-[25px] font-bold text-text">Brand analytics</h1>
        <CollectButtons brand={brand.id} />
      </div>
      <div className="grid grid-cols-1 gap-4 cmd:grid-cols-2 cxl:grid-cols-3">
        {NETWORKS.map((n) => {
          const accounts = byNet[n.id] ?? [];
          return (
            <section key={n.id} className="flex min-h-[220px] flex-col rounded-lg border border-border bg-surface shadow-card">
              <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                <NetworkIcon kind={n.id} className="h-5 w-5" />
                <h2 className="mr-auto text-[14px] font-semibold tracking-[0.1em] text-text uppercase">{n.name}</h2>
                {n.built && <Link href={`/cx/analytics/${n.id}/compare?brand=${brand.id}`} className="inline-flex items-center gap-1 text-[13px] text-link hover:underline" title="Compare profiles"><GitCompare className="h-3.5 w-3.5" /> Compare</Link>}
              </div>
              <ul className="flex-1 divide-y divide-border">
                {accounts.map((a) => (
                  <li key={a.account_id}>
                    <Link href={`/cx/analytics/${n.id}/${encodeURIComponent(a.account_id)}?brand=${brand.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-3 text-[13px] font-semibold text-text-2">{(a.name || a.username || "?").slice(0, 2).toUpperCase()}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold text-text">{a.name || a.username}</span>
                        <span className="block truncate text-[13px] text-text-3">{a.username && a.name ? `@${a.username}` : ""}{!a.own ? " · competitor" : ""}{a.last_error ? " · needs attention" : ""}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 text-text-3" />
                    </Link>
                  </li>
                ))}
              </ul>
              {!n.built && profilesOf(n.id).length > 0 && (
                <>
                  <ul className="flex-1 divide-y divide-border">
                    {profilesOf(n.id).map((c) => (
                      <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-3 text-[13px] font-semibold text-text-2">{(c.name || "?").slice(0, 2).toUpperCase()}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold text-text">{c.name}</span>
                          <span className="block truncate text-[13px] text-text-3">{c.handle}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="border-t border-border px-4 py-2 text-[13px] text-text-3">{n.needs}</p>
                </>
              )}
              {!accounts.length && (n.built || !profilesOf(n.id).length) && (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-6 text-center text-[14px] text-text-3">
                  {n.built
                    ? connected(n.id)
                      ? <p>Collecting the first data… refresh in a minute.</p>
                      : <><p>No profiles connected.</p><Link href={`/cx/settings/channels?brand=${brand.id}`} className="rounded-md bg-brand px-3 py-1.5 text-[13.5px] font-medium text-white">Add profile</Link></>
                    : <p>{n.id === "x" ? n.needs : `No ${n.name.split(" ")[0]} profile connected. Add it in Omni-Channel Setup.`}</p>}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </Page>
  );
}
