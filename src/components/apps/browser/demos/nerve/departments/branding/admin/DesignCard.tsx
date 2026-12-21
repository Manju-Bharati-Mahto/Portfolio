"use client";
/* eslint-disable @next/next/no-img-element -- pictures drawn in the page or picked by the visitor, held in memory */
import { Clock, ThumbsDown, ThumbsUp, ZoomIn } from "lucide-react";
import { deleteWindow, vote } from "@/lib/demos/nerve-dept-branding";
import { type BrandingDesign } from "@/lib/demos/nerve-dept-branding-types";
import { useMe, useNow } from "../host";
import { Avatar, Badge, cx } from "../parts/admin";
import { act } from "../store";

const URGENT = 10 * 60 * 1000;
const IDLE = "bg-(--nv-surface) border-(--nv-border) text-(--nv-sub) hover:bg-(--nv-canvas)";
/** Vote up, vote down, or take the vote back. */
export function VoteBar({ design, big }: { design: BrandingDesign; big?: boolean }) {
  const { me } = useMe();
  const side = (type: "up" | "down", Icon: typeof ThumbsUp, n: number, on: string) => (
    <button type="button" aria-pressed={design.user_vote === type} aria-label={`${type === "up" ? "Upvote" : "Downvote"}, ${n} so far`} title={type === "up" ? "Upvote" : "Downvote"}
      onClick={() => act((d, now) => vote(d, design.id, me.id, design.user_vote === type ? null : type, now))}
      className={cx("inline-flex items-center gap-1.5 rounded-[4px] border font-semibold transition-colors cursor-pointer", big ? "h-9 px-3 text-sm" : "h-8 px-2.5 text-xs", design.user_vote === type ? on : IDLE)}>
      <Icon className={big ? "w-4 h-4" : "w-3.5 h-3.5"} />{n}
    </button>
  );
  return <div className="flex items-center gap-1.5">{side("up", ThumbsUp, design.upvotes, "bg-(--nv-ecfdf5) text-(--nv-047857) border-(--nv-a7f3d0)")}{side("down", ThumbsDown, design.downvotes, "bg-(--nv-fef2f2) text-(--nv-b91c1c) border-(--nv-fecaca)")}</div>;
}
/** Counts down the hour in which people may delete their own upload. */
export function Countdown({ since }: { since: string }) {
  const left = deleteWindow(since, useNow(1000));
  if (!left) return null;
  return <Badge tone={left < URGENT ? "danger" : "warning"}><Clock className="w-3 h-3" />{Math.floor(left / 60000)}:{String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}</Badge>;
}
export function DesignCard({ design, mine, onOpen }: { design: BrandingDesign; mine: boolean; onOpen: () => void }) {
  return (
    <div className="group bg-(--nv-surface) rounded-[6px] border border-(--nv-border) overflow-hidden hover:border-[var(--nerve-primary)] transition-colors duration-300 flex flex-col min-w-0">
      <button type="button" onClick={onOpen} aria-label={`Open ${design.title}`} className="relative aspect-[4/3] bg-(--nv-raised) overflow-hidden cursor-pointer w-full">
        <img src={design.image_url} alt={design.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
        {mine && <span className="absolute top-2 left-2"><Countdown since={design.created_at} /></span>}
        <span className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-[4px] bg-(--nv-surface)/95 text-(--nv-body) grid place-items-center"><ZoomIn className="w-4 h-4" /></span>
      </button>
      <div className="p-3.5 flex flex-col gap-2.5">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-(--nv-ink) truncate" title={design.title}>{design.title}</p>
          <div className="flex items-center gap-2 mt-1.5 min-w-0"><Avatar name={design.uploader_name} size="xs" /><span className="text-[13px] font-medium text-(--nv-sub) truncate">{design.uploader_name}{design.category && <> · {design.category}</>}</span></div>
        </div>
        <VoteBar design={design} />
      </div>
    </div>
  );
}
