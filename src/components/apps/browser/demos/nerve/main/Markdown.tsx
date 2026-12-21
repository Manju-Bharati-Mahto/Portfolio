import type { ReactNode } from "react";

/** **bold**, *italic* and `code` inside a line. */
const inline = (text: string): ReactNode[] =>
  text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/).map((part, i) => {
    if (part.startsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.startsWith("`") && part.length > 2) return <code key={i} className="rounded bg-(--c-muted) px-1 py-0.5">{part.slice(1, -1)}</code>;
    return part;
  });

/** Headings, lists and paragraphs: all the demo's answers and newsletters use. */
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-2">
      {children.split(/\n\s*\n/).map((block, i) => {
        const lines = block.split("\n").filter((l) => l.trim());
        if (!lines.length) return null;
        if (lines.every((l) => l.startsWith("- "))) return <ul key={i} className="list-disc space-y-1 pl-5">{lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>;
        const head = /^(#{1,3}) (.+)$/.exec(block.trim());
        if (head) return head[1].length === 1 ? <h3 key={i} className="text-lg font-semibold">{inline(head[2])}</h3> : <h4 key={i} className="pt-2 text-base font-semibold">{inline(head[2])}</h4>;
        return <p key={i} className="whitespace-pre-line">{inline(block.trim())}</p>;
      })}
    </div>
  );
}
