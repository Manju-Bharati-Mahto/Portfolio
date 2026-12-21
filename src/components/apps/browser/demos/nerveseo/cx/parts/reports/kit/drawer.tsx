"use client";

import { Download, ExternalLink, FileText, Filter, Ticket, Trash2, X } from "lucide-react";
import { useRouter } from "../../../shim/nav";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "../../../shim/link";
import { Overlay } from "../../../shim/overlay";
import { useData } from "../../../data/common";
import { createTicketAction, drillDeleteCommentAction, drillExportAction } from "../../../pages/reports/actions";
import { Badge } from "../../../ui/badge";
import { useConfirm } from "../../../ui/confirm";
import { Menu, MenuItem } from "../../../ui/dialog";
import { Input, Select } from "../../../ui/input";
import { downloadBlob } from "../../../base/csv";
import { crmLabel } from "../../../model/inbox/model";
import { mediaLabel } from "../../../model/ops/model";
import { drillItems, type DrillItem } from "../../../model/reports/drill";
import { dmy, rangeLabel, SENTIMENT_LABEL, drillWindow, type DrillSpec, type Refine, type Sentiment } from "../../../model/reports/model";
import { cn } from "@/lib/cn";
import { NetworkAvatar } from "./avatar";

const SENT_CLS: Record<Sentiment, string> = { positive: "bg-good-soft text-good-ink", negative: "bg-critical-soft text-critical-ink", neutral: "bg-surface-3 text-text-2" };

const looksLikeId = (h: string) => /^(UC[\w-]{22}|urn:|\d{6,}$|[0-9a-f]{8}-[0-9a-f]{4}-)/i.test(h.replace(/^@/, ""));
export const ticketHref = (brand: string, id: string) => `/cx/ticket/${id}?brand=${encodeURIComponent(brand)}`;

/** The list of records behind a number, sliding in from the right of the demo's window. */
export function DrillDrawer({ brand, spec, onClose }: { brand: string; spec: DrillSpec | null; onClose: () => void }) {
  return spec ? <Overlay><Drawer key={JSON.stringify(spec)} brand={brand} spec={spec} onClose={onClose} /></Overlay> : null;
}

