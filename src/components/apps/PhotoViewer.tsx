"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/os/Icons";
import type { AppProps } from "@/config/apps.registry";
import { visit } from "@/lib/actions";
import { folderAt, shelves, type Book, type MediaFolder, type MediaPhoto, type SiteContent } from "@/lib/content";
import { mediaPathFor, pickFiles, preparePdf, preparePhoto } from "@/lib/upload";
import { mediaUrl, useContent } from "@/store/useContent";
import { useWindowStore } from "@/store/useWindowStore";
import { BookCover } from "./shared/BookCover";

const round = "grid size-9 place-items-center rounded-full border border-[#5b7795] bg-[linear-gradient(#f4f8fc,#cfdcea_50%,#b9cbdf_51%,#dbe6f1)] text-[#1e395b] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7)] enabled:hover:border-[#3c7fb1] enabled:hover:bg-[linear-gradient(#eaf6fd,#bee6fd_50%,#a7d9f5_51%,#d9f0fc)] disabled:opacity-40";

function Arrow({ back }: { back?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className={back ? "-scale-x-100" : ""}>
      <path d="M4 2l6 5-6 5z" fill="currentColor" />
    </svg>
  );
}

const fail = (message: string) => useWindowStore.getState().openDialog("Windows Photo Viewer", { kind: "error", heading: "That didn't work.", message, buttons: [{ label: "OK" }] });

