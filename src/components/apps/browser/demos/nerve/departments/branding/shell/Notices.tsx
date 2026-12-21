"use client";
import { useMemo, useState } from "react";
import { AlertCircle, CheckCheck, CheckCircle2, History, Info, X } from "lucide-react";
import { markRead } from "@/lib/demos/nerve-dept-branding";
import { adminNotices, memberNotices, type Notice } from "@/lib/demos/nerve-dept-branding-notices";
import { useNavigate } from "../../../main/host";
import { useData, useMe } from "../host";
import { Badge, cx, IconTile, L } from "../parts/member";
import { act } from "../store";

const NONE: string[] = [];
export function useNotices(office: boolean) {
  const { me } = useMe();
  const data = useData((d) => d);
  const read = data.read[me.id] ?? NONE;
  const list = useMemo(() => (office ? adminNotices : memberNotices)(data, me, new Date()), [data, me, office]);
  const unread = useMemo(() => list.filter((n) => !read.includes(n.id)), [list, read]);
  return { me: me.id, list, unread, read, markAll: () => act((d) => markRead(d, me.id, list.map((n) => n.id)), "All caught up.") };
}
export type Notices = ReturnType<typeof useNotices>;
const LOOK: Record<Notice["type"], [typeof Info, "amber" | "green" | "blue"]> = { warning: [AlertCircle, "amber"], success: [CheckCircle2, "green"], info: [Info, "blue"] };

export function NoticePanel({ state, onClose }: { state: Notices; onClose?: () => void }) {
  const [history, setHistory] = useState(false);
  const navigate = useNavigate();
  const visible = history ? state.list : state.unread;
  const markAll = (
    <button type="button" onClick={state.markAll} disabled={!state.unread.length} className={cx(L.btn, L.btnPrimary, L.btnSm, "disabled:opacity-50 disabled:cursor-default", onClose && "w-full")}>
      <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.75} /> Mark all as read
    </button>
  );
  return (
    <>
      <div className={cx("flex items-center justify-between gap-2 px-4 min-h-12 border-b border-(--nv-border) shrink-0", !onClose && "bg-(--nv-canvas)")}>
        <p className="text-[13px] font-semibold text-(--nv-ink) flex items-center gap-2">
          {history ? "History" : onClose ? "Notifications" : "Unread"}
          {!history && state.unread.length > 0 && <Badge hue="amber">{state.unread.length}</Badge>}
        </p>
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => setHistory((v) => !v)} aria-pressed={history} className={cx(L.iconGhost, history && "bg-(--nv-raised) text-(--nv-ink)")} aria-label={history ? "Back to unread" : "Show history"} title={history ? "Back to unread" : "History: everything, including read items"}>
            <History className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          {onClose ? <button type="button" onClick={onClose} className={L.iconGhost} aria-label="Close notifications"><X className="w-3.5 h-3.5" strokeWidth={1.75} /></button> : markAll}
        </span>
      </div>
      <div className={cx("divide-y divide-(--nv-border)", onClose && "overflow-y-auto flex-1 min-h-0")}>
        {visible.length === 0 && <p className="px-4 py-10 text-center text-[12px] text-(--nv-sub)">{history ? "No notifications yet." : "All caught up. Open history to see earlier items."}</p>}
        {visible.map((n) => (
          <button key={n.id} type="button" onClick={() => { onClose?.(); act((d) => markRead(d, state.me, [n.id])); navigate(n.to); }} className={cx("w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-(--nv-canvas) transition-colors cursor-pointer", state.read.includes(n.id) && "opacity-60")}>
            <IconTile icon={LOOK[n.type][0]} hue={LOOK[n.type][1]} />
            <span className="min-w-0 block">
              <span className="block text-[13px] font-semibold text-(--nv-ink)">{n.title}</span>
              <span className="block text-[12px] text-(--nv-sub) mt-0.5 leading-snug break-words">{n.body}</span>
            </span>
          </button>
        ))}
      </div>
      {onClose && <div className="px-4 py-3 border-t border-(--nv-border) bg-(--nv-canvas) shrink-0">{markAll}</div>}
    </>
  );
}