function Drawer({ brand, spec, onClose }: { brand: string; spec: DrillSpec; onClose: () => void }) {
  const router = useRouter();
  const data = useData();
  const [pages, setPages] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [showFilter, setShowFilter] = useState(false);
  const [refine, setRefine] = useState<Refine>({});
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(false);
  const { confirm, confirmDialog } = useConfirm();
  const [deleted, setDeleted] = useState<Set<string>>(() => new Set());
  const sentinel = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const { items, total, more, media } = useMemo(() => drillItems(data, spec, pages, refine), [data, spec, pages, refine]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const frame = requestAnimationFrame(() => setShown(true));
    return () => {
      cancelAnimationFrame(frame);
      before?.focus();
    };
  }, []);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more) return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setPages((p) => p + 1), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [more, pages]);

  const apply = (f: Refine) => {
    setRefine(f);
    setPages(1);
  };
  const exportAs = async (format: "csv" | "xlsx") => {
    const r = await drillExportAction(spec, format, refine);
    if (!r.ok) return setError(r.error);
    downloadBlob(r.data.name, r.data.blob);
  };
  const openItem = (i: DrillItem) => {
    onClose();
    if (i.href) return router.push(i.href);
    if (i.ticketId) router.push(ticketHref(brand, i.ticketId));
  };
  const createTicket = async (i: DrillItem) => {
    if (!i.mentionId) return;
    const r = await createTicketAction(i.mentionId);
    if (!r.ok) return setError(r.error);
    onClose();
    router.push(ticketHref(brand, r.data.id));
  };

  const deleteComment = async (i: DrillItem) => {
    if (!i.ticketId) {
      setError("This comment isn't linked to a ticket yet, so it can't be deleted from here. Open it in the inbox and delete it there.");
      return;
    }
    const net = i.network === "instagram" ? "Instagram" : "Facebook";
    const ok = await confirm({
      title: `Delete this comment on ${net}?`,
      description: `The comment by ${i.author} is removed from ${net} for everyone. Ticket #${i.ticketNumber ?? ""} stays in the inbox, marked deleted. This can't be undone.`,
      tone: "danger",
    });
    if (!ok) return;
    const r = await drillDeleteCommentAction(i.ticketId);
    if (!r.ok) return setError(r.error);
    setDeleted((d) => new Set(d).add(i.key));
  };

  const win = drillWindow(spec);
  return (
    <div
      className="pointer-events-auto absolute inset-0 z-[60] overflow-hidden"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return;
        e.stopPropagation();
        onClose();
      }}
    >
      <div className={cn("absolute inset-0 bg-black/40 transition-opacity duration-200", shown ? "opacity-100" : "opacity-0")} onClick={onClose} />
      <aside
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={spec.title}
        className={cn(
          "absolute top-0 right-0 flex h-full w-full flex-col border-l border-border bg-surface shadow-modal transition-transform duration-200 ease-out focus:outline-none csm:w-[560px]",
          shown ? "translate-x-0" : "translate-x-full",
        )}
      >
            <header className="flex items-start gap-2 border-b border-border px-4 py-3">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[16px] font-semibold text-text">{spec.title}</h2>
                <p className="mt-0.5 text-[13px] text-text-3">
                  {`${total.toLocaleString("en-US")} item${total === 1 ? "" : "s"} · ${win.from === win.to ? dmy(win.from) : rangeLabel(win)}`}
                </p>
              </div>
              <button type="button" onClick={() => setShowFilter((s) => !s)} className={cn("rounded-md p-2 text-text-2 hover:bg-surface-3 hover:text-text", showFilter && "bg-surface-3 text-text")} title="Filter within this slice" aria-pressed={showFilter}>
                <Filter className="h-4 w-4" />
                <span className="sr-only">Filter</span>
              </button>
              <Menu
                align="right"
                trigger={() => (
                  <button type="button" className="rounded-md p-2 text-text-2 hover:bg-surface-3 hover:text-text" title="Download">
                    <Download className="h-4 w-4" />
                    <span className="sr-only">Download</span>
                  </button>
                )}
              >
                {(close) => (
                  <>
                    <MenuItem onClick={() => (close(), exportAs("csv"))}>Download CSV</MenuItem>
                    <MenuItem onClick={() => (close(), exportAs("xlsx"))}>Download XLSX</MenuItem>
                  </>
                )}
              </Menu>
              <button type="button" onClick={onClose} className="rounded-md p-2 text-text-2 hover:bg-surface-3 hover:text-text" title="Close (Esc)">
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </button>
            </header>
            {showFilter && (
              <form
                className="flex flex-wrap items-center gap-2 border-b border-border bg-surface-2 px-4 py-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  apply({ ...refine, q });
                }}
              >
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search text or author" className="h-8 min-w-40 flex-1 text-[14px]" aria-label="Search within slice" />
                {!spec.sentiment && (
                  <Select value={refine.sentiment ?? ""} onChange={(e) => apply({ ...refine, q, sentiment: e.target.value as Sentiment | "" })} className="h-8 w-32 text-[14px]" aria-label="Sentiment">
                    <option value="">Any sentiment</option>
                    {(["positive", "negative", "neutral"] as const).map((s) => <option key={s} value={s}>{SENTIMENT_LABEL[s]}</option>)}
                  </Select>
                )}
                {media.length > 1 && !spec.mediaType && (
                  <Select value={refine.mediaType ?? ""} onChange={(e) => apply({ ...refine, q, mediaType: e.target.value })} className="h-8 w-40 text-[14px]" aria-label="Media type">
                    <option value="">Any media type</option>
                    {media.map((m) => <option key={m} value={m}>{mediaLabel(m)}</option>)}
                  </Select>
                )}
              </form>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {error && <p className="m-4 rounded-md bg-critical-soft px-3 py-2 text-[14px] text-critical-ink">{error}</p>}
              {!error && !items.length && <p className="px-4 py-16 text-center text-[14px] text-text-3">No items in this slice.</p>}
              <ul className="divide-y divide-border">
                {items.map((i) => {
                  const actionable = !!(i.ticketId || i.href);
                  return (
                    <li key={i.key}>
                      <div
                        role={actionable ? "link" : undefined}
                        tabIndex={actionable ? 0 : undefined}
                        onClick={() => actionable && openItem(i)}
                        onKeyDown={(e) => actionable && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), openItem(i))}
                        className={cn("flex gap-3 px-4 py-3", actionable && "cursor-pointer hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none")}
                      >
                        <NetworkAvatar name={i.author} network={i.network} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-[14.5px] font-semibold text-text">{i.author}</span>
                              {i.handle && i.handle !== i.author && !looksLikeId(i.handle) && <span className="block truncate text-[13px] text-text-3">{i.handle.startsWith("@") || /\s/.test(i.handle) ? i.handle : `@${i.handle}`}</span>}
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {i.sentiment && <span className={cn("rounded px-1.5 py-0.5 text-[12px] font-semibold", SENT_CLS[i.sentiment])}>{SENTIMENT_LABEL[i.sentiment]}</span>}
                              {i.ticketId ? (
                                <Link href={ticketHref(brand, i.ticketId)} onClick={(e) => (e.stopPropagation(), onClose())} className="rounded p-1 text-text-3 hover:bg-surface-3 hover:text-text" title={`Ticket #${i.ticketNumber ?? ""} details`}>
                                  <FileText className="h-3.5 w-3.5" />
                                  <span className="sr-only">Ticket details</span>
                                </Link>
                              ) : (
                                <span className="rounded p-1 text-text-3" title="Not a ticket yet">
                                  <FileText className="h-3.5 w-3.5 opacity-50" />
                                </span>
                              )}
                              {i.deletable && !deleted.has(i.key) && (
                                <button type="button" onClick={(e) => (e.stopPropagation(), deleteComment(i))} className="rounded p-1 text-text-3 hover:bg-critical-soft hover:text-critical-ink disabled:opacity-60" title={`Delete this comment on ${i.network === "instagram" ? "Instagram" : "Facebook"}`}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span className="sr-only">Delete comment</span>
                                </button>
                              )}
                              {i.url ? (
                                <Link href={i.url} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-0.5 text-[13.5px] text-link hover:underline" title="Open original">
                                  {dmy(i.at)}
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                              ) : (
                                <span className="text-[13.5px] text-link">{dmy(i.at)}</span>
                              )}
                            </div>
                          </div>
                          {i.title && i.title !== i.text && i.kind !== "ticket" && <p className="mt-1 line-clamp-1 text-[14px] font-medium text-text">{i.title}</p>}
                          <p className="mt-0.5 line-clamp-3 text-[14px] break-words whitespace-pre-line text-text-2">{i.text}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="text-[12.5px] text-text-3">{mediaLabel(i.mediaType)}</span>
                            {i.ticketNumber != null && <Badge>Ticket #{i.ticketNumber}</Badge>}
                            {i.badge && i.kind === "ticket" && <Badge tone="info">{crmLabel(i.badge)}</Badge>}
                            {deleted.has(i.key) && <Badge tone="critical">Deleted on the platform</Badge>}
                            {i.badge && i.kind !== "ticket" && <Badge>{i.badge.replace(/_/g, " ")}</Badge>}
                            {!i.ticketId && i.mentionId && (
                              <button
                                type="button"
                                onClick={(e) => (e.stopPropagation(), createTicket(i))}
                                className="ml-auto inline-flex h-7 items-center gap-1 rounded-md border border-border-strong bg-surface px-2 text-[13px] font-medium text-text hover:bg-surface-3 disabled:opacity-60"
                              >
                                <Ticket className="h-3.5 w-3.5" /> Create ticket
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {more && (
                <div ref={sentinel} className="flex justify-center py-4">
                  <button type="button" onClick={() => setPages((p) => p + 1)} className="inline-flex items-center gap-1.5 rounded-md border border-border-strong px-3 py-1.5 text-[13.5px] text-text-2 hover:bg-surface-3">
                    Load more
                  </button>
                </div>
              )}
            </div>
      </aside>
      {confirmDialog}
    </div>
  );
}
