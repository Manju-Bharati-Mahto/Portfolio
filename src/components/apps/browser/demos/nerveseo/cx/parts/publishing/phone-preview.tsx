"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { pubChannel } from "../../model/publishing/core";
import { AssetThumb } from "./asset-thumb";

const FOLD: Record<string, number> = { facebook: 480, instagram: 125, linkedin: 210, x: 10_000, youtube: 300, threads: 500, gbp: 300 };

export function PhonePreview({ kind, name, text, media, firstComment }: { kind: string; name: string; text: string; media: { id: string; filename: string; mime: string }[]; firstComment: string }) {
  const [more, setMore] = useState(false);
  const fold = FOLD[kind] ?? 300;
  const shown = more || text.length <= fold ? text : `${text.slice(0, fold).trimEnd()}…`;
  const handle = name.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const mediaBox = media.length > 0 && (
    <div className={cn("grid gap-0.5 overflow-hidden bg-surface-3", kind === "instagram" ? "aspect-square" : "aspect-[4/3]", media.length > 1 && kind !== "instagram" && "grid-cols-2")}>
      {(kind === "instagram" ? media.slice(0, 1) : media.slice(0, 4)).map((m) => <AssetThumb key={m.id} asset={m} />)}
    </div>
  );
  const textEl = (
    <p className="px-3 py-2 text-[14px] break-words whitespace-pre-wrap">
      {kind === "instagram" && <span className="mr-1 font-semibold">{handle}</span>}
      {shown}
      {!more && text.length > fold && (
        <button type="button" className="ml-1 text-text-3" onClick={() => setMore(true)}>
          {kind === "instagram" ? "more" : "See more"}
        </button>
      )}
    </p>
  );
  return (
    <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[22px] border-4 border-border-strong bg-surface shadow-card">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand-ink">{name.slice(0, 1).toUpperCase()}</span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[14px] font-semibold">{kind === "instagram" ? handle : name}</div>
          <div className="text-[12px] text-text-3">{kind === "x" ? `@${handle} · now` : kind === "linkedin" ? "Company page · now" : kind === "youtube" ? "Community · now" : "Just now"}</div>
        </div>
      </div>
      {kind === "instagram" ? (
        <>
          {mediaBox || <div className="flex aspect-square items-center justify-center bg-surface-3 text-[13px] text-text-3">Image or video required</div>}
          {textEl}
        </>
      ) : (
        <>
          {textEl}
          {mediaBox}
        </>
      )}
      <div className="flex justify-around border-t border-border py-2 text-[12.5px] text-text-3">
        <span>Like</span>
        <span>Comment</span>
        <span>{kind === "x" ? "Repost" : "Share"}</span>
      </div>
      {firstComment.trim() && pubChannel(kind)?.firstComment && (
        <div className="border-t border-border px-3 py-2 text-[13px]">
          <span className="font-semibold">{kind === "instagram" ? handle : name}</span> <span className="whitespace-pre-wrap">{firstComment}</span>
          <div className="text-[12px] text-text-3">{kind === "x" ? "Reply" : "First comment"}</div>
        </div>
      )}
      <div className="border-t border-border px-3 py-1.5 text-center text-[12px] text-text-3">Preview — actual rendering varies by app</div>
    </div>
  );
}
