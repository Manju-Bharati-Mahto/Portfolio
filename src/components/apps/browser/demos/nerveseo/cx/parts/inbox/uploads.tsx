"use client";

import { FileText, ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Attachment } from "../../model/inbox/store";
import { addFilesAction } from "../../pages/inbox/actions";

/** Files chosen in a reply, note or email. Only their name, type and size are kept, in memory. */
export function useUploads(brand: string) {
  const [files, setFiles] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const upload = async (list: File[] | FileList) => {
    const arr = [...list].slice(0, 10);
    if (!arr.length) return;
    setError(null);
    setBusy((n) => n + arr.length);
    const r = await addFilesAction(brand, arr);
    if (r.ok) setFiles((x) => [...x, ...r.data].slice(0, 20));
    else setError(r.error);
    setBusy((n) => n - arr.length);
  };
  return { files, busy: busy > 0, error, upload, remove: (id?: string) => setFiles((x) => x.filter((f) => f.id !== id)), clear: () => { setFiles([]); setError(null); }, ids: files.map((f) => f.id!).filter(Boolean) };
}
export type Uploads = ReturnType<typeof useUploads>;

export function AttachButton({ uploads, label = "Attach", className }: { uploads: Uploads; label?: string; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.click()} className={cn("inline-flex h-7 items-center gap-1 rounded-md px-2 text-[13.5px] text-text-2 hover:bg-surface-3", className)} title="Attach files (images, video, PDF, Excel…; 25 MB each)">
        {uploads.busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}<span className="hidden csm:inline">{label}</span>
      </button>
      <input ref={ref} type="file" multiple hidden onChange={(e) => { if (e.target.files) uploads.upload(e.target.files); e.target.value = ""; }} />
    </>
  );
}
export function PendingFiles({ uploads }: { uploads: Uploads }) {
  if (!uploads.files.length && !uploads.error) return null;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {uploads.files.map((f) => (
        <span key={f.id} className="inline-flex max-w-[220px] items-center gap-1 rounded border border-border bg-surface-2 py-0.5 pr-0.5 pl-1.5 text-[12.5px] text-text-2">
          {f.type?.startsWith("image/") ? <ImageIcon className="h-3 w-3 shrink-0" /> : <FileText className="h-3 w-3 shrink-0" />}
          <span className="truncate">{f.name}</span>{f.size ? <span className="shrink-0 text-text-3">{fmtSize(f.size)}</span> : null}
          <button type="button" onClick={() => uploads.remove(f.id)} className="rounded p-0.5 hover:bg-surface-3" aria-label={`Remove ${f.name}`}><X className="h-3 w-3" /></button>
        </span>
      ))}
      {uploads.error && <span className="text-[13px] text-critical-ink">{uploads.error}</span>}
    </div>
  );
}
export const fmtSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
