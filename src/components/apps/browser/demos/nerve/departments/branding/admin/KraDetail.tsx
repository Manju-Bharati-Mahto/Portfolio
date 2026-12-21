"use client";
import { type FormEvent, useState } from "react";
import { AlertTriangle, Check, Edit3, Lock, Users } from "lucide-react";
import { editScore, nameOf, publishScore } from "@/lib/demos/nerve-dept-branding";
import { type KraReport, MONTHS } from "@/lib/demos/nerve-dept-branding-types";
import { dayMonth, dayMonthYear, useData, useMe } from "../host";
import { KraForm } from "../shared/KraForm";
import { Avatar, Badge, CardHead, cx, DS, EmptyState, InfoNote, kraTone, MiniStat, Modal, ScorePips, Segmented } from "../parts/admin";
import { act } from "../store";

/** One person's month: the three sides of the score, attendance, penalties and the final publish. */
type View = "admin" | "self" | "peer";
/** The average over the parameters, as it is shown: "4.2", or nothing yet */
export const score = (scores: Record<string, number> | null | undefined) => {
  const given = Object.values(scores ?? {});
  return given.length ? (given.reduce((a, b) => a + b, 0) / given.length).toFixed(1) : "–";
};

export function KraDetail({ report: r, onPublished }: { report: KraReport; onPublished: () => void }) {
  const data = useData((d) => d);
  const { me } = useMe();
  const { parameters } = data;
  const [view, setView] = useState<View>("admin");
  const [draft, setDraft] = useState<Record<string, number>>(r.admin_score?.scores ?? {});
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [penalty, setPenalty] = useState<"manual" | "total" | null>(null);
  const marks = data.peer.filter((p) => p.reviewee_id === r.user_id && p.month === r.month && p.year === r.year);
  const period = `${MONTHS[r.month - 1]} ${r.year}`, name = r.user_name;
  const sides = { self: score(r.self_appraisal?.scores), peer: score(r.peer_average), admin: score(r.admin_score?.scores) };
  const saved = JSON.stringify(draft) === JSON.stringify(r.admin_score?.scores ?? {});
  function publish() {
    if (act((d, now) => publishScore(d, r.user_id, r.month, r.year, me.id, now), `${name}'s KRA for ${period} is published. They can download their report now.`)) onPublished();
    else setStep(0);
  }
  return (
    <div className={cx(DS.card, DS.cardPad, "space-y-4")}>
      <CardHead title={<><Avatar url={data.users.find((u) => u.id === r.user_id)?.avatar_url} name={name} size="md" /><span>{name}</span></>}
        subtitle={`${r.team_joined_at ? `Member since ${dayMonthYear(r.team_joined_at)} · ` : ""}${period}`}
        action={r.is_final_pushed ? <Badge tone="success"><Lock className="w-3 h-3" /> Final Published</Badge> : undefined} />
      <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-2">
        <MiniStat dot="bg-(--nv-faint)" n={sides.self} label="Self score" sub="out of 5" />
        <MiniStat dot="bg-(--nv-f59e0b)" n={sides.peer} label="Peer score" sub="out of 5" />
        <MiniStat dot="bg-[var(--nerve-primary)]" n={sides.admin} label="Admin score" sub="out of 5" />
        <MiniStat dot="bg-(--nv-10b981)" n={r.composite_score?.toFixed(1) ?? "–"} label="Composite" sub="out of 5" />
      </div>

      {(r.expected_report_days > 0 || r.manual_penalty_percent > 0) && (
        <InfoNote tone="warning">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold">Daily report attendance</span>
            <span>Submitted <b>{r.submitted_report_days}</b> of <b>{r.expected_report_days}</b> expected{r.kra_window_start > `${r.year}-${String(r.month).padStart(2, "0")}-01` && ` since joining on ${dayMonth(r.kra_window_start)}`}</span>
            <span>Missed: <b>{r.missed_report_days}</b> day{r.missed_report_days === 1 ? "" : "s"}</span>
            <span className="text-(--nv-b91c1c) font-semibold">Auto: −{r.penalty_percent}%</span>
            {r.manual_penalty_percent > 0 && <span className="text-(--nv-b91c1c) font-semibold">Manual: −{r.manual_penalty_percent}%</span>}
            <span className="text-(--nv-b91c1c) font-semibold">Total: −{r.total_penalty_percent}%</span>
            {r.total_penalty_override !== null && <Badge tone="warning">Admin override</Badge>}
            <span className="text-(--nv-047857) font-semibold tabular-nums">Final: {r.composite_score_after_penalty?.toFixed(1) ?? "–"}/5</span>
          </div>
          {r.manual_penalty_reason && <p className="mt-1.5">Manual penalty reason: {r.manual_penalty_reason}</p>}
          {r.total_penalty_override !== null && r.total_penalty_override_reason && <p className="mt-1">Override reason: {r.total_penalty_override_reason}</p>}
        </InfoNote>
      )}

      <Segmented<View> round={false} ariaLabel="Score view" value={view} onChange={setView} options={[{ id: "admin", label: "Admin" }, { id: "self", label: "Self" }, { id: "peer", label: `Peers (${marks.length})` }]} />

      {view === "admin" && (r.is_final_pushed ? (
        <div className="space-y-4">
          <InfoNote>KRA is final-published, so the admin scores are locked.</InfoNote>
          <KraForm half params={parameters} scores={draft} />
        </div>
      ) : (
        <div className="space-y-4">
          <InfoNote>Pick a level on each parameter. The admin score is averaged with the member&rsquo;s self and peer scores into the composite.</InfoNote>
          <KraForm half params={parameters} scores={draft} onChange={setDraft} />
          <button type="button" disabled={saved} onClick={() => act((d, now) => editScore(d, r.user_id, r.month, r.year, { scores: draft }, now), "Admin score saved.")} className={cx(DS.btn, DS.btnPrimary, "w-full !h-10")}>{saved && r.admin_score ? "Admin score is saved" : "Save admin score"}</button>
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2">
            <button type="button" onClick={() => setPenalty("manual")} className={cx(DS.btn, DS.btnOutlineDanger, "w-full !whitespace-normal !h-auto min-h-9 py-2")}><AlertTriangle className="w-4 h-4 shrink-0" />{r.manual_penalty_percent > 0 ? `Edit penalty (now −${r.manual_penalty_percent}%)` : "Add penalty"}</button>
            <button type="button" onClick={() => setPenalty("total")} className={cx(DS.btn, DS.btnSecondary, "w-full !whitespace-normal !h-auto min-h-9 py-2")}><Edit3 className="w-4 h-4 shrink-0" />Modify total <span className="text-[12px] text-(--nv-sub)">(now −{r.total_penalty_percent}%)</span></button>
          </div>
        </div>
      ))}
      {view === "self" && (!r.self_appraisal ? <EmptyState title="Member has not submitted self-appraisal yet." compact /> : (
        <div className="space-y-4"><KraForm half params={parameters} scores={r.self_appraisal.scores} /><p className={DS.hint}>Submitted {dayMonthYear(r.self_appraisal.submitted_at)}</p></div>
      ))}
      {view === "peer" && (!marks.length ? <EmptyState icon={Users} title="No peer markings received for this period." compact /> : (
        <div className="space-y-4">
          {marks.map((m) => (
            <div key={m.id} className="rounded-[6px] border border-(--nv-border) bg-(--nv-canvas) p-4 space-y-3">
              <CardHead title={<><Avatar name={nameOf(data, m.reviewer_id)} size="sm" /><span>{nameOf(data, m.reviewer_id)}</span></>} action={<span className={DS.chip}>Avg {score(m.scores)}</span>} />
              <div className="divide-y divide-(--nv-border)">
                {parameters.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-x-3 gap-y-1 py-2 flex-wrap">
                    <span className="text-[12px] font-medium text-(--nv-body) flex-1 min-w-32">{p.name}</span>
                    <ScorePips value={m.scores[p.id]} label={p.name} />
                    <span className={cx("w-6 text-right text-sm font-semibold tabular-nums shrink-0", kraTone(m.scores[p.id])?.score ?? "text-(--nv-faint)")}>{m.scores[p.id] ?? "–"}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p className={DS.hint}>The peer score in the summary is the average over all {marks.length} reviewer{marks.length === 1 ? "" : "s"}.</p>
        </div>
      ))}

      {!r.is_final_pushed && (
        <div className={cx(DS.divider, "pt-4")}>
          {step === 0 && <button type="button" onClick={() => setStep(1)} className={cx(DS.btn, DS.btnPrimary, "w-full !h-10")}><Check className="w-4 h-4" /> Proceed to Final Push</button>}
          {step === 1 && (
            <InfoNote tone="warning">
              <p className="text-sm font-semibold">Review all scores before proceeding</p>
              <p className="mt-1">Self: {sides.self} · Peer: {sides.peer} · Admin: {sides.admin} · Composite: {r.composite_score?.toFixed(1) ?? "–"}{!saved && ". You have admin scores that are not saved yet."}</p>
              <div className="flex gap-2 mt-3 flex-wrap"><button type="button" onClick={() => setStep(2)} className={cx(DS.btn, DS.btnPrimary, "flex-1")}>Confirm</button><button type="button" onClick={() => setStep(0)} className={cx(DS.btn, DS.btnSecondary)}>Cancel</button></div>
            </InfoNote>
          )}
          {step === 2 && (
            <InfoNote tone="danger">
              <p className="text-sm font-semibold">Final confirmation: this cannot be undone</p>
              <p className="mt-1">Once you confirm, the KRA for <strong>{name}</strong> ({period}) is locked and published to them. No further edits are possible.</p>
              <div className="flex gap-2 mt-3 flex-wrap"><button type="button" onClick={publish} className={cx(DS.btn, DS.btnPrimary, "flex-1 !whitespace-normal !h-auto min-h-9 py-2")}>Yes, I have reviewed and approve this KRA</button><button type="button" onClick={() => setStep(0)} className={cx(DS.btn, DS.btnSecondary)}>Cancel</button></div>
            </InfoNote>
          )}
        </div>
      )}
      {penalty && <PenaltyDialog report={r} total={penalty === "total"} onClose={() => setPenalty(null)} />}
    </div>
  );
}

/** A penalty on top of the automatic one, or one total that replaces both. */
function PenaltyDialog({ report: r, total, onClose }: { report: KraReport; total: boolean; onClose: () => void }) {
  const [on, setOn] = useState(!total || r.total_penalty_override !== null);
  const [pct, setPct] = useState(String(total ? r.total_penalty_percent : r.manual_penalty_percent));
  const [why, setWhy] = useState(total ? r.total_penalty_override_reason : r.manual_penalty_reason);
  function save(e: FormEvent) {
    e.preventDefault();
    const n = pct.trim() === "" ? NaN : Number(pct), reason = why.trim();
    const patch = !total ? { manual_penalty_percent: n, manual_penalty_reason: n ? reason : "" } : on ? { total_penalty_override: n, total_penalty_override_reason: reason } : { total_penalty_override: null, total_penalty_override_reason: "" };
    const message = total ? (on ? `Total penalty set to −${n}%.` : "Override removed. Back to auto plus manual.") : n ? `Penalty of −${n}% applied.` : "Penalty cleared.";
    if (act((d, now) => editScore(d, r.user_id, r.month, r.year, patch, now), message)) onClose();
  }
  return (
    <Modal size="sm" onClose={onClose} title={total ? "Modify Total Penalty" : "Add Manual Penalty"}
      subtitle={total ? "Replaces the automatic and manual penalties with a single total you choose." : "Comes on top of the automatic penalty for missed reports. Set it to 0 to clear it."}
      footer={<><button type="button" onClick={onClose} className={cx(DS.btn, DS.btnSecondary)}>Cancel</button><button type="submit" form="penalty-form" className={cx(DS.btn, total ? DS.btnPrimary : DS.btnDanger)}>{!total ? "Apply penalty" : on ? "Save override" : "Clear override"}</button></>}>
      <form id="penalty-form" onSubmit={save} noValidate className="space-y-4">
        {total && (
          <>
            <dl className="rounded-[6px] bg-(--nv-canvas) border border-(--nv-border) p-3 text-[12px] space-y-1">
              {([["Auto (missed reports)", r.penalty_percent], ["Manual", r.manual_penalty_percent], ["Current total", r.total_penalty_percent]] as const).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-(--nv-sub)">{k}</dt><dd className="font-semibold text-(--nv-b91c1c)">−{v}%</dd></div>)}
            </dl>
            <label className="flex items-center gap-2 h-8 text-[13px] font-medium text-(--nv-ink) cursor-pointer"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="accent-[var(--nerve-primary)] w-4 h-4" /> Override total penalty</label>
          </>
        )}
        <fieldset disabled={!on} className={cx("space-y-4", !on && "opacity-50")}>
          <label className="block"><span className={DS.label}>{total ? "Total penalty (%)" : "Penalty (%)"}</span><input type="number" min={0} max={100} step={0.5} value={pct} onChange={(e) => setPct(e.target.value)} className={DS.input} autoFocus /></label>
          <label className="block"><span className={DS.label}>Reason (optional)</span><textarea rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder={total ? "For example, approved leave on the missed days" : "For example, repeated late submissions"} className={cx(DS.textarea, "!resize-none")} /></label>
        </fieldset>
        <p className={DS.hint}>Final score = composite × (1 − total penalty).</p>
      </form>
    </Modal>
  );
}
