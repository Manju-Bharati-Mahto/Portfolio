import { useState } from "react";
import { CAMPUS, CAMPUS_LABEL, RULES, clock, dateText, dayStart, rupees, zonesFor } from "@/lib/demos/curo";
import { deviceSpot, findRides } from "@/lib/demos/curo-rules";
import { useApp, useData, useMe, useNow } from "./app";
import { Icon } from "./icons";
import { RideCard } from "./parts";
import { DatePicker, TimePicker } from "./pickers";
import { findOf, useUi, type Find as Filters, type PickFor } from "./store";
import { C, Empty, IconButton, Note, Opener, Page, Refresh, Select, Switch } from "./ui";
import type { IconName } from "./icons";

/** One end of the trip: a listed place, the campus, or a spot on the map. */
export function PlaceField({ label, value, icon, onChange, pick, behind }: { label: string; value: string | null; icon: IconName; onChange: (id: string) => void; pick: PickFor; behind?: string }) {
  const d = useData();
  const me = useMe();
  const { push } = useApp();
  const choices = [{ value: CAMPUS, name: CAMPUS_LABEL }, ...zonesFor(d, me.id).map((z) => ({ value: z.id, name: z.name }))];
  return (
    <div className="flex items-center gap-2">
      <Select label={label} icon={icon} value={value} choices={choices} onChange={onChange} behind={behind} />
      <IconButton tonal icon="myLocation" label={`Pick the ${label.toLowerCase()} on the map`} onClick={() => { useUi.getState().set({ pick: { for: pick, at: deviceSpot(d, me) } }); push("/pickup/map"); }} />
    </div>
  );
}
export const CampusHint = () => <Note className="mt-2">Exactly one end must be Riverside University Campus. Both ends cannot be the campus.</Note>;

export function Find() {
  const d = useData();
  const me = useMe();
  const now = useNow();
  const ui = useUi();
  const f = findOf(d, me.id, ui.find, now);
  const set = (part: Partial<Filters>) => ui.set({ find: { ...f, ...part } });
  // The form must exist before the map picker can write its answer into it
  const keepForm = () => { if (!ui.find) ui.set({ find: f }); };
  const [open, setOpen] = useState<"day" | "time" | null>(null);
  const oneCampus = (f.from === CAMPUS) !== (f.to === CAMPUS);
  const zone = oneCampus ? (f.from === CAMPUS ? f.to : f.from) : null;
  const rides = zone ? findRides(d, { day: f.day, direction: f.to === CAMPUS ? "toCampus" : "fromCampus", zone, time: f.time, sameGender: f.sameGender }, me).filter((r) => r.driver !== me.id && r.leaves > now) : [];
  return (
    <Page title="Find a ride" actions={<Refresh />} keep="find">
      <div className="bg-white p-4" onClickCapture={keepForm}>
        <div className="flex gap-3">
          <div className="min-w-0 flex-1"><Opener label="Date" icon="calendar" value={dateText(f.day)} behind="#fff" onClick={() => setOpen("day")} /></div>
          <div className="min-w-0 flex-1"><Opener label="Around time" icon="schedule" value={f.time === null ? "Any" : clock(f.time)} behind="#fff" onClick={() => setOpen("time")} /></div>
        </div>
        <div className="mt-3"><PlaceField label="Pickup" icon="origin" value={f.from} behind="#fff" pick="find-from" onChange={(from) => set({ from })} /></div>
        <div className="mt-3"><PlaceField label="Drop" icon="place" value={f.to} behind="#fff" pick="find-to" onChange={(to) => set({ to })} /></div>
        <CampusHint />
        {f.from?.startsWith("gps") && <Note icon="myLocation" color={C.soft} className="mt-1">Showing drivers passing your live location toward Riverside University.</Note>}
        {f.time !== null && <div className="mt-1 flex items-center justify-between gap-2 text-[12px] text-[#78716c]"><span>Shows rides leaving from your time up to 1 hour later.</span><button type="button" className="shrink-0 px-1 font-semibold text-[#92400e] underline" onClick={() => set({ time: null })}>Any time</button></div>}
        <div className="mt-1 flex items-center gap-1.5"><Icon name="wc" size={18} color={C.pink} /><span className="flex-1">Same-gender only</span><Switch label="Same-gender only" on={f.sameGender} onChange={(sameGender) => set({ sameGender })} /></div>
      </div>
      {!oneCampus ? (
        <Empty icon="swapVert" title="Set your route" text="Pick where you're boarding and getting off. One end must be Riverside University Campus." />
      ) : !rides.length ? (
        <Empty icon="searchOff" title="No matching rides" text="No rides on this route near your time. Try a different time or check back later." />
      ) : (
        <ul className="space-y-3 p-4" aria-label={`Matching rides within ${RULES.corridorKm} km of your stop`}>
          {rides.map((r) => (
            <li key={r.id} onClickCapture={() => ui.set({ pickup: { ride: r.id, zone: zone! } })}>
              <RideCard ride={r} trust>
                <p className="flex items-center gap-1 text-[13px] font-bold" style={{ color: r.price === null ? C.good : C.ink }}><Icon name={r.price === null ? "giving" : "payments"} size={16} color={r.price === null ? C.good : C.muted} />{r.price === null ? "Free ride" : `${rupees(r.price)} / seat`}</p>
              </RideCard>
            </li>
          ))}
        </ul>
      )}
      {open === "day" && <DatePicker value={f.day} first={dayStart(now)} last={dayStart(now, 60)} onPick={(day) => set({ day })} onClose={() => setOpen(null)} />}
      {open === "time" && <TimePicker value={f.time ?? 540} onPick={(time) => set({ time })} onClose={() => setOpen(null)} />}
    </Page>
  );
}
