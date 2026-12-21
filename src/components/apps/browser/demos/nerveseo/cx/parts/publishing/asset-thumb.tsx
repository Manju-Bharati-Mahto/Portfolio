"use client";

import { FileText, Film } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAssetUrl } from "../../data/publish";

type Asset = { id: string; filename: string; mime: string };
export const kindOf = (mime: string) => (mime.startsWith("video/") ? "video" : mime.startsWith("image/") ? "image" : "document") as "image" | "video" | "document";

/** A file of the library as a picture. Files without one (PDFs, the sample video) get a plain tile with their name. */
export function AssetThumb({ asset, className = "h-full w-full object-cover", controls }: { asset: Asset | undefined; className?: string; controls?: boolean }) {
  const url = useAssetUrl()(asset?.id ?? ""), kind = kindOf(asset?.mime ?? "");
  // The picture is a drawing made in this browser, so there is nothing for next/image to load
  // eslint-disable-next-line @next/next/no-img-element
  if (kind === "image" && url) return <img src={url} alt={asset!.filename} className={className} />;
  if (kind === "video" && url) return <video src={url} className={className} muted={!controls} controls={controls} preload="metadata" />;
  const Icon = kind === "video" ? Film : FileText;
  return (
    <span className={cn("flex h-full w-full flex-col items-center justify-center gap-1 p-1 text-center text-[11.5px]", kind === "video" ? "bg-[#2b3246] text-white" : "text-text-2", controls && "min-h-40")}>
      <Icon className="h-5 w-5" />
      <span className="line-clamp-2 break-all">{asset?.filename ?? "Deleted file"}</span>
    </span>
  );
}
