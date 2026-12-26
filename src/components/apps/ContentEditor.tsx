"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/os/Icons";
import { blank, newId, schema, type Field, type SiteContent } from "@/lib/content";
import { mediaPathFor, pickFiles, preparePdf, preparePhoto } from "@/lib/upload";
import { mediaUrl, selectDirty, useContent } from "@/store/useContent";
import { useWindowStore } from "@/store/useWindowStore";

/**
 * Site Content: a Control Panel for every part of the site that isn't a photo or a
 * book. Its forms are drawn from the content schema, so a new field there shows up
 * here by itself.
 */
type Key = keyof SiteContent;
type Path = (string | number)[];

const sections: { id: string; label: string; hint: string; keys: Key[] }[] = [
  { id: "profile", label: "Profile", hint: "Your name, role, links and how search engines describe you.", keys: ["name", "role", "location", "avatar", "email", "siteUrl", "seoDescription", "socials"] },
  { id: "about", label: "About me", hint: "About_Me.txt on the desktop.", keys: ["about"] },
  { id: "why", label: "Why Windows 7", hint: "portfolio.txt on the desktop.", keys: ["whyWindows7"] },
  { id: "projects", label: "Projects", hint: "My Projects, the project briefs and Internet Explorer's home page.", keys: ["projects"] },
  { id: "skills", label: "Skills and certifications", hint: "The System window, the résumé and search.", keys: ["skills", "certifications"] },
  { id: "personality", label: "Personality", hint: "The Experience Index window.", keys: ["traits"] },
  { id: "journey", label: "Journey", hint: "My Journey (Windows Update). Add your latest career news here.", keys: ["journey"] },
  { id: "next", label: "What's next", hint: "The sticky notes in What's Next, and the one on the desktop.", keys: ["goals", "desktopNote"] },
  { id: "media-player", label: "Videos and music", hint: "Windows Media Player.", keys: ["contentIntro", "channels", "content", "playlistUrl"] },
  { id: "resume", label: "Résumé", hint: "Resume.pdf: experience (with the projects done there), other projects and education. Skills and certifications come from their own section.", keys: ["resume"] },
  { id: "recycle", label: "Recycle Bin", hint: "Just for fun.", keys: ["recycleBin"] },
];

const names: Record<string, string> = {
  siteUrl: "Site address",
  seoDescription: "Search description",
  avatar: "Photo",
  socials: "Social links",
  about: "About_Me.txt",
  whyWindows7: "portfolio.txt",
  liveUrl: "Live site",
  codeUrl: "Code",
  did: "What I did",
  tech: "Tech tags",
  youtubeId: "YouTube video id",
  pdfUrl: "PDF file",
  traits: "Traits",
  goals: "Sticky notes",
  desktopNote: "Desktop sticky note",
  contentIntro: "Introduction",
  content: "Videos and posts",
  playlistUrl: "Playlist link",
  recycleBin: "Items",
  demo: "Demo",
  points: "Bullet points",
  org: "Organisation",
  context: "What it was",
};

const human = (key: string) => names[key] ?? key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

const fieldsOf = (f: Field): Field => (f.t === "lazy" ? f.get() : f);
const top = (schema as Extract<Field, { t: "obj" }>).fields;

function getIn(value: unknown, path: Path): unknown {
  return path.reduce<unknown>((v, k) => (v as Record<string | number, unknown> | undefined)?.[k], value);
}

function setIn(root: SiteContent, path: Path, value: unknown) {
  const parent = getIn(root, path.slice(0, -1)) as Record<string | number, unknown> | undefined;
  if (parent) parent[path[path.length - 1]] = value;
}

/** A short name for a list item, from its first text field. */
function titleOf(item: unknown, index: number): string {
  if (typeof item === "string") return item || `Item ${index + 1}`;
  const record = (item ?? {}) as Record<string, unknown>;
  for (const key of ["name", "title", "role", "degree", "label", "heading", "platform", "date"]) if (typeof record[key] === "string" && record[key]) return record[key] as string;
  return `Item ${index + 1}`;
}

const small = "grid size-6 place-items-center rounded-[2px] border border-transparent text-[#4c607a] hover:border-[#9fb6cf] hover:bg-[#eaf2fb] disabled:opacity-30 max-md:size-8";

function MoveButtons({ index, count, onMove, onRemove, what }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void; what: string }) {
  return (
    <span className="flex shrink-0 gap-0.5">
      <button type="button" className={small} aria-label={`Move ${what} up`} title="Move up" disabled={index === 0} onClick={() => onMove(index - 1)}>▲</button>
      <button type="button" className={small} aria-label={`Move ${what} down`} title="Move down" disabled={index === count - 1} onClick={() => onMove(index + 1)}>▼</button>
      <button type="button" className={small} aria-label={`Remove ${what}`} title="Remove" onClick={onRemove}>✕</button>
    </span>
  );
}

