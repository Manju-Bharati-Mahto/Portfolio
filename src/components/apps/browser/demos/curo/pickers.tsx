import { useRef, useState, type PointerEvent } from "react";
import { clock, dateText, dayStart } from "@/lib/demos/curo";
import { cn } from "@/lib/cn";
import s from "./curo.module.css";
import { Icon } from "./icons";
import { IconButton, Plain, Raw } from "./ui";

const box = cn(s.pop, s.body, "max-h-full w-full max-w-[328px] overflow-y-auto rounded-[28px] bg-[#f3e6da]");
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Material's calendar dialog. */
export function DatePicker({ value, first, last, onPick, onClose }: { value: number; first: number; last: number; onPick: (day: number) => void; onClose: () => void }) {
  const [day, setDay] = useState(value);
  const [month, setMonth] = useState(() => new Date(new Date(value).getFullYear(), new Date(value).getMonth(), 1).getTime());
  const [y, m] = [new Date(month).getFullYear(), new Date(month).getMonth()];
  const lead = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const shift = (n: number) => setMonth(new Date(y, m + n, 1).getTime());
  const [today] = useState(() => dayStart(Date.now()));
  return (
    <Raw label="Select date" onClose={onClose} className={box}>
      <div className="border-b border-[#d4c4b5] px-6 pb-3 pt-4"><p className="text-[14px] font-medium text-[#504539]">Select date</p><p className="mt-2 text-[28px] leading-tight tracking-normal">{dateText(day)}</p></div>
      <div className="px-3 pt-1">
        <div className="flex items-center justify-between pl-3"><p className="text-[14px] font-medium text-[#504539]" aria-live="polite">{months[m]} {y}</p><span className="flex"><IconButton icon="left" label="Previous month" disabled={month <= first} onClick={() => shift(-1)} /><IconButton icon="right" label="Next month" disabled={new Date(y, m + 1, 1).getTime() > last} onClick={() => shift(1)} /></span></div>
        <div className="grid grid-cols-7 text-center">
          {["S", "M", "T", "W", "T", "F", "S"].map((x, i) => <span key={i} className="grid h-8 place-items-center text-[14px]">{x}</span>)}
          {Array.from({ length: days }, (_, i) => {
            const at = new Date(y, m, i + 1).getTime();
            return <button key={at} type="button" data-first={at === day || undefined} aria-pressed={at === day} aria-label={`${dateText(at)} ${y}`} disabled={at < first || at > last} className={cn(s.press, "mx-auto grid size-9 place-items-center rounded-full text-[14px] disabled:opacity-35", at === day ? "bg-[#f59e0b] font-medium text-[#3e2723]" : at === today && "border border-[#92400e] text-[#92400e]")} style={i ? undefined : { gridColumnStart: lead + 1 }} onClick={() => setDay(at)}>{i + 1}</button>;
          })}
        </div>
      </div>
      <div className="flex justify-end gap-2 px-3 pb-3 pt-1"><Plain onClick={onClose}>Cancel</Plain><Plain onClick={() => { onPick(day); onClose(); }}>OK</Plain></div>
    </Raw>
  );
}

