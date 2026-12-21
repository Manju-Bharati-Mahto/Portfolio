"use client";

import { useRef, useState } from "react";
import { portfolio } from "@/config/portfolio.data";
import { ContextMenu, type MenuItem } from "@/components/os/ContextMenu";
import type { AppProps } from "@/config/apps.registry";
import { useWindowStore } from "@/store/useWindowStore";

const MENUS = ["File", "Edit", "Format", "View"] as const;
type MenuName = (typeof MENUS)[number];

export default function AboutNotepad({ windowId, text = portfolio.about, label = "About me" }: AppProps & { text?: string; label?: string }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [wrap, setWrap] = useState(true);
  const [size, setSize] = useState(14);
  const [menu, setMenu] = useState<{ name: MenuName; x: number; y: number } | null>(null);

  const menus: Record<MenuName, MenuItem[]> = {
    File: [
      { label: "Open my projects", onSelect: () => useWindowStore.getState().open("projects") },
      { label: "Open my resume", onSelect: () => useWindowStore.getState().open("resume") },
      { separator: true },
      { label: "Exit", onSelect: () => useWindowStore.getState().close(windowId) },
    ],
    Edit: [
      { label: "Select all", onSelect: () => area.current?.select() },
      { label: "Copy everything", onSelect: () => void navigator.clipboard?.writeText(area.current?.value ?? "") },
      { label: "Undo my edits", onSelect: () => area.current && (area.current.value = text) },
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
      <textarea
        ref={area}
        aria-label={label}
        spellCheck={false}
        defaultValue={text}
        wrap={wrap ? "soft" : "off"}
        style={{ fontSize: size }}
        className="scroll min-h-0 flex-1 resize-none select-text bg-white p-2 font-mono leading-[1.5] outline-none"
      />
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menus[menu.name]} onClose={() => setMenu(null)} />}
    </div>
  );
}
