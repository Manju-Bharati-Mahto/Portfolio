"use client";
/* eslint-disable @next/next/no-img-element -- pictures drawn in the page or picked by the visitor, held in memory */
import { type FormEvent, useState } from "react";
import { Upload } from "lucide-react";
import { addDesign } from "@/lib/demos/nerve-dept-branding";
import { useMe } from "../host";
import { cx, DS, Modal } from "../parts/admin";
import { act } from "../store";

const OTHER = "__other__";
export function UploadDialog({ categories, onClose }: { categories: string[]; onClose: () => void }) {
  const { me } = useMe();
  const [image, setImage] = useState("");
  const [f, setF] = useState({ title: "", description: "", category: "", other: "", tags: "" });
  const [error, setError] = useState("");
  const set = (patch: Partial<typeof f>) => { setF({ ...f, ...patch }); setError(""); };
  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return setError("Choose a PNG, JPG or WEBP image.");
    if (file.size > 10 * 1024 * 1024) return setError("The image must be under 10 MB.");
    setImage(URL.createObjectURL(file));
    set(f.title ? {} : { title: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ") });
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!image) return setError("Please select an image.");
    if (!f.title.trim()) return setError("Title is required.");
    const ok = act((d, now) => addDesign(d, { title: f.title, description: f.description.trim(), category: (f.category === OTHER ? f.other : f.category).trim(), tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean), image_url: image, uploader_id: me.id }, now), "Design uploaded. The whole team can see it.");
    if (ok) onClose();
  };
  return (
    <Modal title="Upload design" subtitle="Share a finished piece with the branding team." onClose={onClose} size="lg"
      footer={<><button type="button" onClick={onClose} className={cx(DS.btn, DS.btnSecondary)}>Cancel</button><button type="submit" form="branding-upload" className={cx(DS.btn, DS.btnPrimary)}><Upload className="w-4 h-4" />Upload</button></>}>
      <form id="branding-upload" onSubmit={save} className="space-y-4">
        <label className="grid place-items-center min-h-44 border-2 border-dashed border-(--nv-faint) rounded-[6px] overflow-hidden cursor-pointer bg-(--nv-canvas) hover:border-[var(--nerve-primary)] focus-within:border-[var(--nerve-primary)] transition-colors"
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
          {image ? <img src={image} alt="Preview of the chosen file" className="max-w-full object-contain max-h-64" /> : (
            <span className="flex flex-col items-center py-10 px-4 gap-2 text-center">
              <span className="w-11 h-11 rounded-[6px] bg-[var(--nerve-primary-soft)] text-[var(--nerve-primary-text)] grid place-items-center"><Upload className="w-5 h-5" /></span>
              <span className="text-sm font-semibold text-(--nv-ink)">Choose an image or drop one here</span><span className="text-[12px] text-(--nv-sub)">PNG, JPG or WEBP, up to 10 MB. It stays in this browser.</span>
            </span>
          )}
          <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Image" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        <label className="block"><span className={DS.label}>Title *</span><input className={DS.input} value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Social media post for Convocation" /></label>
        <label className="block"><span className={DS.label}>Description</span><textarea className={cx(DS.textarea, "resize-none")} rows={2} value={f.description} onChange={(e) => set({ description: e.target.value })} placeholder="Brief description…" /></label>
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          <label className="block"><span className={DS.label}>Category</span><select className={DS.select} value={f.category} onChange={(e) => set({ category: e.target.value })}><option value="">None</option>{categories.map((c) => <option key={c}>{c}</option>)}<option value={OTHER}>Other (type below)</option></select></label>
          {f.category === OTHER && <label className="block"><span className={DS.label}>Custom category</span><input className={DS.input} value={f.other} onChange={(e) => set({ other: e.target.value })} placeholder="For example, Merchandise" /></label>}
        </div>
        <label className="block"><span className={DS.label}>Tags</span><input className={DS.input} value={f.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="convocation, social-media" /><span className={cx(DS.hint, "block")}>Put a comma between tags. They make designs easier to find.</span></label>
        {error && <p role="alert" className="text-xs font-semibold text-(--nv-dc2626)">{error}</p>}
      </form>
    </Modal>
  );
}
