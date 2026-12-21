"use client";

import { useEffect, useRef, useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { checkIn, checkOut } from "@/lib/demos/nerve-media-actions";
import { conditions, type Condition } from "@/lib/demos/nerve-media-config";
import { equipCategory, fmt, heldBy, plural, userOf } from "@/lib/demos/nerve-media";
import { k, useM } from "./media-context";

const glass = { background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.2)", color: "#fff" };
type Step = "who" | "pin" | "what" | "scan" | "confirm" | "done";

/** The tablet on the camera cupboard: who are you, out or back, which items. */
export function Kiosk({ close }: { close: () => void }) {
  const { d, change } = useM();
  const [step, setStep] = useState<Step>("who");
  const [who, setWho] = useState(0);
  const [pin, setPin] = useState("");
  const [back, setBack] = useState(false);
  const [items, setItems] = useState<number[]>([]);
  const [due, setDue] = useState(addDays(d.today, 1));
  const [cond, setCond] = useState<Condition>("good");
  const [error, setError] = useState("");
  const [left, setLeft] = useState(10);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => {
    if (step !== "done") return;
    const t = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [step]);
  const again = () => { setStep("who"); setPin(""); setItems([]); setError(""); setLeft(10); };
  if (step === "done" && left <= 0) again();

  const first = userOf(d, who).name.split(" ")[0];
  const item = (id: number) => d.gear.find((g) => g.id === id)!;
  const press = (key: string) => {
    if (key === "✓") return pin.length === 4 ? setStep("what") : setError("Enter all four digits");
    const next = key === "⌫" ? pin.slice(0, -1) : (pin + key).slice(0, 4);
    setPin(next); setError("");
    if (next.length === 4) { setPin(""); setStep("what"); }
  };
  const finish = () => {
    if (back) {
      change((now) => checkIn(now, items, cond, "kiosk", who), undefined, { kind: "checkout", what: `returned ${plural(items.length, "item")} at the kiosk` });
      return setStep("done");
    }
    const { refused } = checkOut(d, items, who, due, "kiosk", who);
    if (refused.length) return setError(refused[0]);
    change((now) => checkOut(now, items, who, due, "kiosk", who).part, undefined, { kind: "checkout", what: `checked out ${plural(items.length, "item")} at the kiosk` });
    setStep("done");
  };
  const exit = (label: string, run = close) => <button type="button" className={k("btn ghost mt4")} style={{ color: "#A9B8AF" }} onClick={run}>{label}</button>;
  const rows = (remove: boolean) => <div className={k("kiosk-list")}>{items.map((id) => { const g = item(id); return <div key={id} className={k("ki")}><span style={{ fontSize: 18 }}>{equipCategory(g.category).icon}</span><span style={{ flex: 1, textAlign: "left" }}><b style={{ display: "block" }}>{g.make} {g.model}</b><span style={{ fontSize: 11, opacity: 0.7 }}>{g.tag}{remove ? "" : ` · condition ${g.condition}`}</span></span>{remove && <button type="button" aria-label={`Remove ${g.make} ${g.model}`} style={{ color: "#FF9A90", fontSize: 18 }} onClick={() => setItems(items.filter((x) => x !== id))}>✕</button>}</div>; })}</div>;
  const pool = back ? heldBy(d, who).map((h) => h.gear) : d.gear.filter((g) => g.status === "available" && g.verified);

  return (
    <div ref={box} className={k("id-kiosk on")} role="dialog" aria-modal="true" aria-label="Equipment kiosk" tabIndex={-1}>
      <div className={k("kiosk-inner")}>
        {step === "who" && <><div className={k("kiosk-h")}>Media Crew cupboard</div><div className={k("kiosk-p")}>Who is collecting or returning?</div><div className={k("kiosk-people")}>{d.users.filter((u) => u.active).map((u) => <button key={u.id} type="button" className={k("kiosk-btn")} onClick={() => { setWho(u.id); setStep("pin"); }}>{u.name}</button>)}</div>{exit("Exit kiosk")}</>}
        {step === "pin" && <><div className={k("kiosk-h")}>{first}</div><div className={k("kiosk-p")} role="status">{error ? <b style={{ color: "#FF9A90" }}>{error}</b> : "Enter your own kiosk PIN"}</div>
          <div className={k("kiosk-dots")} aria-label={`${pin.length} of 4 digits`}>{[0, 1, 2, 3].map((i) => <i key={i} className={k(pin.length > i ? "f" : "")} />)}</div>
          <div className={k("kiosk-pin")}>{["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map((key) => <button key={key} type="button" aria-label={key === "⌫" ? "Delete" : key === "✓" ? "Enter" : key} onClick={() => press(key)}>{key}</button>)}</div>
          <div className={k("kiosk-timer")}>This is a demo, so any four digits open it.</div>{exit("Start again", again)}</>}
        {step === "what" && <><div className={k("kiosk-h")}>Hello, {first}</div><div className={k("kiosk-p")}>What are you doing?</div>
          <button type="button" className={k("kiosk-btn go")} onClick={() => { setBack(false); setItems([]); setStep("scan"); }}>→ &nbsp;Check out</button><button type="button" className={k("kiosk-btn")} onClick={() => { setBack(true); setItems([]); setStep("scan"); }}>← &nbsp;Return</button>{exit("Cancel")}</>}
        {step === "scan" && <><div className={k("kiosk-h")}>{back ? "Scan items to return" : "Scan item QR"}</div><div className={k("scanner")}><div style={{ opacity: 0.7 }}>◱ camera viewfinder</div></div>{items.length > 0 && rows(true)}
          <div className={k("kiosk-p")} style={{ fontSize: 13 }}>Simulate a scan:</div><div className={k("f wrap gap2")} style={{ justifyContent: "center", marginBottom: 16 }}>{pool.filter((g) => !items.includes(g.id)).slice(0, 8).map((g) => <button key={g.id} type="button" className={k("btn sm")} style={glass} onClick={() => setItems([...items, g.id])}>{g.tag}</button>)}{!pool.length && <span style={{ opacity: 0.7 }}>{back ? "Nothing to return" : "Nothing available to scan"}</span>}</div>
          <button type="button" className={k(`kiosk-btn go ${items.length ? "" : "disabled"}`)} disabled={!items.length} onClick={() => { setError(""); setStep("confirm"); }}>Continue ({items.length})</button>{exit("Cancel")}</>}
        {step === "confirm" && <><div className={k("kiosk-h")}>{back ? "Confirm condition" : "Confirm & set return date"}</div>{rows(false)}
          {back
            ? <><div className={k("f gap2 wrap")} style={{ justifyContent: "center", marginBottom: 20 }}>{conditions.map((c) => <button key={c} type="button" aria-pressed={cond === c} className={k(`btn ${cond === c ? "primary" : ""}`)} style={cond === c ? undefined : glass} onClick={() => setCond(c)}>{c}</button>)}</div><div className={k("kiosk-timer")} style={{ marginBottom: 16 }}>Condition worse than checkout auto-opens a damage report</div></>
            : <><div className={k("kiosk-p")} style={{ fontSize: 14 }}>Return by</div><div className={k("f gap2 wrap")} style={{ justifyContent: "center", marginBottom: 20 }}>{[1, 2, 3, 5].map((n) => { const day = addDays(d.today, n); return <button key={n} type="button" aria-pressed={due === day} className={k(`btn ${due === day ? "primary" : ""}`)} style={due === day ? undefined : glass} onClick={() => setDue(day)}>{fmt(day)}</button>; })}</div><div className={k("kiosk-timer")} style={{ marginBottom: 16 }}>Default is shoot end + 1 day</div></>}
          {error && <div className={k("kiosk-p")} role="alert" style={{ color: "#FF9A90" }}>{error}</div>}
          <button type="button" className={k("kiosk-btn go")} onClick={finish}>✓ &nbsp;Confirm</button>{exit("Cancel")}</>}
        {step === "done" && <><div style={{ fontSize: 56, color: "var(--brand-400)", marginBottom: 12 }}>✓</div><div className={k("kiosk-h")}>Done, {first}</div><div className={k("kiosk-p")}>{plural(items.length, "item")} {back ? "returned" : `checked out · due back ${fmt(due)}`}</div>{rows(false)}<div className={k("kiosk-timer")}>Resetting in {left}s · transaction visible on the availability dashboard instantly</div>{exit("Exit now")}</>}
      </div>
    </div>
  );
}
