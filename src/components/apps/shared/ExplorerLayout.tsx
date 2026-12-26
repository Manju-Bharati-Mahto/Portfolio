"use client";

import { useState, type ReactNode } from "react";
import { apps, type AppId } from "@/config/apps.registry";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";
import { Icon } from "@/components/os/Icons";

export interface FileItem {
  id: string;
  name: string;
  type: string;
  line: string;
  meta?: string;
  thumb: (size: number) => ReactNode;
  onOpen: () => void;
  /** Runs when the item is selected, before any open. */
  onPick?: () => void;
  /** Which of the folder's groups it sits in */
  group?: string;
}

interface Props {
  app: AppId;
  crumbs: string[];
  items: FileItem[];
  startView?: "content" | "icons";
  openLabel: string;
  empty: string;
  actions?: { label: string; run: () => void; disabled?: boolean }[];
  /** Shows the items in these groups, in this order, each under its own header */
  groups?: { id: string; label: string; empty: string }[];
  /** Toolbar buttons for the selected item, such as Rename and Delete */
  itemActions?: { label: string; run: (item: FileItem) => void }[];
  /** Goes up one folder; shows a Back button when set */
  onBack?: () => void;
  /** Opens one of the folders in the address bar */
  onCrumb?: (index: number) => void;
  /** Files dropped onto the folder */
  onDropFiles?: (files: File[]) => void;
  /** Shown above the items, e.g. what this folder is about */
  header?: ReactNode;
}

const PLACES: AppId[] = ["projects", "content", "hobbies", "books", "journey", "resume", "games", "recycle"];

