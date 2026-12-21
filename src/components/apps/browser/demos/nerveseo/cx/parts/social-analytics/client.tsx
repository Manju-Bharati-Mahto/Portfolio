"use client";

import Link from "../../shim/link";
import { Download, ExternalLink, History, RefreshCw, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "../../shim/nav";
import { useCallback, useMemo, useState } from "react";
import { socialCollectAction, socialTagsAction } from "../../pages/analytics/actions";
import { Button } from "../../ui/button";
import { engagementOf, KIND_LABEL, rateBase, type Network, type PostRow } from "../../model/social-analytics/model";
import { downloadCsv } from "../../base/csv";
import { useData } from "../../data/common";
import { drillPosts, postsCsv } from "../../data/social";
import { Drawer } from "../../ui/drawer";
import { cn } from "@/lib/cn";

const fmt = (v: number | null | undefined) => (v == null ? "–" : v >= 1_000_000 ? `${(v / 1_000_000).toFixed(2)}M` : v >= 10_000 ? `${(v / 1000).toFixed(1)}K` : v.toLocaleString("en-IN"));
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–");

export function CollectButtons({ brand }: { brand: string }) {
  const [busy, setBusy] = useState<null | "now" | "history">(null);
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (history: boolean) => {
    setBusy(history ? "history" : "now"); setMsg(null);
    const r = await socialCollectAction(brand, { history });
    setBusy(null);
    setMsg(r.ok ? (history ? "The full history is here already: this demo keeps 90 days." : "Up to date. No network is contacted from this demo.") : r.error);
  };
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" loading={busy === "now"} onClick={() => run(false)}><RefreshCw className="h-3.5 w-3.5" /> Refresh now</Button>
      <Button size="sm" variant="ghost" loading={busy === "history"} onClick={() => run(true)} title="Every post and the daily history each network keeps"><History className="h-3.5 w-3.5" /> Fetch full history</Button>
      {msg && <span className="max-w-md text-[13px] text-text-2">{msg}</span>}
    </span>
  );
}

function PostLine({ p, network }: { p: PostRow; network: string }) {
  const img = p.thumb_url ?? p.media_url;
  return (
    <li className="flex gap-3 rounded-md border border-border bg-surface p-2.5">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-16 w-16 shrink-0 rounded object-cover" />
      ) : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded bg-surface-3 text-[12px] text-text-3">{KIND_LABEL[p.kind] ?? p.kind}</span>}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[13px] text-text-3">
          <span className="font-medium text-text-2">{KIND_LABEL[p.kind] ?? p.kind}</span>
          <span>{when(p.published_at)}</span>
          {p.permalink && <Link href={p.permalink} className="ml-auto inline-flex items-center gap-1 text-link hover:underline">Open <ExternalLink className="h-3 w-3" /></Link>}
        </div>
        <p className="mt-0.5 line-clamp-2 text-[14px] text-text">{p.caption || <span className="text-text-3">No caption</span>}</p>
        <p className="mt-1 text-[13px] text-text-2 tabular-nums">
          {p.kind === "story"
            ? <>Reach {fmt(p.reach)} · Views {fmt(p.views)} · Replies {fmt(p.replies)} · Taps forward {fmt(p.taps_forward)} · Exits {fmt(p.exits)}</>
            : <>Likes {fmt(p.likes)} · Comments {fmt(p.comments)} · {network === "linkedin" ? <>Shares {fmt(p.shares)} · Clicks {fmt(p.clicks)} · Impressions {fmt(p.impressions)}</> : <>Saves {fmt(p.saves)} · Shares {fmt(p.shares)} · Reach {fmt(p.reach)} · Views {fmt(p.views)}</>} · <b className="text-text">Engagement {fmt(engagementOf(p))}</b></>}
        </p>
      </div>
    </li>
  );
}

export const PANEL = ["panel", "pday", "ptype", "pstories", "psort", "ptitle"] as const;

