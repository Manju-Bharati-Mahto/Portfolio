"use client";

import { useState } from "react";
import type { AppProps } from "@/config/apps.registry";
import { folderAt, newId, type MediaFolder, type SiteContent } from "@/lib/content";
import { baseName, mediaPathFor, pickFiles, preparePhoto } from "@/lib/upload";
import { mediaUrl, useContent } from "@/store/useContent";
import { useWindowStore } from "@/store/useWindowStore";
import { Icon } from "@/components/os/Icons";
import { ExplorerLayout, type FileItem } from "./shared/ExplorerLayout";
import { Picture } from "./shared/Picture";

/** The photo a folder shows on its icon: its cover, else its first photo, else one from inside it. */
function coverOf(folder: MediaFolder): string | undefined {
  if (folder.cover) return folder.cover;
  const first = folder.photos.find((p) => p.src)?.src;
  return first ?? folder.folders.map(coverOf).find(Boolean);
}

const countOf = (folder: MediaFolder) => {
  const parts = [
    folder.folders.length && `${folder.folders.length} ${folder.folders.length === 1 ? "folder" : "folders"}`,
    folder.photos.length && `${folder.photos.length} ${folder.photos.length === 1 ? "photo" : "photos"}`,
    folder.notes.length && `${folder.notes.length} ${folder.notes.length === 1 ? "file" : "files"}`,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "Empty";
};

function FolderThumb({ folder, size }: { folder: MediaFolder; size: number }) {
  const cover = coverOf(folder);
  if (!cover) return <Icon name="folder" size={size} />;
  return (
    <span className="relative inline-block" style={{ width: size, height: size }}>
      <Icon name="folder" size={size} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mediaUrl(cover)} alt="" loading="lazy" className="absolute border border-white object-cover shadow-[0_1px_2px_rgba(0,0,0,0.4)]" style={{ left: "22%", top: "24%", width: "56%", height: "44%" }} />
    </span>
  );
}