function Editor({ field, path, label, content, set }: { field: Field; path: Path; label: string; content: SiteContent; set: (path: Path, value: unknown) => void }) {
  const f = fieldsOf(field);
  const value = getIn(content, path);
  const id = `field-${path.join("-")}`;
  const caption = (extra?: ReactNode) => (
    <label htmlFor={id} className="mb-0.5 flex items-baseline gap-2 text-[#1e395b]">
      {label}
      {"hint" in f && f.hint && <span className="text-[#6d7f95]">{f.hint}</span>}
      {extra}
    </label>
  );

  switch (f.t) {
    case "str":
      if (f.fixed) return <p className="mb-2 text-[#4c607a]">{label}: {String(value ?? "") || "none"}</p>;
      return (
        <div className="mb-2.5">
          {caption()}
          {f.long ? (
            <textarea id={id} className="field block w-full resize-y !py-1 leading-snug" rows={f.max > 2000 ? 14 : f.max > 500 ? 5 : 3} maxLength={f.max} value={String(value ?? "")} onChange={(e) => set(path, e.target.value)} />
          ) : (
            <input id={id} className="field block w-full" maxLength={f.max} value={String(value ?? "")} onChange={(e) => set(path, e.target.value)} />
          )}
        </div>
      );
    case "id":
      return null;
    case "url":
      return (
        <div className="mb-2.5">
          {caption()}
          <input id={id} type="url" className="field block w-full" placeholder="https://" maxLength={1000} value={String(value ?? "")} onChange={(e) => set(path, e.target.value)} />
        </div>
      );
    case "media": {
      const ref = String(value ?? "");
      const upload = async () => {
        const [file] = await pickFiles(f.accept === "pdf" ? "application/pdf" : "image/*", false);
        if (!file) return;
        try {
          const { blob, ext } = f.accept === "pdf" ? preparePdf(file) : await preparePhoto(file);
          const where = mediaPathFor(["site"], file.name, ext);
          useContent.getState().attach(where, blob);
          set(path, where);
        } catch (error) {
          useWindowStore.getState().openDialog("Site Content", { kind: "error", heading: "That file couldn't be added.", message: error instanceof Error ? error.message : "", buttons: [{ label: "OK" }] });
        }
      };
      return (
        <div className="mb-2.5">
          {caption()}
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {ref && f.accept === "image" && <img src={mediaUrl(ref)} alt="" className="size-10 shrink-0 border border-[#a9b4c0] object-cover" />}
            <input id={id} className="field min-w-0 flex-1" placeholder={f.accept === "pdf" ? "Upload a PDF, or /file.pdf" : "Upload a picture"} value={ref} onChange={(e) => set(path, e.target.value)} />
            <button type="button" className="btn shrink-0" onClick={() => void upload()}>Upload…</button>
          </div>
        </div>
      );
    }
    case "num":
      return (
        <div className="mb-2.5">
          {caption()}
          <input id={id} type="number" className="field w-28" min={f.min} max={f.max} step={f.step} value={Number(value ?? f.min)} onChange={(e) => set(path, e.target.value === "" ? f.min : Number(e.target.value))} />
        </div>
      );
    case "enum":
      return (
        <div className="mb-2.5">
          {caption()}
          <select id={id} className="field" value={String(value ?? f.of[0])} onChange={(e) => set(path, e.target.value)}>
            {f.of.map((o) => <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>)}
          </select>
        </div>
      );
    case "obj":
      return (
        <fieldset className="mb-3 rounded-[3px] border border-[#d5dfeb] px-3 pb-1 pt-1.5">
          <legend className="px-1 text-[#1e395b]">{label}</legend>
          {Object.entries(f.fields).map(([key, child]) => (
            <Editor key={key} field={child} path={[...path, key]} label={human(key)} content={content} set={set} />
          ))}
        </fieldset>
      );
    case "list": {
      const items = Array.isArray(value) ? value : [];
      const of = fieldsOf(f.of);
      const move = (from: number, to: number) => {
        const next = [...items];
        next.splice(to, 0, next.splice(from, 1)[0]);
        set(path, next);
      };
      const remove = (at: number) => {
        if (of.t === "obj" && !window.confirm(`Remove "${titleOf(items[at], at)}"?`)) return;
        set(path, items.filter((_, i) => i !== at));
      };
      const add = () => {
        const item = blank(of) as Record<string, unknown> | string;
        if (typeof item === "object" && "id" in item) item.id = newId(label);
        set(path, [...items, item]);
      };
      const single = label.replace(/s$/, "").toLowerCase();
      return (
        <div className="mb-3">
          <p className="mb-1 flex items-baseline gap-2 text-[#1e395b]">
            {label} <span className="text-[#6d7f95]">({items.length})</span>
            {f.hint && <span className="text-[#6d7f95]">{f.hint}</span>}
          </p>
          {of.t === "obj" ? (
            <ul className="space-y-1.5">
              {items.map((item, i) => (
                <li key={(item as { id?: string }).id ?? i}>
                  <details className="rounded-[3px] border border-[#d5dfeb] bg-white">
                    <summary className="flex cursor-pointer items-center gap-2 bg-[linear-gradient(#fdfeff,#eef3f9)] px-2 py-1">
                      <span className="min-w-0 flex-1 truncate">{titleOf(item, i)}</span>
                      <MoveButtons index={i} count={items.length} onMove={(to) => move(i, to)} onRemove={() => remove(i)} what={titleOf(item, i)} />
                    </summary>
                    <div className="px-3 pb-1 pt-2">
                      {Object.entries(of.fields).map(([key, child]) => (
                        <Editor key={key} field={child} path={[...path, i, key]} label={human(key)} content={content} set={set} />
                      ))}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="space-y-1">
              {items.map((item, i) => (
                <li key={i} className="flex items-center gap-1">
                  <input className="field min-w-0 flex-1" aria-label={`${label} ${i + 1}`} value={String(item ?? "")} maxLength={of.t === "str" ? of.max : 300} onChange={(e) => set([...path, i], e.target.value)} />
                  <MoveButtons index={i} count={items.length} onMove={(to) => move(i, to)} onRemove={() => remove(i)} what={String(item) || `${single} ${i + 1}`} />
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn mt-1.5" disabled={items.length >= f.max} onClick={add}>Add {single}</button>
        </div>
      );
    }
    case "lazy":
      return null;
  }
}

export default function ContentEditor() {
  const content = useContent((s) => s.draft ?? s.live);
  const owner = useContent((s) => !!s.owner);
  const dirty = useContent(selectDirty);
  const status = useContent((s) => s.status);
  const message = useContent((s) => s.message);
  const [at, setAt] = useState(sections[0].id);
  const section = sections.find((s) => s.id === at)!;
  const { open } = useWindowStore.getState();
  const set = (path: Path, value: unknown) => useContent.getState().edit((c) => setIn(c, path, value));

  if (!owner)
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <Icon name="personalize" size={48} className="mx-auto mb-3" />
          <p className="text-[14px] text-heading">Only the site&apos;s owner can change its content.</p>
        </div>
      </div>
    );

  return (
    <div className="flex h-full max-md:flex-col">
      <nav aria-label="Sections" className="scroll w-52 shrink-0 bg-[linear-gradient(#e9f1fa,#d7e5f4)] p-2 max-md:flex max-md:w-full max-md:gap-1 max-md:overflow-x-auto max-md:p-1.5">
        <p className="px-2 pb-1 text-heading max-md:hidden">Site Content</p>
        {sections.map((s) => (
          <button key={s.id} data-selected={s.id === at} className="item block w-full px-2 py-1 text-left max-md:w-auto max-md:shrink-0 max-md:whitespace-nowrap max-md:py-2" onClick={() => setAt(s.id)}>
            {s.label}
          </button>
        ))}
        <p className="mt-3 px-2 pb-1 text-heading max-md:hidden">See also</p>
        <button className="item block w-full px-2 py-1 text-left text-[#1e5fa0] max-md:hidden" onClick={() => open("hobbies")}>Media and photos</button>
        <button className="item block w-full px-2 py-1 text-left text-[#1e5fa0] max-md:hidden" onClick={() => open("books")}>Books</button>
      </nav>
      <main className="flex min-w-0 flex-1 flex-col bg-white">
        <div className="scroll min-h-0 flex-1 p-4 max-md:p-3">
          <h2 className="text-[17px] font-normal text-[#1e395b]">{section.label}</h2>
          <p className="mb-3 text-[#4c607a]">{section.hint}</p>
          {section.keys.map((key) => (
            <Editor key={key} field={top[key]} path={[key]} label={human(key)} content={content} set={set} />
          ))}
        </div>
        <footer className="flex shrink-0 items-center gap-2 border-t border-[#d5dfeb] bg-[#f0f4f9] px-3 py-2">
          <p className={`min-w-0 flex-1 truncate ${status === "error" ? "text-[#b3261e]" : "text-[#4c607a]"}`} role="status">
            {message || (dirty ? "Unsaved changes. Nobody sees them until you save." : "Everything is saved.")}
          </p>
          <button className="btn" disabled={!dirty || status === "saving"} onClick={() => useContent.getState().discard()}>Discard</button>
          <button className="btn btn-default" disabled={!dirty || status === "saving"} onClick={() => void useContent.getState().save()}>Save</button>
        </footer>
      </main>
    </div>
  );
}
