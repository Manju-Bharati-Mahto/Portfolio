"use client";
import { useState } from "react";
import { AlignLeft, Calendar, ChartPie, Check, Diamond, type LucideIcon, Plus, Shapes, Sparkles, Zap } from "lucide-react";
import { daysBetween } from "@/lib/demos/dates";
import { addProject, completeMine, myStatus, nameOf } from "@/lib/demos/nerve-dept-branding";
import { today } from "../../../../session";
import { dayMonth, useData, useMe } from "../host";
import { Badge, Card, cx, type Hue, IconTile, L, Modal, Segmented } from "../parts/member";
import { act } from "../store";

const TILES: [icon: LucideIcon, hue: Hue][] = [[AlignLeft, "blue"], [ChartPie, "green"], [Sparkles, "violet"], [Diamond, "amber"], [Shapes, "grey"], [Zap, "blue"]];
function due(deadline: string | null, day: string): [text: string, tone: string] {
  if (!deadline) return ["No deadline", "text-(--nv-sub)"];
  const left = daysBetween(day, deadline);
  const tone = left < 0 ? "text-(--nv-dc2626) font-medium" : left <= 7 ? "text-(--nv-b45309) font-medium" : "text-(--nv-sub)";
  return [left < 0 ? `Overdue · ${dayMonth(deadline)}` : left === 0 ? "Due today" : left === 1 ? "Due tomorrow" : `Due ${dayMonth(deadline)}`, tone];
}
/** The person's projects, and how far along they are together. */
export function ProjectCards() {
  const { me } = useMe();
  const data = useData((d) => d);
  const day = today();
  const [tab, setTab] = useState<"pending" | "completed">("pending");
  const [adding, setAdding] = useState(false);
  const projects = data.projects.filter((p) => p.assigned_user_ids.includes(me.id) || p.created_by === me.id);
  const group = { pending: projects.filter((p) => myStatus(p, me.id) === "pending").sort((a, b) => (a.deadline ?? "9").localeCompare(b.deadline ?? "9")), completed: projects.filter((p) => myStatus(p, me.id) === "completed") };
  const total = projects.length, done = group.completed.length, hold = group.pending.filter((p) => p.status === "on_hold").length;
  const share = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const bands = [["Completed", done, "bg-[var(--nerve-primary)]"], ["In progress", total - done - hold, "bg-[var(--nerve-primary-soft-border)]"], ["On hold", hold, "bg-(--nv-d9dde3)"]] as const;
  const next = group.pending.find((p) => p.deadline);
  return (
    <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-4">
      <Card title="Projects" bodyClassName="flex-1 flex flex-col" action={<button type="button" onClick={() => setAdding(true)} className={cx(L.btn, L.btnPrimary, L.btnSm)}><Plus className="w-3.5 h-3.5" strokeWidth={2} /> New</button>}>
        <Segmented<typeof tab> className="mb-3" value={tab} onChange={setTab} options={[{ id: "pending", label: `Pending ${group.pending.length}` }, { id: "completed", label: `Completed ${done}` }]} />
        {!group[tab].length ? <p className="text-[13px] text-(--nv-sub) py-8 text-center">{!total ? "No projects yet. Choose New to create one." : tab === "pending" ? "Nothing pending." : "Nothing completed yet."}</p> : (
          <ul className="divide-y divide-(--nv-border) overflow-y-auto max-h-[26rem] pr-1 -mr-1">
            {group[tab].map((p, i) => {
              const [icon, hue] = TILES[i % TILES.length], others = p.assigned_user_ids.filter((id) => id !== me.id).map((id) => nameOf(data, id)), [text, tone] = due(p.deadline, day);
              return (
                <li key={p.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <IconTile icon={icon} hue={hue} className="!w-9 !h-9" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-(--nv-ink) truncate" title={p.name}>{p.name}</p>
                    <p className="mt-0.5 text-[12px] text-(--nv-sub) truncate"><span className={tab === "pending" ? tone : ""}>{tab === "pending" || !p.deadline ? text : dayMonth(p.deadline)}</span>{others.length > 0 && <> · {others[0]}{others.length > 1 && ` +${others.length - 1}`}</>}</p>
                  </div>
                  {tab === "pending" && p.status === "on_hold" && <Badge hue="amber">On hold</Badge>}
                  {tab === "completed" ? <Badge hue="green"><Check className="w-3 h-3" strokeWidth={2} /> Completed</Badge> : (
                    <button type="button" onClick={() => act((d, now) => completeMine(d, p.id, me.id, now), `${p.name} marked as completed.`)} aria-label={`Mark ${p.name} as completed`} className={cx(L.btn, L.btnSecondary, L.btnSm, "shrink-0")}><Check className="w-3.5 h-3.5" strokeWidth={1.75} /> Complete</button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Card title="Project Progress" bodyClassName="flex-1 flex flex-col" action={<Badge hue={total > 0 && done === total ? "green" : "grey"}>{done} of {total} delivered</Badge>}>
        <p className={L.figure}>{share(done)}<span className="text-[16px] text-(--nv-sub) font-medium ml-0.5 tracking-normal">%</span></p>
        <p className={cx(L.meta, "mt-1.5")}>{!total ? "No projects assigned yet" : done === total ? "Everything assigned to you is delivered" : `${total - done} of ${total} still open`}</p>
        <div className="mt-4 flex h-2 rounded-[3px] overflow-hidden bg-(--nv-raised) gap-px" aria-hidden="true">{bands.map(([label, n, fill]) => n > 0 && <span key={label} className={cx("h-full", fill)} style={{ width: `${(n / total) * 100}%` }} />)}</div>
        <ul className="mt-3 divide-y divide-(--nv-border) border-y border-(--nv-border)">
          {bands.map(([label, n, fill]) => (
            <li key={label} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex items-center gap-2 text-[13px] text-(--nv-ink)"><span className={cx("w-2 h-2 rounded-full shrink-0", fill)} />{label}</span>
              <span className="flex items-baseline gap-2 tabular-nums"><span className="text-[13px] font-semibold text-(--nv-ink)">{n}</span><span className="text-[12px] text-(--nv-sub) w-9 text-right">{share(n)}%</span></span>
            </li>
          ))}
        </ul>
        {next && (
          <div className="mt-3 flex items-center gap-2 rounded-[6px] border border-(--nv-border) bg-(--nv-canvas) px-3 py-2.5">
            <Calendar className="w-4 h-4 text-(--nv-faint) shrink-0" strokeWidth={1.75} /><span className={cx(L.eyebrow, "shrink-0")}>Next due</span>
            <span className="text-[12px] font-semibold text-(--nv-ink) truncate" title={next.name}>{next.name}</span>
            <span className={cx("ml-auto shrink-0 text-[12px] tabular-nums", due(next.deadline, day)[1])}>{due(next.deadline, day)[0]}</span>
          </div>
        )}
      </Card>
      {adding && <NewProject onClose={() => setAdding(false)} />}
    </div>
  );
}
function NewProject({ onClose }: { onClose: () => void }) {
  const { me } = useMe();
  const cats = useData((d) => d.categories);
  const [f, setF] = useState({ name: "", type_of_work: "", sub_category: "", specific_work: "", deadline: "", description: "" });
  const set = (patch: Partial<typeof f>) => setF({ ...f, ...patch });
  const save = () => {
    const ok = act((d, now) => {
      if (!f.name.trim()) throw new Error("Project name is required.");
      if (!f.type_of_work) throw new Error("Type of work is required.");
      if (!f.sub_category) throw new Error("Sub-category is required.");
      if (!f.specific_work.trim()) throw new Error("Specific work is required.");
      return addProject(d, { ...f, assigned_user_ids: [me.id], assigned_lead_id: me.managed_by }, me.id, now);
    }, "Project created. Your lead can see it on the board.");
    if (ok) onClose();
  };
  const subs = cats.find((c) => c.name === f.type_of_work)?.sub_categories ?? [];
  return (
    <Modal size="lg" title="New project" onClose={onClose} footer={<><button type="button" onClick={onClose} className={cx(L.btn, L.btnSecondary)}>Cancel</button><button type="button" onClick={save} className={cx(L.btn, L.btnPrimary)}>Create project</button></>}>
      <div className="space-y-3">
        <label className="block"><span className={L.label}>Project name *</span><input placeholder="For example, Open day campaign" value={f.name} onChange={(e) => set({ name: e.target.value })} className={L.input} /></label>
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          <label className="block"><span className={L.label}>Type of work *</span><select value={f.type_of_work} onChange={(e) => set({ type_of_work: e.target.value, sub_category: "" })} className={L.select}><option value="">Select type of work…</option>{cats.map((c) => <option key={c.id}>{c.name}</option>)}</select></label>
          <label className="block"><span className={L.label}>Sub-category *</span><select value={f.sub_category} onChange={(e) => set({ sub_category: e.target.value })} disabled={!f.type_of_work} className={L.select}><option value="">{f.type_of_work ? "Select sub-category…" : "Pick a type of work first"}</option>{subs.map((s) => <option key={s.id}>{s.name}</option>)}</select></label>
        </div>
        <label className="block"><span className={L.label}>Specific work *</span><input placeholder="For example, poster for the launch event" value={f.specific_work} onChange={(e) => set({ specific_work: e.target.value })} className={L.input} /></label>
        <label className="block"><span className={L.label}>Deadline</span><input type="date" value={f.deadline} min={today()} onChange={(e) => set({ deadline: e.target.value })} className={L.input} /></label>
        <label className="block"><span className={L.label}>Description</span><textarea placeholder="Optional description…" value={f.description} onChange={(e) => set({ description: e.target.value })} rows={3} className={cx(L.textarea, "resize-none")} /></label>
      </div>
    </Modal>
  );
}
