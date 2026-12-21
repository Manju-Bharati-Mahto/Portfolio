"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useData, useMe } from "../host";
import { Avatar, cx, L, Modal } from "../parts/member";

/** Who worked on this too. Opens a short list to tick. */
export function Colleagues({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { me } = useMe();
  const users = useData((d) => d.users);
  const [open, setOpen] = useState(false);
  const names = value.map((id) => users.find((u) => u.id === id)?.full_name ?? "Someone who left").join(", ");
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Collaborators: ${names || "none"}`} title={names || undefined}
        className="w-full h-8 flex items-center justify-between gap-1 text-[13px] px-2 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) hover:border-(--nv-faint) transition-colors text-left cursor-pointer">
        <span className={cx("truncate", names ? "text-(--nv-ink)" : "text-(--nv-faint)")}>{names || "None"}</span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0 text-(--nv-sub)" strokeWidth={1.75} />
      </button>
      {open && (
        <Modal size="sm" title="Who worked on this with you?" onClose={() => setOpen(false)} footer={<button type="button" onClick={() => setOpen(false)} className={cx(L.btn, L.btnPrimary)}>Done</button>}>
          <div className="-mx-2">
            {users.filter((u) => u.id !== me.id).map((u) => (
              <label key={u.id} className="flex items-center gap-3 px-2 h-10 rounded-[6px] hover:bg-(--nv-canvas) cursor-pointer">
                <input type="checkbox" checked={value.includes(u.id)} onChange={() => onChange(value.includes(u.id) ? value.filter((v) => v !== u.id) : [...value, u.id])} className="w-4 h-4 accent-[var(--nerve-primary)]" />
                <Avatar url={u.avatar_url} name={u.full_name} size="sm" /><span className="text-[13px] text-(--nv-ink) truncate">{u.full_name}</span>
              </label>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
