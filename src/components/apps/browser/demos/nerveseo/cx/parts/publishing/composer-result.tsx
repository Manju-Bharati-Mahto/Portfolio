"use client";

import { ExternalLink, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deletePublishedAction, markManualAction } from "../../pages/publishing/actions";
import Link from "../../shim/link";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { useConfirm } from "../../ui/confirm";
import { Input } from "../../ui/input";
import { pubChannel, type ChannelResult, type PostStatus } from "../../model/publishing/core";
import { ChannelChip } from "./shared";

/** How one network of the post is doing, with the steps a person can take there. */
export function ResultRow({ brandId, postId, kind, r, status, canAuthor, conn, deletable }: { brandId: string; postId: string; kind: string; r?: ChannelResult; status: PostStatus; canAuthor: boolean; conn?: { connected: boolean; reason: string | null }; deletable: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const { confirm, confirmDialog } = useConfirm();
  const tone = !r ? "neutral" : r.status === "published" || r.status === "manual" ? "good" : r.status === "failed" ? "critical" : "warning";
  const label = !r ? (conn?.connected ? "Will publish automatically" : "Channel not connected") : r.status === "manual" ? "Published manually" : r.status === "not_connected" ? "Not published" : r.status === "published" ? "Published" : r.status === "deleted" ? "Deleted" : "Failed";
  const done = r && ["published", "manual", "deleted"].includes(r.status);
  return (
    <div className="rounded-md border border-border px-2.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <ChannelChip kind={kind} withName />
        <Badge tone={tone}>{label}</Badge>
      </div>
      {r?.error && <p className="mt-1 text-[13px] text-text-2">{r.error}</p>}
      {!r && !conn?.connected && conn?.reason && <p className="mt-1 text-[13px] text-text-3">{conn.reason}</p>}
      {r?.url && (
        <Link href={r.url} className="mt-1 inline-flex items-center gap-1 text-[13px] text-link hover:underline">
          View post <ExternalLink className="h-3 w-3" />
        </Link>
      )}
      {canAuthor && r?.status === "published" && r.externalId && deletable && (
        <button
          type="button"
          disabled={pending}
          className="mt-1 ml-3 inline-flex items-center gap-1 text-[13px] text-critical-ink hover:underline"
          onClick={async () =>
            (await confirm({ title: `Delete this post from ${kind === "gbp" ? "Business Profile" : (pubChannel(kind)?.name ?? kind)}?`, description: "It is removed from the network. This cannot be undone." })) &&
            start(async () => {
              const res = await deletePublishedAction(brandId, postId, kind);
              setError(res.ok ? null : res.error);
            })
          }
        >
          <Trash2 className="h-3 w-3" /> Delete from network
        </button>
      )}
      {error && <p className="mt-1 text-[13px] text-critical-ink">{error}</p>}
      {canAuthor && !done && status !== "draft" && (
        open ? (
          <div className="mt-2 flex gap-1">
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Post URL (optional)" aria-label="Post URL" className="h-7 text-[13px]" />
            <Button size="sm" disabled={pending} onClick={() => start(async () => { const res = await markManualAction(brandId, postId, kind, url); setError(res.ok ? null : res.error); if (res.ok) setOpen(false); })}>
              Save
            </Button>
          </div>
        ) : (
          <button type="button" className="mt-1 text-[13px] text-link hover:underline" onClick={() => setOpen(true)}>
            Mark as published manually
          </button>
        )
      )}
      {confirmDialog}
    </div>
  );
}