/** The viewer's frame: toolbar, the picture, the corner panel and the arrows. */
function Frame({ label, count, index, go, stage, panelTitle, panel, empty }: {
  label: string;
  count: number;
  index: number;
  go: (by: number) => void;
  stage: ReactNode;
  panelTitle: string;
  panel: ReactNode;
  empty: ReactNode;
}) {
  const [info, setInfo] = useState(true);
  const onKeyDown = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    if (count < 2) return;
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else return;
    e.preventDefault();
  };

  return (
    <div className="flex h-full flex-col bg-[#f5f8fb] outline-none" tabIndex={0} onKeyDown={onKeyDown} aria-label={label}>
      <div className="toolbar flex shrink-0 items-center gap-4 px-3 py-[5px]">
        <span>File</span>
        <span>Print</span>
        <span>E-mail</span>
        <button className="ml-auto" aria-expanded={info} onClick={() => setInfo(!info)}>{info ? "Hide info" : "Show info"}</button>
        <span className="text-[#4c607a]">{count ? `${index + 1} of ${count}` : "No pictures"}</span>
      </div>

      <div className="relative min-h-0 flex-1">
        {count ? (
          <button className="flex size-full cursor-default items-center justify-center p-4 max-md:items-start max-md:pt-6" aria-label={info ? "Hide info" : "Show info"} onClick={() => setInfo(!info)}>
            {stage}
          </button>
        ) : (
          <div className="grid size-full place-items-center p-4 text-center text-[#4c607a]">{empty}</div>
        )}

        {count > 0 && (
          <section
            aria-label={panelTitle}
            className={`absolute right-2 top-2 flex max-h-[calc(100%-16px)] w-[min(340px,calc(100%-16px))] origin-top-right flex-col max-md:bottom-2 max-md:top-auto max-md:max-h-[58%] max-md:origin-bottom-right overflow-hidden rounded-[3px] border border-[#8fa3bb] bg-white/97 shadow-[0_4px_16px_rgba(0,0,0,0.28)] transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none ${info ? "opacity-100" : "pointer-events-none scale-95 opacity-0"}`}
            aria-hidden={!info}
          >
            <header className="flex shrink-0 items-center gap-2 border-b border-[#d5dfeb] bg-[linear-gradient(#fdfeff,#e6eef8)] px-2.5 py-1.5">
              <Icon name="info" size={16} />
              <h2 className="flex-1 text-[13px] text-heading">{panelTitle}</h2>
              <button className="px-1 text-[#4c607a] hover:text-black" aria-label="Hide info" tabIndex={info ? 0 : -1} onClick={() => setInfo(false)}>▴</button>
            </header>
            <div className="scroll min-h-0 p-2.5">{panel}</div>
          </section>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-center gap-3 border-t border-[#b6c6db] bg-[linear-gradient(#e9f0f8,#cddbea)] py-2">
        <button className={round} aria-label="Previous" title="Previous (Left arrow)" disabled={count < 2} onClick={() => go(-1)}><Arrow back /></button>
        <button className={round} aria-label="Next" title="Next (Right arrow)" disabled={count < 2} onClick={() => go(1)}><Arrow /></button>
      </div>
    </div>
  );
}

const fieldClass = "field mt-0.5 block w-full !py-1";
const Label = ({ text, children }: { text: string; children: ReactNode }) => (
  <label className="mb-2 block text-[#4c607a]">
    {text}
    {children}
  </label>
);

/* ── Photos ──────────────────────────────────────────────────────────────── */

function PhotoStage({ photo }: { photo: MediaPhoto }) {
  if (!photo.src)
    return (
      <span className="flex aspect-[4/3] w-[min(440px,80%)] flex-col items-center justify-center gap-3 border border-[#c8b98a] bg-[linear-gradient(#fffdf4,#f3ead0)] p-6 text-center font-serif text-[#6b5a2a] shadow-[0_2px_10px_rgba(0,0,0,0.2)]">
        <span className="text-[34px]">✦</span>
        <span className="text-[18px] leading-snug">{photo.title || "Untitled"}</span>
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={photo.src} src={mediaUrl(photo.src)} alt={photo.title || "Photo"} className="blink-in max-h-full max-w-full object-contain shadow-[0_2px_10px_rgba(0,0,0,0.25)]" />;
}

function PhotoPanel({ photo, folder, owner, change }: { photo: MediaPhoto; folder: MediaFolder; owner: boolean; change: (fn: (p: MediaPhoto, f: MediaFolder) => void) => void }) {
  if (!owner)
    return (
      <>
        {photo.title && <p className="text-[14px] font-semibold text-[#1e395b]">{photo.title}</p>}
        {photo.story ? <p className="mt-1 whitespace-pre-line leading-relaxed text-[#333]">{photo.story}</p> : !photo.title && <p className="text-[#6d7f95]">{folder.name}</p>}
      </>
    );
  return (
    <>
      <Label text="Title">
        <input className={fieldClass} value={photo.title} maxLength={160} placeholder="e.g. Demo day at the Odoo x Parul University Hackathon" onChange={(e) => change((p) => void (p.title = e.target.value))} />
      </Label>
      <Label text="The story (what happened, what we built, what I learned)">
        <textarea className={`${fieldClass} min-h-32 resize-y leading-snug`} value={photo.story} maxLength={3000} onChange={(e) => change((p) => void (p.story = e.target.value))} />
      </Label>
      <div className="flex flex-wrap gap-1.5">
        <button
          className="btn"
          onClick={async () => {
            const [file] = await pickFiles("image/*", false);
            if (!file) return;
            try {
              const { blob, ext } = await preparePhoto(file);
              const src = mediaPathFor([folder.id], file.name, ext);
              useContent.getState().attach(src, blob);
              change((p, f) => {
                if (f.cover === p.src) f.cover = src;
                p.src = src;
              });
            } catch (error) {
              fail(error instanceof Error ? error.message : "Couldn't add that picture.");
            }
          }}
        >
          {photo.src ? "Replace picture" : "Add picture"}
        </button>
        <button
          className="btn"
          onClick={() => {
            if (!window.confirm("Delete this photo? It's gone for everyone once you save.")) return;
            change((p, f) => {
              f.photos = f.photos.filter((x) => x.id !== p.id);
              if (f.cover === p.src) delete f.cover;
            });
          }}
        >
          Delete
        </button>
      </div>
    </>
  );
}

function FolderPhotos({ where, start }: { where: string[]; start: string }) {
  const content = useContent((s) => s.draft ?? s.live);
  const owner = useContent((s) => !!s.owner);
  const [id, setId] = useState(start);
  const folder = folderAt(content.media, where);
  const photos = folder?.photos ?? [];
  const index = Math.max(0, photos.findIndex((p) => p.id === id));
  const photo = photos[index];
  const go = (by: number) => setId(photos[(index + by + photos.length) % photos.length].id);
  const change = (fn: (p: MediaPhoto, f: MediaFolder) => void) =>
    useContent.getState().edit((c: SiteContent) => {
      const f = folderAt(c.media, where);
      const p = f?.photos.find((x) => x.id === photo?.id);
      if (f && p) fn(p, f);
    });

  return (
    <Frame
      label={folder ? `Photos: ${folder.name}` : "Photos"}
      count={photos.length}
      index={index}
      go={go}
      stage={photo && <PhotoStage photo={photo} />}
      panelTitle={folder?.name ?? "About this photo"}
      panel={photo && folder && <PhotoPanel photo={photo} folder={folder} owner={owner} change={change} />}
      empty={
        <div>
          <Icon name="pictures" size={64} className="mx-auto mb-3 opacity-80" />
          <p className="text-[14px] text-[#1e395b]">No photos here yet.</p>
          <p className="mt-1">Check back soon.</p>
        </div>
      }
    />
  );
}

/* ── Books ───────────────────────────────────────────────────────────────── */

function Stars({ rating }: { rating: number }) {
  return (
    <span className="text-[14px] tracking-[1px] text-[#e3a21a]" aria-label={`${rating} out of 5`} title={`${rating} out of 5`}>
      {"★".repeat(rating)}
      <span className="text-[#c9d3df]">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

function BookPanel({ book, owner, change }: { book: Book; owner: boolean; change: (fn: (b: Book, c: SiteContent) => void) => void }) {
  const { open } = useWindowStore.getState();
  const readers = (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {book.file && <button className="btn btn-default" onClick={() => open("reader", { param: mediaUrl(book.file), title: `${book.title} - Reader`, max: true })}>Read the PDF</button>}
      {book.link && <button className="btn" onClick={() => visit(book.title, book.link!)}>Find the book</button>}
    </div>
  );

  if (!owner)
    return (
      <>
        <p className="text-[14px] font-semibold text-[#1e395b]">{book.title}</p>
        <p className="text-[#4c607a]">{[book.author && `by ${book.author}`, shelves.find((s) => s.id === book.shelf)?.label].filter(Boolean).join(" · ")}</p>
        {book.rating > 0 && <Stars rating={book.rating} />}
        {book.about && (
          <>
            <h3 className="mt-2 text-[12px] font-semibold uppercase tracking-wide text-[#6d7f95]">About the book</h3>
            <p className="whitespace-pre-line leading-relaxed text-[#333]">{book.about}</p>
          </>
        )}
        {book.review && (
          <>
            <h3 className="mt-2 text-[12px] font-semibold uppercase tracking-wide text-[#6d7f95]">My take</h3>
            <p className="whitespace-pre-line leading-relaxed text-[#333]">{book.review}</p>
          </>
        )}
        {(book.file || book.link) && readers}
      </>
    );

  const upload = async (kind: "cover" | "file") => {
    const [file] = await pickFiles(kind === "cover" ? "image/*" : "application/pdf", false);
    if (!file) return;
    try {
      const { blob, ext } = kind === "cover" ? await preparePhoto(file) : preparePdf(file);
      const ref = mediaPathFor(["books"], `${book.title} ${kind}`, ext);
      useContent.getState().attach(ref, blob);
      change((b) => void (b[kind] = ref));
    } catch (error) {
      fail(error instanceof Error ? error.message : "Couldn't add that file.");
    }
  };

  return (
    <>
      <Label text="Title">
        <input className={fieldClass} value={book.title} maxLength={200} onChange={(e) => change((b) => void (b.title = e.target.value))} />
      </Label>
      <Label text="Author">
        <input className={fieldClass} value={book.author} maxLength={120} onChange={(e) => change((b) => void (b.author = e.target.value))} />
      </Label>
      <div className="flex gap-2">
        <Label text="Shelf">
          <select className={fieldClass} value={book.shelf} onChange={(e) => change((b) => void (b.shelf = e.target.value as Book["shelf"]))}>
            {shelves.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </Label>
        <Label text="My rating">
          <select className={fieldClass} value={book.rating} onChange={(e) => change((b) => void (b.rating = Number(e.target.value)))}>
            <option value={0}>None</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
          </select>
        </Label>
      </div>
      <Label text="About the book">
        <textarea className={`${fieldClass} min-h-20 resize-y leading-snug`} value={book.about} maxLength={3000} placeholder="What it's about, in a few lines." onChange={(e) => change((b) => void (b.about = e.target.value))} />
      </Label>
      <Label text="My take">
        <textarea className={`${fieldClass} min-h-28 resize-y leading-snug`} value={book.review} maxLength={6000} placeholder="What worked, what didn't, who should read it." onChange={(e) => change((b) => void (b.review = e.target.value))} />
      </Label>
      <Label text="Where to find it (link)">
        <input className={fieldClass} value={book.link ?? ""} maxLength={1000} placeholder="https://" onChange={(e) => change((b) => void (b.link = e.target.value))} />
      </Label>
      <div className="flex flex-wrap gap-1.5">
        <button className="btn" onClick={() => void upload("cover")}>{book.cover ? "Replace cover" : "Add cover"}</button>
        {book.cover && <button className="btn" onClick={() => change((b) => void delete b.cover)}>Remove cover</button>}
        <button className="btn" onClick={() => void upload("file")}>{book.file ? "Replace PDF" : "Attach PDF"}</button>
        {book.file && <button className="btn" onClick={() => change((b) => void delete b.file)}>Remove PDF</button>}
        <button
          className="btn"
          onClick={() => {
            if (window.confirm(`Delete "${book.title}"? It's gone for everyone once you save.`)) change((b, c) => void (c.books = c.books.filter((x) => x.id !== b.id)));
          }}
        >
          Delete book
        </button>
      </div>
      <p className="mt-2 leading-snug text-[#6d7f95]">Only attach a PDF you&apos;re allowed to share, such as a public-domain book or your own notes. Up to 4 MB.</p>
    </>
  );
}

function BookShelf({ start }: { start: string }) {
  const books = useContent((s) => (s.draft ?? s.live).books);
  const owner = useContent((s) => !!s.owner);
  const [id, setId] = useState(start);
  const ordered = shelves.flatMap((s) => books.filter((b) => b.shelf === s.id));
  const index = Math.max(0, ordered.findIndex((b) => b.id === id));
  const book = ordered[index];
  const go = (by: number) => setId(ordered[(index + by + ordered.length) % ordered.length].id);
  const change = (fn: (b: Book, c: SiteContent) => void) =>
    useContent.getState().edit((c) => {
      const b = c.books.find((x) => x.id === book?.id);
      if (b) fn(b, c);
    });

  return (
    <Frame
      label="Books"
      count={ordered.length}
      index={index}
      go={go}
      stage={book && <BookCover book={book} size={360} className="max-h-full max-w-full" />}
      panelTitle="About this book"
      panel={book && <BookPanel book={book} owner={owner} change={change} />}
      empty={<p>No books yet.</p>}
    />
  );
}

/**
 * Windows Photo Viewer. Shows a Media folder's photos ("hackathons/gdg#photo-id"), or
 * the books ("book:id"), each with a panel in the corner that tells its story.
 */
export default function PhotoViewer({ param = "" }: AppProps) {
  if (param.startsWith("book:")) return <BookShelf start={param.slice(5)} />;
  const [where, start = ""] = param.split("#");
  return <FolderPhotos where={where ? where.split("/") : []} start={start} />;
}
