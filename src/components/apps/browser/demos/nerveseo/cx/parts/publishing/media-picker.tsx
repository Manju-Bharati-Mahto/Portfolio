"use client";

import { cn } from "@/lib/cn";
import Link from "../../shim/link";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { AssetThumb } from "./asset-thumb";

export type PickAsset = { id: string; filename: string; mime: string; tags: string[]; approval: string };

/** Files of the library to attach, in the order they are picked. */
export function MediaPicker({ brandId, open, onClose, assets, media, onChange, approvedOnly }: { brandId: string; open: boolean; onClose: () => void; assets: PickAsset[]; media: string[]; onChange: (ids: string[]) => void; approvedOnly: boolean }) {
  return (
    <Dialog open={open} onClose={onClose} title="Asset library" description={approvedOnly ? "Pick media in order. This brand only allows approved assets." : "Pick images, videos or a PDF (in order)."} size="xl" footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
      {assets.length ? (
        <div className="grid grid-cols-3 gap-2 csm:grid-cols-5">
          {assets.map((a) => {
            const i = media.indexOf(a.id);
            const blocked = approvedOnly && a.approval !== "approved" && i < 0;
            return (
              <button key={a.id} type="button" disabled={blocked} aria-pressed={i >= 0} onClick={() => onChange(i >= 0 ? media.filter((m) => m !== a.id) : [...media, a.id])} className={cn("relative aspect-square overflow-hidden rounded-md border-2 bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40", i >= 0 ? "border-brand" : "border-transparent")} title={blocked ? `${a.filename} — not approved` : a.filename}>
                <AssetThumb asset={a} />
                {i >= 0 && <span className="absolute top-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[12px] font-semibold text-white">{i + 1}</span>}
                {a.approval !== "none" && <span className={cn("absolute right-1 bottom-1 rounded px-1 text-[11px] font-medium", a.approval === "approved" ? "bg-good-soft text-good-ink" : a.approval === "rejected" ? "bg-critical-soft text-critical-ink" : "bg-warning-soft text-warning-ink")}>{a.approval}</span>}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[14px] text-text-2">
          The library is empty. <Link className="text-link hover:underline" href={`/cx/publishing/assets?brand=${brandId}`}>Upload images or videos</Link> first.
        </p>
      )}
    </Dialog>
  );
}
