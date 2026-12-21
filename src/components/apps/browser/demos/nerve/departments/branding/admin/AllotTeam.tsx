"use client";
import { Users } from "lucide-react";
import { isLead, nameOf, roleName, updateMember } from "@/lib/demos/nerve-dept-branding";
import { type Person } from "@/lib/demos/nerve-dept-branding-types";
import { useData } from "../host";
import { cx, DS, EmptyState, Modal } from "../parts/admin";
import { act } from "../store";

/** Puts leads and members under a manager, one tick at a time. */
export function AllotTeam({ manager, candidates, onClose }: { manager: Person; candidates: Person[]; onClose: () => void }) {
  const data = useData((d) => d);
  const under = candidates.filter((u) => u.managed_by === manager.id).length;
  const flip = (u: Person) => {
    const on = u.managed_by === manager.id;
    act((d) => updateMember(d, u.id, { managed_by: on ? null : manager.id }), on ? `${u.full_name} is no longer under ${manager.full_name}.` : `${u.full_name} now reports to ${manager.full_name}.`);
  };
  const Row = ({ u }: { u: Person }) => {
    const on = u.managed_by === manager.id;
    return (
      <label className={cx("flex items-center gap-3 px-3.5 min-h-12 rounded-[6px] border cursor-pointer", on ? "bg-[var(--nerve-primary-soft)] border-[var(--nerve-primary-soft-border)]" : "bg-(--nv-surface) border-(--nv-border) hover:bg-(--nv-canvas)")}>
        <input type="checkbox" className="w-4 h-4 accent-[var(--nerve-primary)]" checked={on} onChange={() => flip(u)} />
        <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-(--nv-ink) truncate">{u.full_name}</span>
          <span className="block text-[12px] text-(--nv-sub) truncate">{roleName(u.role)}{u.managed_by && !on && ` · under ${nameOf(data, u.managed_by)}`}</span></span>
      </label>
    );
  };
  const leads = candidates.filter(isLead), others = candidates.filter((u) => !isLead(u));
  return (
    <Modal title={`Allot team: ${manager.full_name}`} subtitle={`${under} of ${candidates.length} people under this manager`} onClose={onClose} size="lg" footer={<button type="button" onClick={onClose} className={cx(DS.btn, DS.btnPrimary)}>Done</button>}>
      <p className={cx(DS.hint, "mb-4 !mt-0")}>Tick anyone to place them under this manager. A lead you tick brings their own members along; a member you tick reports straight to the manager.</p>
      {leads.length > 0 && <><p className={cx(DS.eyebrow, "mb-2")}>Team leads</p><div className="space-y-1.5 mb-5">{leads.map((u) => <Row key={u.id} u={u} />)}</div></>}
      {others.length > 0 && <><p className={cx(DS.eyebrow, "mb-2")}>Members</p><div className="space-y-1.5">{others.map((u) => <Row key={u.id} u={u} />)}</div></>}
      {!candidates.length && <EmptyState icon={Users} title="No people yet" body="Add branding team members first." />}
    </Modal>
  );
}
