"use client";
import { useMemo, useState } from "react";
import { Filter, Images, Search, Upload } from "lucide-react";
import { designsFor } from "@/lib/demos/nerve-dept-branding";
import { useData, useMe } from "../host";
import { UploadDialog } from "./UploadDialog";
import { DesignCard } from "./DesignCard";
import { Lightbox } from "./Lightbox";
import { BlockHeader, Card, cx, DS, EmptyState } from "../parts/admin";

const BLANK = { category: "", uploaderId: "", dateFrom: "", dateTo: "" };
/** Finished work, with votes. Everyone can add to it. */
export default function Gallery() {
  const { me, admin, lead } = useMe();
  const data = useData((d) => d);
  const [search, setSearch] = useState("");
  const [f, setF] = useState(BLANK);
  const [more, setMore] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const categories = useMemo(() => [...new Set(data.designs.map((d) => d.category).filter(Boolean))].sort(), [data.designs]);
  const designs = useMemo(() => designsFor(data, me.id, { search, ...f }), [data, me.id, search, f]);
  const active = Object.values(f).filter(Boolean).length, count = `${designs.length} ${designs.length === 1 ? "design" : "designs"}`;
  const set = (patch: Partial<typeof f>) => setF({ ...f, ...patch });
  const clear = () => { setF(BLANK); setSearch(""); };
  const upload = <button type="button" onClick={() => setUploading(true)} className={cx(DS.btn, DS.btnPrimary)}><Upload className="w-4 h-4" />Upload design</button>;
  return (
    <div className="space-y-4">
      <div className={cx(DS.card, "p-4 flex flex-wrap items-center gap-3")}>
        <div className="relative flex-1 min-w-[200px] @3xl:max-w-xs"><input className={cx(DS.input, "!pr-9")} placeholder="Search designs, tags…" aria-label="Search designs" value={search} onChange={(e) => setSearch(e.target.value)} /><Search className="w-4 h-4 text-(--nv-faint) absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" /></div>
        {(admin || lead) && <select className={cx(DS.select, "!w-auto")} value={f.uploaderId} onChange={(e) => set({ uploaderId: e.target.value })} aria-label="Uploader"><option value="">All members</option>{data.users.map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select>}
        <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className={cx(DS.btn, DS.btnSecondary, (more || active > 0) && "!border-[var(--nerve-primary)]")}><Filter className="w-4 h-4" />Filters{active > 0 && <span className="w-4 h-4 rounded-full bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] text-[10px] grid place-items-center font-semibold">{active}</span>}</button>
        <span className="@3xl:ml-auto">{upload}</span>
      </div>
      <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Category">
        {["", ...categories].map((c) => <button key={c} type="button" aria-pressed={f.category === c} onClick={() => set({ category: c })} className={cx(DS.pill, f.category === c ? DS.pillOn : DS.pillOff)}>{c || "All"}</button>)}
      </div>
      {more && (
        <Card>
          <div className="grid gap-3 grid-cols-1 @2xl:grid-cols-2 max-w-xl">
            <label className="block"><span className={DS.label}>Uploaded from</span><input type="date" className={DS.input} value={f.dateFrom} max={f.dateTo} onChange={(e) => set({ dateFrom: e.target.value })} /></label>
            <label className="block"><span className={DS.label}>Uploaded until</span><input type="date" className={DS.input} value={f.dateTo} min={f.dateFrom} onChange={(e) => set({ dateTo: e.target.value })} /></label>
          </div>
          {active > 0 && <button type="button" onClick={clear} className={cx(DS.btn, DS.btnGhost, DS.btnSm, "mt-3")}>Clear all filters</button>}
        </Card>
      )}
      <BlockHeader title="Designs" subtitle={`${count} from the branding team`} chip={f.category || "All categories"} className="!mb-0" />
      {designs.length ? <div className="grid grid-cols-1 @md:grid-cols-2 @3xl:grid-cols-3 @6xl:grid-cols-4 gap-4">{designs.map((d) => <DesignCard key={d.id} design={d} mine={!admin && d.uploader_id === me.id} onOpen={() => setOpen(d.id)} />)}</div>
        : <div className={DS.card}><EmptyState icon={Images} title={search || active ? "No designs match your filters" : "No designs uploaded yet"} body={search || active ? "Try a different search term or clear the filters." : "Be the first to share a design with the branding team."} action={search || active ? <button type="button" onClick={clear} className={cx(DS.btn, DS.btnSecondary, DS.btnSm)}>Clear search and filters</button> : upload} /></div>}
      {uploading && <UploadDialog categories={categories} onClose={() => setUploading(false)} />}
      {open && <Lightbox designs={designs} index={designs.findIndex((d) => d.id === open)} onMove={(i) => setOpen(designs[i].id)} onClose={() => setOpen(null)} />}
    </div>
  );
}