const R = 100;
const spotOf = (part: number, radius = R) => ({ x: 128 + radius * Math.sin(part * 2 * Math.PI), y: 128 - radius * Math.cos(part * 2 * Math.PI) });
/** Material's clock dialog, with typed entry on the keyboard button. */
export function TimePicker({ value, onPick, onClose }: { value: number; onPick: (minutes: number) => void; onClose: () => void }) {
  const [time, setTime] = useState(value);
  const [face, setFace] = useState<"hour" | "minute">("hour");
  const [typed, setTyped] = useState(false);
  const dial = useRef<HTMLDivElement>(null);
  const hour = Math.floor(time / 60);
  const minute = time % 60;
  const pm = hour >= 12;
  const hour12 = ((hour + 11) % 12) + 1;
  const setHour = (h: number) => setTime((h % 12) * 60 + (pm ? 720 : 0) + minute);
  const setMinute = (v: number) => setTime(hour * 60 + (((Math.round(v) % 60) + 60) % 60));
  const aim = (e: PointerEvent, done: boolean) => {
    const b = dial.current!.getBoundingClientRect();
    const part = (Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) / (2 * Math.PI) + 1) % 1;
    if (face === "minute") return setMinute(Math.round(part * 60));
    setHour(Math.round(part * 12) || 12);
    if (done) setFace("minute");
  };
  const hand = spotOf(face === "hour" ? (hour12 % 12) / 12 : minute / 60);
  const digits = "grid h-[72px] w-[88px] place-items-center rounded-[8px] text-[48px] leading-none tracking-normal";
  const on = "bg-[#fbdebc] text-[#4a2c0f]";
  const off = "bg-[#e7dacd] text-[#1d1b20]";
  return (
    <Raw label="Select time" onClose={onClose} className={cn(box, "p-5 pb-3")}>
      <p className="text-[14px] font-medium text-[#504539]">{typed ? "Enter time" : "Select time"}</p>
      <div className="mt-3 flex items-center justify-center gap-1">
        {typed ? <TimeDigits label="Hour" value={hour12} low={1} high={12} onSet={setHour} first /> : <button type="button" data-first aria-label={`Hour, ${hour12}`} aria-pressed={face === "hour"} className={cn(digits, face === "hour" ? on : off)} onClick={() => setFace("hour")}>{hour12}</button>}
        <span className="text-[44px] leading-none">:</span>
        {typed ? <TimeDigits label="Minute" value={minute} low={0} high={59} onSet={setMinute} /> : <button type="button" aria-label={`Minute, ${minute}`} aria-pressed={face === "minute"} className={cn(digits, face === "minute" ? on : off)} onClick={() => setFace("minute")}>{String(minute).padStart(2, "0")}</button>}
        <span className="ml-2 flex h-[72px] w-12 flex-col overflow-hidden rounded-[8px] border border-[#827568]">
          {["AM", "PM"].map((x, i) => <button key={x} type="button" aria-pressed={pm === !!i} className={cn("flex-1 text-[14px] font-medium", pm === !!i ? "bg-[#f5d9d0] text-[#4a2c0f]" : "text-[#504539]", i && "border-t border-[#827568]")} onClick={() => setTime(minute + (hour % 12) * 60 + i * 720)}>{x}</button>)}
        </span>
      </div>
      {!typed && (
        <div
          ref={dial}
          role="slider"
          tabIndex={0}
          aria-label={face === "hour" ? "Hour" : "Minute"}
          aria-valuemin={face === "hour" ? 1 : 0}
          aria-valuemax={face === "hour" ? 12 : 59}
          aria-valuenow={face === "hour" ? hour12 : minute}
          aria-valuetext={clock(time)}
          className="relative mx-auto mt-5 size-64 touch-none rounded-full bg-[#e7dacd]"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); aim(e, false); }}
          onPointerMove={(e) => { if (e.buttons) aim(e, false); }}
          onPointerUp={(e) => aim(e, true)}
          onKeyDown={(e) => {
            const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
            if (!by) return;
            e.preventDefault();
            if (face === "hour") setHour(((hour12 - 1 + by + 12) % 12) + 1);
            else setMinute(minute + by);
          }}
        >
          <svg viewBox="0 0 256 256" className="absolute inset-0" aria-hidden="true">
            <path d={`M128 128L${hand.x} ${hand.y}`} stroke="#f59e0b" strokeWidth="2" /><circle cx="128" cy="128" r="4" fill="#f59e0b" /><circle cx={hand.x} cy={hand.y} r="22" fill="#f59e0b" />
            {Array.from({ length: 12 }, (_, i) => { const p = spotOf(i / 12); return <text key={i} x={p.x} y={p.y + 5.5} textAnchor="middle" fontSize="16" fill="#1d1b20">{face === "hour" ? i || 12 : String(i * 5).padStart(2, "0")}</text>; })}
          </svg>
        </div>
      )}
      <div className="mt-3 flex items-center gap-2"><button type="button" className={cn(s.press, "grid size-10 place-items-center rounded-full text-[#504539]")} aria-label={typed ? "Use the clock" : "Type the time"} title={typed ? "Use the clock" : "Type the time"} onClick={() => setTyped(!typed)}><Icon name={typed ? "schedule" : "keyboard"} /></button><span className="flex-1" /><Plain onClick={onClose}>Cancel</Plain><Plain onClick={() => { onPick(time); onClose(); }}>OK</Plain></div>
    </Raw>
  );
}
function TimeDigits({ label, value, low, high, onSet, first }: { label: string; value: number; low: number; high: number; onSet: (n: number) => void; first?: boolean }) {
  const [text, setText] = useState(String(value).padStart(2, "0"));
  return <input data-first={first || undefined} aria-label={label} inputMode="numeric" maxLength={2} className="h-[72px] w-[88px] rounded-[8px] border-2 border-transparent bg-[#e7dacd] text-center text-[44px] tracking-normal [cursor:var(--text)] focus:border-[#f59e0b] focus:bg-[#fbdebc]" value={text} onFocus={(e) => e.target.select()} onChange={(e) => { const t = e.target.value.replace(/\D/g, ""); setText(t); if (t && +t >= low && +t <= high) onSet(+t); }} onBlur={() => setText(String(value).padStart(2, "0"))} />;
}