export function PostsPanel({ network, accounts, from, to }: { network: string; accounts: string[]; from: string; to: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const open = sp.get("panel") === "1";
  const q = { day: sp.get("pday") ?? undefined, kind: sp.get("ptype") ?? undefined, stories: sp.get("pstories") === "1", sort: sp.get("psort") ?? undefined };
  const title = sp.get("ptitle") ?? (q.stories ? "Stories" : "Posts");
  const d = useData();
  const rows = open ? drillPosts(d, accounts, { from, to }, q, network as Network) : [];
  const close = useCallback(() => {
    const p = new URLSearchParams(sp.toString());
    for (const k of PANEL) p.delete(k);
    router.replace(`${pathname}${p.toString() ? `?${p}` : ""}`, { scroll: false });
  }, [sp, pathname, router]);
  if (!open) return null;
  const csv = () => downloadCsv(`${network}-${q.stories ? "stories" : "posts"}-${from}-${to}`, postsCsv(rows));
  return (
    <Drawer label={title} onClose={close} className="flex w-[min(720px,100cqw)] flex-col">
        <header className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[16px] font-semibold text-text">{title}{q.day ? ` · ${q.day.split("-").reverse().join("/")}` : ""}</h2>
            <p className="text-[13.5px] text-text-3">{rows.length} {rows.length === 1 ? "item" : "items"}</p>
          </div>
          <button type="button" onClick={csv} className="inline-flex h-8 items-center gap-1 rounded-md border border-border-strong px-2.5 text-[13.5px] text-text hover:bg-surface-3"><Download className="h-3.5 w-3.5" /> CSV</button>
          <button type="button" onClick={close} className="rounded p-1 text-text-3 hover:bg-surface-3 hover:text-text" aria-label="Close panel"><X className="h-5 w-5" /></button>
        </header>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-4">
          {rows.length === 0 && <p className="py-10 text-center text-[14px] text-text-3">Nothing here for this selection.</p>}
          <ul className="grid gap-2">{rows.map((p) => <PostLine key={p.post_id} p={p} network={network} />)}</ul>
        </div>
    </Drawer>
  );
}

export function TopPosts({ brand, network, from, to, posts, title = "Top Posts" }: { brand: string; network: string; from: string; to: string; posts: PostRow[]; title?: string }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [sort, setSort] = useState("date");
  const [tags, setTags] = useState<Record<string, string[]>>(() => Object.fromEntries(posts.map((p) => [p.post_id, p.tags])));
  const types = [...new Set(posts.filter((p) => p.kind !== "story").map((p) => p.kind))];
  const list = useMemo(() => {
    let l = posts.filter((p) => p.kind !== "story");
    if (type) l = l.filter((p) => p.kind === type);
    if (q) { const s = q.toLowerCase(); l = l.filter((p) => p.caption.toLowerCase().includes(s) || (tags[p.post_id] ?? []).some((t) => t.toLowerCase().includes(s))); }
    const v = (p: PostRow) => (sort === "engagement" ? engagementOf(p) : sort === "likes" ? p.likes ?? 0 : sort === "comments" ? p.comments ?? 0 : sort === "reach" ? p.reach ?? p.impressions ?? 0 : Date.parse(p.published_at ?? "") || 0);
    return [...l].sort((a, b) => v(b) - v(a));
  }, [posts, q, type, sort, tags]);
  const reachOf = (p: PostRow) => p[rateBase(network as Network)];
  const csv = () => downloadCsv(`${network}-posts-${from}-${to}`, postsCsv(list));
  const saveTags = async (id: string, raw: string) => {
    const next = raw.split(",").map((t) => t.trim()).filter(Boolean);
    setTags((cur) => ({ ...cur, [id]: next }));
    const r = await socialTagsAction(brand, id, next);
    if (r.ok) setTags((cur) => ({ ...cur, [id]: r.data }));
  };
  return (
    <section className="rounded-lg border border-border bg-surface shadow-card" aria-label={title}>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <h2 className="mr-auto text-[16px] font-semibold text-text">{title}</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts or tags" aria-label="Search posts" className="h-8 w-52 rounded-md border border-border-strong bg-surface px-2 text-[14px]" />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Post type" className="h-8 rounded-md border border-border-strong bg-surface px-2 text-[14px]">
          <option value="">All types</option>
          {types.map((t) => <option key={t} value={t}>{KIND_LABEL[t] ?? t}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className="h-8 rounded-md border border-border-strong bg-surface px-2 text-[14px]">
          <option value="date">Newest first</option><option value="engagement">Most engagement</option><option value="likes">Most likes</option><option value="comments">Most comments</option><option value="reach">{network === "linkedin" ? "Most impressions" : "Most reach"}</option>
        </select>
        <button type="button" onClick={csv} className="inline-flex h-8 items-center gap-1 rounded-md border border-border-strong px-2.5 text-[13.5px] text-text hover:bg-surface-3"><Download className="h-3.5 w-3.5" /> CSV</button>
      </div>
      <div className="scroll-thin max-h-[640px] overflow-auto">
        <table className="w-full min-w-[960px] text-left text-[14px]">
          <thead className="sticky top-0 bg-surface-2 text-[12.5px] font-semibold tracking-wide text-text-3 uppercase">
            <tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Caption</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Media</th><th className="px-3 py-2 text-right">Likes</th><th className="px-3 py-2 text-right">Comments</th><th className="px-3 py-2 text-right">Engagement</th><th className="px-3 py-2 text-right">{{ impressions: "Impressions", views: "Views", reach: "Reach" }[rateBase(network as Network)]}</th><th className="px-3 py-2 text-right">Eng. %</th><th className="px-3 py-2">Content bucket</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((p) => {
              const e = engagementOf(p), base = reachOf(p);
              const img = p.thumb_url ?? p.media_url;
              return (
                <tr key={p.post_id} className="align-top hover:bg-surface-2">
                  <td className="px-3 py-2 whitespace-nowrap">{p.permalink ? <Link href={p.permalink} className="text-link hover:underline">{when(p.published_at)}</Link> : when(p.published_at)}</td>
                  <td className="max-w-[360px] px-3 py-2"><p className="line-clamp-3">{p.caption || <span className="text-text-3">No caption</span>}</p></td>
                  <td className="px-3 py-2 text-text-2 uppercase">{KIND_LABEL[p.kind] ?? p.kind}</td>
                  <td className="px-3 py-2">{img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-16 w-16 rounded object-cover" />
                  ) : null}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmt(p.likes)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmt(p.comments)}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmt(e)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmt(base)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{base ? `${Math.round((e / base) * 10000) / 100}` : "–"}</td>
                  <td className="px-3 py-2"><input defaultValue={(tags[p.post_id] ?? []).join(", ")} onBlur={(ev) => saveTags(p.post_id, ev.target.value)} placeholder="Add tags" aria-label="Content bucket tags" className={cn("h-8 w-40 rounded-md border border-border bg-surface px-2 text-[13.5px]")} /></td>
                </tr>
              );
            })}
            {!list.length && <tr><td colSpan={10} className="px-3 py-10 text-center text-text-3">No posts in this period.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
