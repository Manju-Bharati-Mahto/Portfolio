"use client";
/* eslint-disable @next/next/no-img-element -- pictures drawn in the page or picked by the visitor, held in memory */
import { useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Tag, ThumbsDown, ThumbsUp, Trash2, X } from "lucide-react";
import { deleteWindow, nameOf, removeDesign } from "@/lib/demos/nerve-dept-branding";
import { type BrandingDesign } from "@/lib/demos/nerve-dept-branding-types";
import { ask, Overlay } from "../../../main/host";
import { dayMonthYear, useData, useMe, useNow } from "../host";
import { Countdown, VoteBar } from "./DesignCard";
import { Badge, cx, DS, FieldTile } from "../parts/admin";
import { act } from "../store";

const NAV = "w-10 h-10 rounded-[4px] bg-(--nv-surface) text-(--nv-body) hover:bg-[var(--nerve-primary)] hover:text-[var(--nerve-on-primary)] grid place-items-center transition-colors disabled:opacity-30 disabled:pointer-events-none shrink-0 cursor-pointer shadow-lg @max-3xl:absolute @max-3xl:top-[30%] @max-3xl:z-10";
/** One design large, with its votes and details. */
export function Lightbox({ designs, index, onMove, onClose }: { designs: BrandingDesign[]; index: number; onMove: (i: number) => void; onClose: () => void }) {
  const { me, admin } = useMe();
  const data = useData((x) => x);
  const [voters, setVoters] = useState(false);
  const d = designs[index];
  const now = useNow(1000), mine = d?.uploader_id === me.id;
  if (!d) return null;
  const votes = data.votes.filter((v) => v.design_id === d.id);
  const remove = async () => { if (await ask(`Delete "${d.title}"? This cannot be undone.`)) { if (act((x, at) => removeDesign(x, d.id, me, at), "Design deleted.")) onClose(); } };
  const step = (i: number) => { setVoters(false); onMove(i); };
  return (
    <Overlay onClose={onClose} onClick={onClose} onKeyDownCapture={(e) => { if (e.key === "ArrowRight" && index < designs.length - 1) step(index + 1); if (e.key === "ArrowLeft" && index) step(index - 1); }} className="absolute inset-0 bg-black/80 flex items-center justify-center z-50 p-3">
      <div className="relative flex items-center gap-3 max-w-5xl w-full max-h-full" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => step(index - 1)} disabled={index === 0} className={cx(NAV, "left-2")} aria-label="Previous design"><ChevronLeft className="w-5 h-5" /></button>
        <div className="flex-1 min-w-0 bg-(--nv-surface) rounded-[6px] overflow-hidden border border-(--nv-border) flex flex-col @3xl:flex-row max-h-[calc(100cqh-1.5rem)]">
          <div className="flex-1 min-h-0 bg-(--nv-raised) grid place-items-center @3xl:min-h-80"><img src={d.image_url} alt={d.title} className="max-w-full max-h-[45cqh] @3xl:max-h-[85cqh] object-contain" /></div>
          <div className="w-full @3xl:w-72 p-4 flex flex-col gap-3 overflow-y-auto shrink-0 max-h-[50cqh] @3xl:max-h-none border-t @3xl:border-t-0 @3xl:border-l border-(--nv-border)">
            <div className="flex items-start justify-between gap-2"><h2 className={DS.h3}>{d.title}</h2><button type="button" onClick={onClose} className={DS.iconBtnSm} aria-label="Close"><X className="w-4 h-4" /></button></div>
            {d.description && <p className="text-sm text-(--nv-sub) leading-relaxed">{d.description}</p>}
            <div className="grid grid-cols-2 gap-2 border-t border-(--nv-border) pt-3">
              <FieldTile label="Uploader" value={d.uploader_name} className="col-span-2" /><FieldTile label="Category" value={d.category || "None"} /><FieldTile label="Uploaded" value={dayMonthYear(d.created_at)} />
            </div>
            <VoteBar design={d} big />
            {d.tags.length > 0 && <div className="flex flex-wrap gap-1.5 border-t border-(--nv-border) pt-2.5">{d.tags.map((t) => <Badge key={t} tone="info"><Tag className="w-2.5 h-2.5" />{t}</Badge>)}</div>}
            {admin && (
              <div className="border-t border-(--nv-border) pt-2.5">
                <button type="button" onClick={() => setVoters(!voters)} aria-expanded={voters} className={cx(DS.link, "text-xs min-h-8")}>{voters ? "Hide voters" : `View voters (${votes.length})`}</button>
                {voters && (votes.length ? votes.map((v) => (
                  <p key={v.user_id} className="flex items-center justify-between text-xs py-1"><span className="text-(--nv-ink) font-medium truncate">{nameOf(data, v.user_id)}</span><span className={cx("font-semibold shrink-0 ml-2 inline-flex items-center gap-1", v.type === "up" ? "text-(--nv-047857)" : "text-(--nv-dc2626)")}>{v.type === "up" ? <ThumbsUp className="w-3 h-3" /> : <ThumbsDown className="w-3 h-3" />}{v.type === "up" ? "Up" : "Down"}</span></p>
                )) : <p className={DS.muted}>No votes yet.</p>)}
              </div>
            )}
            {admin || (mine && deleteWindow(d.created_at, now) > 0) ? <button type="button" onClick={() => void remove()} className={cx(DS.btn, DS.btnDanger, DS.btnSm, "mt-auto w-full")}><Trash2 className="w-4 h-4" />Delete design{!admin && <Countdown since={d.created_at} />}</button>
              : mine && <p className="mt-auto flex items-center gap-2 px-3 py-2 text-xs text-(--nv-sub) bg-(--nv-canvas) border border-(--nv-border) rounded-[4px]"><Clock className="w-3.5 h-3.5 shrink-0" />The hour for deleting this is over. Ask an admin.</p>}
          </div>
        </div>
        <button type="button" onClick={() => step(index + 1)} disabled={index === designs.length - 1} className={cx(NAV, "right-2")} aria-label="Next design"><ChevronRight className="w-5 h-5" /></button>
      </div>
    </Overlay>
  );
}
