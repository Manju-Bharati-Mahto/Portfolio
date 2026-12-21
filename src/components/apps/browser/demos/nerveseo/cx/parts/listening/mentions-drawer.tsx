"use client";

import { X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useData } from "../../data/common";
import { dateLabel } from "../../base/format";
import { feedRows } from "../../model/listening/data";
import { platformFeed, readPlatformFilters } from "../../model/listening/platforms";
import { usePathname, useQuery, useRouter, useSearchParams } from "../../shim/nav";
import { Overlay } from "../../shim/overlay";
import { Button } from "../../ui/button";
import { usePanelFocus } from "./bits";
import { MentionsFeed } from "./mentions-feed";

const PANEL_KEYS = ["panel", "pday", "psent", "pauthor", "psort"] as const;
const SENT_LABEL: Record<string, string> = { positive: "Positive", neutral: "Neutral", negative: "Negative", unknown: "Unknown sentiment" };
type Props = { brandId: string; source: string; from: string; to: string; topic?: string };

/** The mentions behind a bar, a number or an author. Which ones is written in the address, so Back closes it. */
export function MentionsDrawer(props: Props) {
  const q = useQuery();
  return q.panel === "1" ? <Overlay><Panel key={`${q.pday}|${q.psent}|${q.pauthor}|${q.psort}`} {...props} /></Overlay> : null;
}

function Panel({ brandId, source, from, to, topic }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const d = useData();
  const ref = usePanelFocus<HTMLElement>();
  const { pday: day, psent: sentiment, pauthor: author, psort: sort } = useQuery();
  const [pages, setPages] = useState(1);
  const feed = useMemo(() => platformFeed(d, source, { from, to }, readPlatformFilters({ topic, day, sentiment, author, sort }), pages * 30), [d, source, from, to, topic, day, sentiment, author, sort, pages]);
  const rows = useMemo(() => feedRows(d, feed.rows, true), [d, feed.rows]);

  const close = useCallback(() => {
    const q = new URLSearchParams(sp.toString());
    for (const k of PANEL_KEYS) q.delete(k);
    router.replace(`${pathname}?${q}`, { scroll: false });
  }, [sp, pathname, router]);

  const parts = [author ? `by ${author}` : null, sentiment ? SENT_LABEL[sentiment] ?? sentiment : null, day ? `on ${dateLabel(day)}` : `${dateLabel(from)} – ${dateLabel(to)}`, sort === "engagement" ? "most engagement first" : null].filter(Boolean);
  return (
    <div className="pointer-events-auto absolute inset-0" onKeyDown={(e) => { if (e.key === "Escape" && !e.defaultPrevented) { e.stopPropagation(); close(); } }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={close} className="absolute inset-0 bg-black/30" />
      <aside ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Mentions" className="cx-drawer-in absolute top-0 right-0 flex h-full w-[min(760px,100cqw)] flex-col border-l border-border bg-bg shadow-pop outline-none">
        <header className="flex items-start gap-3 border-b border-border bg-surface px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-semibold text-text">{`${feed.total} ${feed.total === 1 ? "mention" : "mentions"}`}</h2>
            <p className="truncate text-[13.5px] text-text-3">{parts.join(" · ")}</p>
          </div>
          <button type="button" onClick={close} className="rounded p-1 text-text-3 hover:bg-surface-3 hover:text-text" aria-label="Close panel"><X className="h-5 w-5" /></button>
        </header>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-4">
          {rows.length === 0 && <p className="py-12 text-center text-[14px] text-text-3">No mentions here.</p>}
          {rows.length > 0 && <MentionsFeed brandId={brandId} mentions={rows} />}
          {feed.total > rows.length && (
            <div className="mt-4 flex justify-center"><Button variant="secondary" onClick={() => setPages((p) => p + 1)}>Load more ({feed.total - rows.length} left)</Button></div>
          )}
        </div>
      </aside>
    </div>
  );
}
