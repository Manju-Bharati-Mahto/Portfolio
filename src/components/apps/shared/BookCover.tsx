import type { Book } from "@/lib/content";
import { mediaUrl } from "@/store/useContent";

/** The book's cover, or a plain one in its own colour when there is none. */
export function BookCover({ book, size, className = "" }: { book: Book; size: number; className?: string }) {
  const w = Math.round(size * 0.68);
  if (book.cover)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={mediaUrl(book.cover)} alt="" loading="lazy" className={`border border-black/25 object-cover shadow-[1px_1px_3px_rgba(0,0,0,0.3)] ${className}`} style={{ width: w, height: size }} />;
  const hue = [...book.title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      aria-hidden="true"
      className={`flex flex-col justify-between rounded-r-[3px] border border-black/30 p-[8%] text-left font-serif leading-tight text-white shadow-[1px_1px_3px_rgba(0,0,0,0.35),inset_3px_0_0_rgba(0,0,0,0.25)] ${className}`}
      style={{ width: w, height: size, background: `linear-gradient(160deg, hsl(${hue} 42% 46%), hsl(${hue} 48% 26%))`, fontSize: Math.max(7, Math.min(size / 9, 28)) }}
    >
      <span className={`line-clamp-5 ${size < 160 ? "break-words" : "text-balance"}`}>{size >= 64 ? book.title : book.title[0]}</span>
      {size >= 64 && <span className="truncate opacity-80" style={{ fontSize: Math.max(6, Math.min(size / 12, 18)) }}>{book.author}</span>}
    </span>
  );
}
