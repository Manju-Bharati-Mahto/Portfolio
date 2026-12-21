import { ArrowDown, ArrowUp, Eye, EyeOff, Pin, PinOff, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { isNavItemHidden, moveItem, movePinned, orderedItems, scopeNav, setItemHidden, togglePin } from "@/lib/demos/nerveseo-prefs-logic";
import { cn } from "@/lib/cn";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { NAV, navGroupTitle, type NavItem } from "./nav";
import { useUiPrefs } from "./ui-prefs";

const heading = "mb-1 text-[12.5px] font-semibold tracking-[0.08em] text-(--n-text-2) uppercase";

function IconBtn({ label, onClick, disabled, active, children }: { label: string; onClick: () => void; disabled?: boolean; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn("rounded p-2 text-(--n-text-3) hover:bg-(--n-surface-3) @2xl:p-1.5 hover:text-(--n-text) disabled:pointer-events-none disabled:opacity-30", active && "text-(--n-brand-ink)")}
    >
      {children}
    </button>
  );
}

export function CustomizeMenuDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { prefs, update } = useUiPrefs();
  const nav = prefs.nav;
  const all = new Map(NAV.flatMap((g) => g.items.map((i) => [i.href, i] as const)));
  const { own, scoped, pinned, reset } = scopeNav(nav, NAV);
  const save = (next: typeof nav) => update({ nav: next });

  const row = (item: NavItem, controls: ReactNode, muted?: boolean) => {
    const Icon = item.icon;
    return (
      <li key={item.href} className="flex items-center gap-2 py-1">
        <Icon className={cn("h-4 w-4 shrink-0", muted ? "text-(--n-text-3)" : "text-(--n-text-2)")} />
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-[14px]", muted ? "text-(--n-text-3) line-through decoration-(--n-text-3)/50" : "text-(--n-text)")}>{item.label}</span>
          {item.defaultHidden && <span className="block text-[12.5px] text-(--n-text-3)">Hidden by default</span>}
        </span>
        <span className="flex shrink-0 items-center">{controls}</span>
      </li>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Customize menu"
      description="Pin what you use most, hide what you don't. Hidden tools stay available from search and the All tools list on Home."
      initialFocus="none"
      footerStart={
        <Button variant="ghost" disabled={!scoped} onClick={() => save(reset())}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset to default
        </Button>
      }
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      {pinned.length > 0 && (
        <section className="mb-4">
          <h3 className={heading}>Pinned</h3>
          <ul className="divide-y divide-(--n-border)">
            {pinned.map((h, i) => {
              const item = all.get(h);
              if (!item) return null;
              return row(
                item,
                <>
                  <IconBtn label={`Move ${item.label} up`} onClick={() => save(movePinned(nav, h, -1, own))} disabled={i === 0}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                  <IconBtn label={`Move ${item.label} down`} onClick={() => save(movePinned(nav, h, 1, own))} disabled={i === pinned.length - 1}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                  <IconBtn label={`Unpin ${item.label}`} active onClick={() => save(togglePin(nav, h))}><PinOff className="h-3.5 w-3.5" /></IconBtn>
                </>,
              );
            })}
          </ul>
        </section>
      )}
      {NAV.map((g) => {
        const items = orderedItems(g, nav);
        return (
          <section key={g.id} className="mb-4 last:mb-0">
            <h3 className={heading}>{navGroupTitle(g) || "Main"}</h3>
            <ul className="divide-y divide-(--n-border)">
              {items.map((item, i) => {
                const pinned = nav.pinned.includes(item.href);
                const hidden = isNavItemHidden(item, nav);
                return row(
                  item,
                  <>
                    <IconBtn label={`Move ${item.label} up`} onClick={() => save(moveItem(nav, g, item.href, -1))} disabled={i === 0}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                    <IconBtn label={`Move ${item.label} down`} onClick={() => save(moveItem(nav, g, item.href, 1))} disabled={i === items.length - 1}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                    <IconBtn label={pinned ? `Unpin ${item.label}` : `Pin ${item.label}`} active={pinned} onClick={() => save(togglePin(nav, item.href))}>{pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}</IconBtn>
                    <IconBtn label={hidden ? `Show ${item.label}` : `Hide ${item.label}`} onClick={() => save(setItemHidden(nav, item, !hidden))}>{hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</IconBtn>
                  </>,
                  hidden,
                );
              })}
            </ul>
          </section>
        );
      })}
    </Dialog>
  );
}
