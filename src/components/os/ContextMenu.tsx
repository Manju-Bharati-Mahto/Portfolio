"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { clamp } from "@/lib/geometry";

export interface MenuItem {
  label?: string;
  separator?: boolean;
  onSelect?: () => void;
  /** Round bullet for "one of these" choices */
  chosen?: boolean;
  bold?: boolean;
  disabled?: boolean;
  submenu?: MenuItem[];
}

interface Props {
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
}

function MenuList({ items, onClose, autoFocus, onBack }: { items: MenuItem[]; onClose: () => void; autoFocus?: boolean; onBack?: () => void }) {
  const ref = useRef<HTMLUListElement>(null);
  const [sub, setSub] = useState<{ index: number; keyboard: boolean } | null>(null);

  const buttons = () => [...(ref.current?.querySelectorAll<HTMLButtonElement>(":scope > li > button:not(:disabled)") ?? [])];
  useEffect(() => {
    if (autoFocus) buttons()[0]?.focus();
  }, [autoFocus]);

  const onKeyDown = (e: KeyboardEvent) => {
    const all = buttons();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") all[(at + 1) % all.length]?.focus();
    else if (e.key === "ArrowUp") all[(at - 1 + all.length) % all.length]?.focus();
    else if (e.key === "ArrowLeft" && onBack) onBack();
    else if (e.key === "Escape") onClose();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <ul ref={ref} role="menu" className="menu w-max min-w-[170px] p-[3px] text-black" onKeyDown={onKeyDown}>
      {items.map((item, i) =>
        item.separator ? (
          <li key={i} role="separator" className="my-[3px] ml-7 border-t border-[#e0e0e0]" />
        ) : (
          <li key={i} role="none" className="relative" onPointerEnter={(e) => e.pointerType === "mouse" && setSub(item.submenu ? { index: i, keyboard: false } : null)}>
            <button
              role={item.chosen === undefined ? "menuitem" : "menuitemradio"}
              aria-checked={item.chosen}
              aria-haspopup={item.submenu ? "menu" : undefined}
              aria-expanded={item.submenu ? sub?.index === i : undefined}
              disabled={item.disabled}
              className={`item flex h-[23px] w-full items-center pr-5 text-left outline-none disabled:text-[#8a8a8a] max-md:h-11 [&:focus]:border-[#aecff7] [&:focus]:bg-[#e8f1fc] ${item.bold ? "font-semibold" : ""}`}
              onClick={(e) => {
                if (item.submenu) {
                  // Always opens: hovering has usually opened it already, and a click must not undo that.
                  setSub({ index: i, keyboard: e.detail === 0 });
                  return;
                }
                onClose();
                item.onSelect?.();
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" && item.submenu) {
                  e.preventDefault();
                  setSub({ index: i, keyboard: true });
                }
              }}
            >
              <span className="grid w-[27px] shrink-0 place-items-center" aria-hidden="true">
                {item.chosen && <span className="size-1.5 rounded-full bg-[#0c12a1]" />}
              </span>
              <span className="flex-1 pl-1.5 pr-6">{item.label}</span>
              {item.submenu && <span className="-mr-3 text-[8px]" aria-hidden="true">▶</span>}
            </button>
            {item.submenu && sub?.index === i && (
              <div className="absolute left-[calc(100%-3px)] top-[-3px] z-10">
                <MenuList items={item.submenu} onClose={onClose} autoFocus={sub.keyboard} onBack={() => {
                  setSub(null);
                  ref.current?.querySelectorAll<HTMLButtonElement>(":scope > li > button")[items.slice(0, i).filter((x) => !x.separator).length]?.focus();
                }} />
              </div>
            )}
          </li>
        ),
      )}
    </ul>
  );
}

export function ContextMenu({ x, y, items, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current!;
    const { offsetWidth: w, offsetHeight: h } = el;
    // Leave room on the right for a submenu, so it never opens off screen.
    const room = items.some((i) => i.submenu) ? 180 : 0;
    el.style.left = `${clamp(x, 4, Math.max(4, window.innerWidth - w - room - 4))}px`;
    el.style.top = `${clamp(y, 4, Math.max(4, window.innerHeight - h - 4))}px`;
  }, [x, y, items]);

  useEffect(() => {
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onClose();
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);

  return (
    <div ref={ref} className="fixed z-70" onContextMenu={(e) => e.preventDefault()}>
      <MenuList key={`${x},${y}`} items={items} onClose={onClose} autoFocus />
    </div>
  );
}
