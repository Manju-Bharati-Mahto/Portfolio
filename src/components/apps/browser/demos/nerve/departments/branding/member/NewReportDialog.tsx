"use client";
import { useState } from "react";
import { addRow, dayReport, openReport, stepTimer, syncCards } from "@/lib/demos/nerve-dept-branding";
import { today } from "../../../../session";
import { useData, useMe } from "../host";
import { cx, L, Modal } from "../parts/member";
import { act } from "../store";

export function NewReportDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { me } = useMe();
  const cats = useData((d) => d.categories);
  const [type, setType] = useState("");
  const [sub, setSub] = useState("");
  const [work, setWork] = useState("");
  const subs = cats.find((c) => c.name === type)?.sub_categories ?? [];
  const ready = !!type && !!work.trim();
  const save = (start: boolean) => {
    const done = act((d, now) => {
      const day = today(), opened = openReport(d, me.id, day, now), report = dayReport(opened, me.id, day)!;
      const added = addRow(opened, report.id, now, { type_of_work: type, sub_category: sub, specific_work: work.trim() });
      const row = dayReport(added, me.id, day)!.rows.at(-1)!;
      return start ? stepTimer(added, report.id, row.id, "start", now) : syncCards(added, report.id, now);
    }, start ? "Row added and the timer is running." : "Row saved to today's draft.");
    if (done) onDone();
  };
  return (
    <Modal size="lg" title="New daily report" subtitle="Adds a row to today's report." onClose={onClose}
      footer={<>
        <button type="button" onClick={() => save(false)} disabled={!ready} className={cx(L.btn, L.btnSecondary)}>Save draft</button>
        <button type="button" onClick={() => save(true)} disabled={!ready} className={cx(L.btn, L.btnPrimary)}>Start working</button>
      </>}>
      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
        <div><label htmlFor="nr-date" className={L.label}>Work date</label><input id="nr-date" type="date" value={today()} disabled readOnly className={L.input} /></div>
        <div>
          <label htmlFor="nr-type" className={L.label}>Work category <span className="text-(--nv-dc2626)">*</span></label>
          <select id="nr-type" value={type} onChange={(e) => { setType(e.target.value); setSub(""); }} className={L.select}>
            <option value="">Select a category…</option>
            {cats.map((c) => <option key={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="nr-sub" className={L.label}>Sub category</label>
          <select id="nr-sub" value={sub} onChange={(e) => setSub(e.target.value)} disabled={!subs.length} className={L.select}>
            <option value="">{!type ? "Pick a category first…" : subs.length ? "Select…" : "None for this category"}</option>
            {subs.map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="@2xl:col-span-2">
          <label htmlFor="nr-work" className={L.label}>What did you work on? <span className="text-(--nv-dc2626)">*</span></label>
          <textarea id="nr-work" rows={4} value={work} onChange={(e) => setWork(e.target.value)} placeholder="Briefly describe the deliverable and progress" className={L.textarea} />
        </div>
      </div>
      <p className={cx(L.hint, "mt-3")}>
        <b className="font-medium text-(--nv-ink)">Start working</b> adds the row and starts its timer in today&rsquo;s report. <b className="font-medium text-(--nv-ink)">Save draft</b> adds it without a timer, ready to start later. Hours are measured by the timer, so there is nothing to type.
      </p>
    </Modal>
  );
}
