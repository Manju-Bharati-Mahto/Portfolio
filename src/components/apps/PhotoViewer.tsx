"use client";

import { useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/os/Icons";
import { portfolio } from "@/config/portfolio.data";

const round = "grid size-9 place-items-center rounded-full border border-[#5b7795] bg-[linear-gradient(#f4f8fc,#cfdcea_50%,#b9cbdf_51%,#dbe6f1)] text-[#1e395b] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7)] enabled:hover:border-[#3c7fb1] enabled:hover:bg-[linear-gradient(#eaf6fd,#bee6fd_50%,#a7d9f5_51%,#d9f0fc)] disabled:opacity-40";

function Arrow({ back }: { back?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className={back ? "-scale-x-100" : ""}>
      <path d="M4 2l6 5-6 5z" fill="currentColor" />
    </svg>
  );
}

/** Windows Photo Viewer, showing the photos of me listed in portfolio.data.ts. */
export default function PhotoViewer() {
  const photos = portfolio.photosOfMe;
  const [at, setAt] = useState(0);
  const photo = photos[at];
  const go = (by: number) => setAt((i) => (i + by + photos.length) % photos.length);

  const onKeyDown = (e: KeyboardEvent) => {
    if (photos.length < 2) return;
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else return;
    e.preventDefault();
  };

  return (
    <div className="flex h-full flex-col bg-[#f5f8fb] outline-none" tabIndex={0} onKeyDown={onKeyDown} aria-label="Photos of me">
      <div className="toolbar flex shrink-0 items-center gap-4 px-3 py-[5px]">
        <span>File</span>
        <span>Print</span>
        <span>E-mail</span>
        <span className="ml-auto text-[#4c607a]">{photos.length ? `${at + 1} of ${photos.length}` : "No pictures"}</span>
      </div>

      <figure className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-4">
        {photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={photo.src} src={photo.src} alt={photo.caption} className="blink-in min-h-0 max-w-full flex-1 object-contain shadow-[0_2px_10px_rgba(0,0,0,0.25)]" />
            <figcaption className="shrink-0 text-center text-[13px] text-[#333]">{photo.caption}</figcaption>
          </>
        ) : (
          <div className="text-center text-[#4c607a]">
            <Icon name="pictures" size={64} className="mx-auto mb-3 opacity-80" />
            <p className="text-[14px] text-[#1e395b]">Photos of me are on their way.</p>
            <p className="mt-1">Check back soon.</p>
          </div>
        )}
      </figure>

      <div className="flex shrink-0 items-center justify-center gap-3 border-t border-[#b6c6db] bg-[linear-gradient(#e9f0f8,#cddbea)] py-2">
        <button className={round} aria-label="Previous photo" title="Previous (Left arrow)" disabled={photos.length < 2} onClick={() => go(-1)}><Arrow back /></button>
        <button className={round} aria-label="Next photo" title="Next (Right arrow)" disabled={photos.length < 2} onClick={() => go(1)}><Arrow /></button>
      </div>
    </div>
  );
}
