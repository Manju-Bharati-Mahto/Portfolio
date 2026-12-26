"use client";

import { useRef, useState } from "react";
import { ContextMenu, type MenuItem } from "@/components/os/ContextMenu";
import type { AppProps } from "@/config/apps.registry";
import { folderAt, type SiteContent } from "@/lib/content";
import { selectDirty, useContent } from "@/store/useContent";
import { useWindowStore } from "@/store/useWindowStore";

const MENUS = ["File", "Edit", "Format", "View"] as const;
type MenuName = (typeof MENUS)[number];

type Field = "about" | "whyWindows7";

/** Where a Notepad window's text lives: About_Me.txt, portfolio.txt, or a text file in Media. */
function locate(field: Field, param?: string) {
  if (param?.startsWith("note:")) {
    const [where, id] = param.slice(5).split("#");
    const path = where ? where.split("/") : [];
    const find = (c: SiteContent) => folderAt(c.media, path)?.notes.find((n) => n.id === id);
    return {
      read: (c: SiteContent) => find(c)?.body,
      write: (c: SiteContent, body: string) => {
        const note = find(c);
        if (note) note.body = body;
      },
    };
  }
  return { read: (c: SiteContent) => c[field], write: (c: SiteContent, body: string) => void (c[field] = body) };
}

export default function AboutNotepad({ windowId, param, field = "about", label = "About me" }: AppProps & { field?: Field; label?: string }) {
  const where = locate(field, param);
  const text = useContent((s) => where.read(s.draft ?? s.live));
  const owner = useContent((s) => !!s.owner);
  const dirty = useContent(selectDirty);
  const [original] = useState(text ?? "");
  const area = useRef<HTMLTextAreaElement>(null);
  const [wrap, setWrap] = useState(true);
  const [size, setSize] = useState(14);
  const [menu, setMenu] = useState<{ name: MenuName; x: number; y: number } | null>(null);

  const menus: Record<MenuName, MenuItem[]> = {
    File: [
      ...(owner ? [{ label: "Save for everyone (Ctrl+S)", disabled: !dirty, onSelect: () => void useContent.getState().save() }, { separator: true as const }] : []),
      { label: "Open my projects", onSelect: () => useWindowStore.getState().open("projects") },
      { label: "Open my resume", onSelect: () => useWindowStore.getState().open("resume") },
      { separator: true },
      { label: "Exit", onSelect: () => useWindowStore.getState().close(windowId) },
    ],
    Edit: [
      { label: "Select all", onSelect: () => area.current?.select() },
      { label: "Copy everything", onSelect: () => void navigator.clipboard?.writeText(area.current?.value ?? "") },
      {
        label: "Undo my edits",
        onSelect: () => {
          if (area.current) area.current.value = original;
          if (owner) useContent.getState().edit((c) => where.write(c, original));
        },
      },
    ],
    Format: [{ label: "Word wrap", chosen: wrap, onSelect: () => setWrap(!wrap) }],
    View: [
      { label: "Larger text", disabled: size >= 24, onSelect: () => setSize(size + 2) },
      { label: "Smaller text", disabled: size <= 10, onSelect: () => setSize(size - 2) },
    ],
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 border-b border-[#e4e9f2] bg-[linear-gradient(#fff,#e8edf6)] px-1" role="menubar">
        {MENUS.map((name) => (
          <button
            key={name}
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={menu?.name === name}
            className="item px-2 py-[2px] max-md:py-2"
            onClick={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              setMenu({ name, x: b.left, y: b.bottom });
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {text === undefined && <p className="bg-[#fff8d6] px-2 py-1 text-[#6b5a2a]">This file was deleted.</p>}
      <textarea
        // Visitors' text follows the live copy; the owner's stays put while typing.
        key={owner ? "editing" : text}
        ref={area}
        aria-label={label}
        spellCheck={owner}
        defaultValue={text ?? ""}
        onChange={owner ? (e) => useContent.getState().edit((c) => where.write(c, e.target.value)) : undefined}
        wrap={wrap ? "soft" : "off"}
        style={{ fontSize: size }}
        className="scroll min-h-0 flex-1 resize-none select-text bg-white p-2 font-mono leading-[1.5] outline-none"
      />
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menus[menu.name]} onClose={() => setMenu(null)} />}
    </div>
  );
}
