"use client";
import { useState } from "react";
import { Check, Circle, Download, ToggleLeft, ToggleRight, Users } from "lucide-react";
import { MONTHS, average, csv, inPeriod, kraReport } from "@/lib/demos/nerve-dept-design";
import { today } from "../../../../session";
import { saveFile } from "../../../main/host";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { Avatar, C, Dialog, PageHead, Pill, useData, useNames, useTeam } from "../bits";
import { change } from "../store";
import { PeriodPicker } from "../user/Appraisal";
import KraPanel from "./KraPanel";

const shown = (n: number | null) => n?.toFixed(1) ?? "None";
const Has = ({ yes }: { yes: boolean }) => (yes ? <Check className="inline h-3 w-3" aria-label="Done" /> : <Circle className="inline h-2.5 w-2.5" aria-label="Waiting" />);

function PeerMarkings({ month, year, onClose }: { month: number; year: number; onClose: () => void }) {
  const { name } = useNames();
  const params = useData((d) => d.params);
  const marks = useData((d) => d.peers).filter(inPeriod(month, year));
  return (
    <Dialog title={`Peer Markings, ${MONTHS[month - 1]} ${year}`} sub="Only admins see who marked whom" width="max-w-2xl" onClose={onClose}>
      {marks.length ? (
        <table className="w-full text-sm"><thead><tr className="border-b border-gray-200 text-left text-xs text-gray-600"><th className="pb-2 pr-4">Reviewer</th><th className="pb-2 pr-4">Reviewee</th><th className="pb-2 text-right">Average</th></tr></thead>
          <tbody>{marks.map((m) => <tr key={m.id} className="border-b border-gray-100 last:border-0"><td className="py-2 pr-4 text-gray-700">{name(m.reviewer_id)}</td><td className="py-2 pr-4 text-gray-700">{name(m.reviewee_id)}</td><td className="py-2 text-right font-semibold text-(--bp-700)">{shown(average(m.scores, params))}</td></tr>)}</tbody></table>
      ) : <p className={C.empty}>No peer markings for this period.</p>}
    </Dialog>
  );
}

export default function Kra() {
  const data = useData((d) => d);
  const team = useTeam();
  const [[month, year], setPeriod] = useState(() => { const [y, m] = today().split("-").map(Number); return [m, y]; });
  const [picked, setPicked] = useState<string | null>(null);
  const [marks, setMarks] = useState(false);
  const list = team.map((person) => ({ person, k: kraReport(data, person.id, month, year, today()) }));
  const open = list.find((x) => x.person.id === picked);

  function togglePeers() {
    change((d) => ({ ...d, peerOpen: !d.peerOpen }), data.peerOpen ? "Peer marking disabled." : "Peer marking enabled.");
  }
  function download() {
    const avg = (s: Parameters<typeof average>[0]) => shown(average(s, data.params));
    saveFile(`kra-${MONTHS[month - 1]}-${year}.csv`, csv([["User", "Self Score", "Peer Score", "Admin Score", "Composite", "Missed Days", "Auto Penalty %", "Manual Penalty %", "Total Penalty %", "Final Score", "Status"], ...list.map(({ person, k }) => [person.full_name, avg(k.self?.scores), avg(k.peerAverage), avg(k.admin?.scores), shown(k.composite), k.missed, k.auto, k.manual, k.total, shown(k.final), k.published ? "Published" : "Pending"])]), "text/csv");
    say("KRA CSV downloaded.");
  }
  return (
    <div className="space-y-5 animate-fade-in">
      <PageHead title="KRA Management" sub="Self, peer and admin scoring with final publish" />
      <section className={cx(C.card, "flex flex-wrap items-center justify-between gap-4 p-4")}>
        <div className="flex items-center gap-2"><PeriodPicker month={month} year={year} onChange={(m, y) => setPeriod([m, y])} /></div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-(--bp-700)">Peer Marking:</span>
          <button type="button" role="switch" aria-checked={data.peerOpen} aria-label="Peer marking" onClick={togglePeers} className={cx("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium @max-3xl:min-h-10", data.peerOpen ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600")}>{data.peerOpen ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}{data.peerOpen ? "Enabled" : "Disabled"}</button>
          <button type="button" onClick={() => setMarks(true)} className={C.smallPlain}><Users className="h-3.5 w-3.5" /> View Peer Markings</button><button type="button" onClick={download} className={C.smallPlain}><Download className="h-3.5 w-3.5" /> Export CSV</button>
        </div>
      </section>
      <div className="grid grid-cols-1 items-start gap-5 @5xl:grid-cols-2">
        <section>
          <h2 className="mb-3 text-base font-extrabold text-(--bp-700)">Team Members</h2>
          <div className="grid grid-cols-2 gap-3 @lg:grid-cols-3">
            {list.map(({ person, k }) => (
              <button key={person.id} type="button" aria-pressed={picked === person.id} onClick={() => setPicked(person.id)} className={cx("flex min-w-0 flex-col items-center gap-2 rounded-2xl border-2 p-3 text-center", picked === person.id ? "border-(--bp-700) bg-(--bp-50) ring-2 ring-(--bp-200)" : "border-gray-100 bg-(--nv-surface) hover:border-(--bp-400)")}>
                <span className="self-end"><Pill tone={k.published ? "good" : "warn"}>{k.published ? "Published" : "Pending"}</Pill></span>
                <Avatar person={person} size={48} />
                <span className="text-xs font-bold leading-tight text-(--bp-700)">{person.full_name}</span>
                {k.composite === null ? <span className="text-[11px] italic text-gray-500">No score</span> : <span className="flex items-baseline gap-1 text-(--bp-700)">{k.final !== k.composite && <span className="text-[11px] text-gray-500 line-through">{k.composite}</span>}<span className="text-base font-extrabold">{k.final}</span><span className="text-[10px] font-semibold text-gray-500">/5</span></span>}
                <span className="text-[11px] font-semibold text-(--bp-600)"><Has yes={!!k.self} /> Self, {k.peers.length} peers{k.total > 0 && <span className="text-red-600">, -{k.total}%</span>}</span>
              </button>
            ))}
          </div>
        </section>
        {open ? <KraPanel key={`${open.person.id} ${month} ${year}`} person={open.person} k={open.k} month={month} year={year} /> : <div className={cx(C.card, "flex min-h-[300px] items-center justify-center p-6 text-center text-sm font-semibold text-(--bp-600)")}>Select a team member to view and edit their KRA</div>}
      </div>
      {marks && <PeerMarkings month={month} year={year} onClose={() => setMarks(false)} />}
    </div>
  );
}
