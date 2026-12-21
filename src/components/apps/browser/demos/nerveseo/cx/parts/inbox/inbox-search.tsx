"use client";

import { useSynced } from "../../shim/synced";
import { Search } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Float } from "../../ui/float";
import { useFloating } from "../../ui/floating";
import { Input } from "../../ui/input";
import type { FieldDef } from "../../model/admin/pure/fields";
import { applySuggestion, searchSuggestions } from "../../model/inbox/model";

export function SearchBox({ queued, initial, fields, onSearch }: { queued: boolean; initial: string; fields: FieldDef[]; onSearch: (q: string) => void }) {
  const [q, setQ] = useSynced(initial);
  const [focus, setFocus] = useState(false);
  const [idx, setIdx] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const suggRef = useRef<HTMLUListElement>(null);
  const extra = useMemo(() => fields.filter((f) => f.scope === "ticket" && !f.hidden && !f.encrypted).map((f) => ({ key: f.key, label: f.label, options: f.options })), [fields]);
  const sugg = focus ? searchSuggestions(q, extra) : [];
  const pick = (insert: string) => { setQ(applySuggestion(q, insert)); setIdx(0); ref.current?.focus(); };
  useFloating(sugg.length > 0, ref, suggRef, { matchWidth: true, maxHeight: 300 });
  return (
    <form className="relative min-w-0 flex-1" onSubmit={(e) => { e.preventDefault(); setFocus(false); onSearch(q.trim()); }}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-text-3" />
      <Input
        ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
        onKeyDown={(e) => {
          if (!sugg.length) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => (i + 1) % sugg.length); }
          if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => (i - 1 + sugg.length) % sugg.length); }
          if (e.key === "Tab") { e.preventDefault(); pick(sugg[idx].insert); }
        }}
        placeholder={queued ? "Search queued tickets" : "Search, or status:wip assignee:me post:<url> #123"} className="h-8 pl-8 text-[14px]" aria-label={queued ? "Search queued tickets" : "Search tickets"} autoComplete="off"
        role="combobox" aria-expanded={sugg.length > 0} aria-controls="cx-search-sugg"
      />
      {sugg.length > 0 && (
        <Float as="ul" ref={suggRef} id="cx-search-sugg" role="listbox" className="scroll-thin overflow-y-auto overscroll-contain rounded-md border border-border bg-surface p-1 text-text shadow-card">
          {sugg.map((s, i) => (
            <li key={s.insert} role="option" aria-selected={i === idx}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); pick(s.insert); }} className={cn("flex w-full items-center justify-between gap-3 rounded px-2 py-1 text-left text-[13.5px]", i === idx ? "bg-surface-3" : "hover:bg-surface-3")}>
                <code className="text-text">{s.label}</code><span className="truncate text-text-3">{s.hint}</span>
              </button>
            </li>
          ))}
          <li className="px-2 pt-1 text-[12px] text-text-3">Tab to complete · Enter to search · prefix “-” to exclude</li>
        </Float>
      )}
    </form>
  );
}