/** Windows Explorer: shared by Projects, Hobbies, Games and the Recycle Bin. */
export function ExplorerLayout({ app, crumbs, items, startView = "content", openLabel, empty, actions = [], groups, itemActions = [], onBack, onCrumb, onDropFiles, header }: Props) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState(startView);
  const [picked, setPicked] = useState<string | null>(null);
  // On a phone a tap opens; "Select" makes taps pick items, for Rename and Delete.
  const [choosing, setChoosing] = useState(false);
  const mobile = useSystemStore(selectIsMobile);
  const open = useWindowStore.getState().open;

  const q = query.trim().toLowerCase();
  const shown = q ? items.filter((i) => `${i.name} ${i.line} ${i.meta ?? ""}`.toLowerCase().includes(q)) : items;
  const selected = shown.find((i) => i.id === picked);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-[#b6c6db] bg-[linear-gradient(#f4f8fd,#d9e6f5)] px-1.5 py-1.5">
        {onBack && (
          <button className="btn !size-6 !min-w-0 shrink-0 !rounded-full !p-0 max-md:!size-9" aria-label="Up one level" title="Up one level" onClick={onBack}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2L3.5 6l4 4" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
        )}
        <div className="flex h-6 min-w-0 flex-1 items-center gap-1.5 border border-[#8fa3bb] bg-white px-1.5 max-md:h-9">
          <Icon name={apps[app].icon} size={16} className="shrink-0" />
          <p className="truncate">
            {crumbs.map((c, i) => (
              <span key={i}>
                {i > 0 && <span className="px-1 text-[8px] text-[#555]" aria-hidden="true">▶</span>}
                {onCrumb && i < crumbs.length - 1 ? <button className="hover:underline" onClick={() => onCrumb(i)}>{c}</button> : c}
              </span>
            ))}
          </p>
        </div>
        <input type="search" className="field !h-6 !w-[34%] !max-w-52 max-md:!h-9 max-md:!w-[42%]" placeholder={mobile ? "Search" : `Search ${crumbs[crumbs.length - 1]}`} aria-label={`Search ${crumbs[crumbs.length - 1]}`} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="toolbar flex shrink-0 items-center gap-1 overflow-x-auto whitespace-nowrap px-2 py-[3px] [scrollbar-width:none]">
        <button disabled={!selected} onClick={() => selected?.onOpen()}>{openLabel}</button>
        {actions.map((a) => <button key={a.label} disabled={a.disabled} onClick={a.run}>{a.label}</button>)}
        {selected && itemActions.map((a) => <button key={a.label} onClick={() => a.run(selected)}>{a.label}</button>)}
        {mobile && itemActions.length > 0 && (
          <button aria-pressed={choosing} data-selected={choosing} onClick={() => setChoosing(!choosing)}>{choosing ? "Done" : "Select"}</button>
        )}
        <button className="ml-auto" onClick={() => setView(view === "content" ? "icons" : "content")}>{view === "content" ? "Large icons" : "List view"}</button>
      </div>

      <div className="flex min-h-0 flex-1">
        {!mobile && (
          <div className="scroll w-40 shrink-0 border-r border-[#d9e3ef] bg-[#fcfdfe] p-2">
            <p className="px-1.5 pb-1 text-heading">Favorites</p>
            <ul>
              {PLACES.map((id) => (
                <li key={id}>
                  <button data-selected={id === app} className="item flex w-full items-center gap-1.5 px-1.5 py-[3px] text-left" onClick={() => open(id)}>
                    <Icon name={apps[id].icon} size={16} className="shrink-0" />
                    <span className="truncate">{apps[id].label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div
          className="scroll min-w-0 flex-1 p-2"
          onPointerDown={(e) => e.target === e.currentTarget && setPicked(null)}
          onDragOver={onDropFiles && ((e) => e.dataTransfer.types.includes("Files") && e.preventDefault())}
          onDrop={onDropFiles && ((e) => {
            e.preventDefault();
            onDropFiles([...e.dataTransfer.files]);
          })}
        >
          {header}
          {(groups ?? [{ id: "", label: "", empty: "" }]).map((g) => {
            const list = groups ? shown.filter((i) => i.group === g.id) : shown;
            return (
              <section key={g.id} aria-label={g.label || undefined} className={groups ? "mb-3" : ""}>
                {groups && (
                  <h3 className="mb-1 flex items-center gap-2 px-1 pt-1 text-[13px] text-heading after:h-px after:flex-1 after:bg-[#c9d8ea]">
                    {g.label} <span className="text-[#6d7f95]">({list.length})</span>
                  </h3>
                )}
                {groups && !list.length && !q && <p className="px-2 pb-1 text-[#6d7f95]">{g.empty}</p>}
                <ul className={view === "icons" ? "grid grid-cols-[repeat(auto-fill,minmax(124px,1fr))] gap-2" : "divide-y divide-[#eef1f5]"}>
                  {list.map((item) => (
                    <li key={item.id}>
                      <button
                        data-item={item.id}
                        data-selected={item.id === picked}
                        className={`item w-full ${view === "icons" ? "flex h-full flex-col items-center gap-2 p-2 text-center" : "flex items-center gap-3 p-2 text-left"}`}
                        onClick={(e) => {
                          setPicked(item.id);
                          item.onPick?.();
                          if ((mobile && !choosing) || e.detail === 0) item.onOpen();
                        }}
                        onDoubleClick={() => !mobile && item.onOpen()}
                      >
                        <span className="shrink-0">{item.thumb(view === "icons" ? 96 : 48)}</span>
                        <span className="min-w-0 flex-1">
                          <span className={`block ${view === "icons" ? "break-words" : "truncate text-[13px] max-md:text-[15px]"}`}>{item.name}</span>
                          {view === "content" && (
                            <>
                              <span className="line-clamp-2 block text-[#555]">{item.line}</span>
                              {item.meta && <span className="block truncate text-[#1f6b34]">{item.meta}</span>}
                            </>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {!shown.length && (q || !groups) && <p className="pt-10 text-center text-[#555]">{q ? "No items match your search." : empty}</p>}
        </div>
      </div>

      <div className="details flex h-[58px] shrink-0 items-center gap-3 px-3" aria-live="polite">
        {selected ? selected.thumb(40) : <Icon name={apps[app].icon} size={40} />}
        <div className="min-w-0">
          <p className="truncate text-[13px]">{selected?.name ?? `${shown.length} ${shown.length === 1 ? "item" : "items"}`}</p>
          <p className="truncate text-[#4c607a]">{selected ? selected.type : mobile ? "Tap an item to open it" : "Double-click an item to open it"}</p>
        </div>
      </div>
    </div>
  );
}