/** A card for a photo that has no picture yet, such as a certificate. */
function CardThumb({ title, size }: { title: string; size: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex flex-col items-center justify-center gap-1 border border-[#c8b98a] bg-[linear-gradient(#fffdf4,#f3ead0)] p-1 text-center font-serif leading-tight text-[#6b5a2a] shadow-[1px_1px_3px_rgba(0,0,0,0.3)]"
      style={{ width: size, height: size * 0.78, fontSize: Math.max(7, size / 11) }}
    >
      <span className="text-[1.6em]">✦</span>
      {size >= 64 && <span className="line-clamp-3 break-words">{title}</span>}
    </span>
  );
}

const ask = (question: string, value = "") => {
  const answer = window.prompt(question, value);
  return answer === null ? null : answer.trim();
};

/** Windows Explorer on the Media library: folders of photos, each with its story. */
export default function HobbiesPictures({ param }: AppProps) {
  const [path, setPath] = useState<string[]>(() => (param ? param.split("/").filter(Boolean) : []));
  const content = useContent((s) => s.draft ?? s.live);
  const owner = useContent((s) => !!s.owner);
  const { edit, attach } = useContent.getState();
  const { open, openDialog } = useWindowStore.getState();
  const [busy, setBusy] = useState("");

  // A folder deleted or renamed elsewhere: fall back to the nearest one that's left.
  let at = path;
  while (at.length && !folderAt(content.media, at)) at = at.slice(0, -1);
  const folder = folderAt(content.media, at)!;
  const trail = at.map((_, i) => folderAt(content.media, at.slice(0, i + 1))!.name);
  const here = at.join("/");

  const change = (fn: (f: MediaFolder, c: SiteContent) => void) =>
    edit((c) => {
      const f = folderAt(c.media, at);
      if (f) fn(f, c);
    });

  const addPhotos = async (files: File[]) => {
    const pictures = files.filter((f) => f.type.startsWith("image/"));
    if (!pictures.length) return;
    const failed: string[] = [];
    for (const [i, file] of pictures.entries()) {
      setBusy(`Adding ${i + 1} of ${pictures.length}…`);
      try {
        const { blob, ext } = await preparePhoto(file);
        const src = mediaPathFor(at, file.name, ext);
        attach(src, blob);
        change((f) => f.photos.push({ id: newId(baseName(file.name)), src, title: "", story: "" }));
      } catch (error) {
        failed.push(error instanceof Error ? error.message : file.name);
      }
    }
    setBusy("");
    if (failed.length) openDialog("Add photos", { kind: "error", heading: "Some photos couldn't be added.", message: failed.join("\n"), buttons: [{ label: "OK" }] });
  };

  const items: FileItem[] = [
    ...folder.folders.map((f) => ({
      id: `folder:${f.id}`,
      name: f.name,
      type: `File folder · ${countOf(f)}`,
      line: f.blurb || countOf(f),
      meta: f.blurb ? countOf(f) : undefined,
      thumb: (size: number) => <FolderThumb folder={f} size={size} />,
      onOpen: () => setPath([...at, f.id]),
    })),
    ...(at.length === 0
      ? [{
          id: "books",
          name: "Books",
          type: "File folder",
          line: "What I've read, what I'm reading and what's next.",
          meta: `${content.books.length} ${content.books.length === 1 ? "book" : "books"}`,
          thumb: (size: number) => <Icon name="folder" size={size} />,
          onOpen: () => open("books"),
        }]
      : []),
    ...folder.photos.map((p, i) => ({
      id: `photo:${p.id}`,
      name: p.title || `Photo ${i + 1}`,
      type: p.src ? "Picture" : "Card",
      line: p.story || (owner ? "Open it to write what this photo is about." : ""),
      thumb: (size: number) => (p.src ? <Picture src={mediaUrl(p.src)} size={size} fallback="pictures" /> : <CardThumb title={p.title} size={size} />),
      onOpen: () => open("photos", { param: `${here}#${p.id}`, title: `${p.title || folder.name} - Windows Photo Viewer` }),
    })),
    ...folder.notes.map((n) => ({
      id: `note:${n.id}`,
      name: `${n.name}.txt`,
      type: "Text Document",
      line: n.body.split("\n").find((l) => l.trim()) ?? "",
      thumb: (size: number) => <Icon name="notepad" size={size} />,
      onOpen: () => open("about", { param: `note:${here}#${n.id}`, title: `${n.name}.txt - Notepad` }),
    })),
  ];

  const itemActions = owner
    ? [
        {
          label: "Rename",
          run: (item: FileItem) => {
            const [kind, id] = item.id.split(":");
            if (kind === "folder") {
              const name = ask("Folder name", folder.folders.find((f) => f.id === id)?.name);
              if (name) change((f) => void (f.folders.find((x) => x.id === id)!.name = name.slice(0, 80)));
            } else if (kind === "photo") {
              const name = ask("Photo title", folder.photos.find((p) => p.id === id)?.title);
              if (name !== null) change((f) => void (f.photos.find((x) => x.id === id)!.title = name.slice(0, 160)));
            } else if (kind === "note") {
              const name = ask("File name", folder.notes.find((n) => n.id === id)?.name);
              if (name) change((f) => void (f.notes.find((x) => x.id === id)!.name = name.replace(/\.txt$/i, "").slice(0, 80)));
            }
          },
        },
        {
          label: "Use as cover",
          run: (item: FileItem) => {
            const photo = folder.photos.find((p) => `photo:${p.id}` === item.id);
            if (photo?.src) change((f) => void (f.cover = photo.src));
          },
        },
        {
          label: "Delete",
          run: (item: FileItem) => {
            if (item.id === "books") return;
            const [kind, id] = item.id.split(":");
            const what = kind === "folder" ? `the folder "${item.name}" and everything in it` : `"${item.name}"`;
            if (!window.confirm(`Delete ${what}? It's gone for everyone once you save.`)) return;
            change((f) => {
              if (kind === "folder") f.folders = f.folders.filter((x) => x.id !== id);
              if (kind === "photo") {
                const gone = f.photos.find((x) => x.id === id);
                f.photos = f.photos.filter((x) => x.id !== id);
                if (gone && f.cover === gone.src) delete f.cover;
              }
              if (kind === "note") f.notes = f.notes.filter((x) => x.id !== id);
            });
          },
        },
      ]
    : [];

  const actions = owner
    ? [
        {
          label: "New folder",
          run: () => {
            const name = ask("Name the new folder");
            if (name) change((f) => f.folders.push({ id: newId(name), name: name.slice(0, 80), blurb: "", folders: [], photos: [], notes: [] }));
          },
        },
        { label: busy || "Add photos", disabled: !!busy, run: () => void pickFiles("image/*", true).then(addPhotos) },
        {
          label: "New text document",
          run: () => {
            const name = ask("Name the new text document", "New Text Document");
            if (!name) return;
            const id = newId(name);
            change((f) => f.notes.push({ id, name: name.replace(/\.txt$/i, "").slice(0, 80), body: "" }));
            open("about", { param: `note:${here}#${id}`, title: `${name}.txt - Notepad` });
          },
        },
      ]
    : [];

  const header =
    at.length > 0 && (owner || folder.blurb) ? (
      <div className="mb-2 border-b border-[#e4eaf2] px-1 pb-2">
        {owner ? (
          <label className="block">
            <span className="text-[#4c607a]">About this folder (shown to everyone)</span>
            <textarea
              className="field mt-1 block min-h-14 w-full resize-y !py-1 leading-snug"
              placeholder="e.g. what we built at this hackathon, who was on the team, and what we learned."
              value={folder.blurb}
              maxLength={600}
              onChange={(e) => change((f) => void (f.blurb = e.target.value))}
            />
          </label>
        ) : (
          <p className="whitespace-pre-line leading-snug text-[#333]">{folder.blurb}</p>
        )}
      </div>
    ) : undefined;

  return (
    <ExplorerLayout
      key={here}
      app="hobbies"
      crumbs={["Libraries", "Pictures", "Media", ...trail]}
      startView="icons"
      openLabel="Open"
      empty={owner ? "This folder is empty. Add photos, or drop them here." : "Photos are on their way."}
      items={items}
      actions={actions}
      itemActions={itemActions}
      header={header}
      onBack={at.length ? () => setPath(at.slice(0, -1)) : undefined}
      onCrumb={(i) => i >= 2 && setPath(at.slice(0, i - 2))}
      onDropFiles={owner ? (files) => void addPhotos(files) : undefined}
    />
  );
}
