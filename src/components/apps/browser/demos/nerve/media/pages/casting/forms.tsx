"use client";

import { useState } from "react";
import { addDays } from "@/lib/demos/dates";
import { ageGroups, castAvail, castCategories, castCode, castConsent, castEvent, tagKinds, type Age, type Avail, type Cast, type CastRequest, type Consent } from "@/lib/demos/nerve-media-casting";
import { clockNow, tell } from "@/lib/demos/nerve-media-actions";
import { visibleProjects } from "@/lib/demos/nerve-media";
import { driveError } from "../../forms/daily";
import { k, useM } from "../../media-context";
import { B, Dialog, Field, Row, Switch } from "../../ui";

const split = (text: string) => text.split(",").map((x) => x.trim()).filter(Boolean);
const Ages = () => <>{Object.entries(ageGroups).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</>;
const Categories = () => <>{castCategories.map((c) => <option key={c}>{c}</option>)}</>;

export function CastRequestForm({ project }: { project?: number }) {
  const { d, me, change, closeModal } = useM();
  const [f, setF] = useState({ need: "", category: "Profession", age: "adult" as Age, languages: "", project: project ?? 0, due: addDays(d.today, 7), notes: "" });
  const [tried, setTried] = useState(false);
  const send = () => {
    setTried(true);
    if (!f.need.trim()) return;
    change((now) => {
      const c = now.casting, code = `CR-${String(Math.max(...c.requests.map((x) => Number(x.code.slice(3)))) + 1).padStart(5, "0")}`;
      const q: CastRequest = { id: c.next, code, outside: false, title: f.need.trim(), status: "new", link: null, by: me.id, kind: "", unit: "Media Cell", job: "", category: f.category, age: f.age, languages: split(f.languages), roles: [], avail: "", place: "", on: now.today, due: f.due, project: f.project || undefined, intro: f.notes.trim() };
      const managers = now.users.filter((u) => u.duties.includes("casting_manager")).map((u) => u.id);
      return { casting: { ...c, next: c.next + 1, requests: [q, ...c.requests], ...castEvent(c, "asked", code, me.id, now.today, clockNow()) }, ...tell(now, me.id, managers, { title: "New casting request", body: q.title, icon: "users", go: "/media/casting-admin?tab=requests" }) };
    }, "Request sent to the Casting Manager", { kind: "create", what: `asked for casting: “${f.need.trim()}”`, project: f.project || undefined });
    closeModal();
  };
  return (
    <Dialog title="Request casting" sub="Tell the Casting Manager what the production needs. They will search the library, look further if necessary, and come back with a match." foot={<B cls="primary" onClick={send}>Send request</B>}>
      <Field label="What do you need?" need error={tried && !f.need.trim() ? "Say what you are looking for" : null}><input className={k("inp")} placeholder="e.g. Doctor, professional appearance" value={f.need} onChange={(e) => setF({ ...f, need: e.target.value })} /></Field>
      <Row><Field label="Category"><select className={k("inp")} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><Categories /></select></Field><Field label="Age group"><select className={k("inp")} value={f.age} onChange={(e) => setF({ ...f, age: e.target.value as Age })}><Ages /></select></Field></Row>
      <Row><Field label="Languages"><input className={k("inp")} placeholder="e.g. Gujarati, Hindi" value={f.languages} onChange={(e) => setF({ ...f, languages: e.target.value })} /></Field><Field label="Project"><select className={k("inp")} value={f.project} onChange={(e) => setF({ ...f, project: Number(e.target.value) })}><option value={0}>— none —</option>{visibleProjects(d, me).filter((p) => !["archived", "cancelled", "completed"].includes(p.status)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Required by"><input type="date" className={k("inp")} min={d.today} value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field></Row>
      <Field label="Notes"><textarea className={k("inp")} placeholder="Anything that would help identify the right person" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
    </Dialog>
  );
}

export function CastForm({ id }: { id?: number }) {
  const { d, me, change, closeModal } = useM();
  const c = d.casting, r = c.records.find((x) => x.id === id);
  const [f, setF] = useState({ name: r?.name ?? "", category: r?.category ?? "Profession", profession: r?.profession ?? "", age: r?.age ?? ("adult" as Age), gender: r?.gender ?? "", languages: r?.languages.join(", ") ?? "", campus: r?.campus ?? "Riverside Main Campus", place: r?.place ?? "", avail: r?.avail ?? ("available" as Avail), consent: r?.consent ?? ("pending" as Consent), consentOn: r?.consentOn ?? "", review: r?.review ?? "", scope: r?.scope ?? "", drive: r && r.drive !== "none" ? "https://drive.google.com/drive/folders/demo" : "", tags: r?.tags ?? [], colls: r?.colls ?? [], notes: r?.notes ?? "" });
  const [tried, setTried] = useState(false);
  const set = (part: Partial<typeof f>) => setF((x) => ({ ...x, ...part }));
  const noName = f.name.trim() ? null : "Name is required", badDrive = r?.drive === "none" && !f.drive ? null : driveError(f.drive);
  const flip = (list: number[], v: number) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const save = () => {
    setTried(true);
    if (noName || badDrive) return;
    change((now) => {
      const a = now.casting, n = r?.id ?? a.next;
      const made: Cast = { id: n, code: r?.code ?? castCode(n), name: f.name.trim(), category: f.category, profession: f.profession, age: f.age, gender: f.gender, languages: split(f.languages), campus: f.campus, place: f.place, avail: f.avail, consent: f.consent, consentOn: f.consentOn || (f.consent === "confirmed" ? now.today : ""), scope: f.scope, review: f.review, drive: f.drive ? (r?.drive === "broken" ? "broken" : "ok") : "none", tags: f.tags, colls: f.colls, projects: r?.projects ?? [], notes: f.notes, added: r?.added ?? now.today, updated: now.today, archived: f.avail === "archived" };
      return { casting: { ...a, next: r ? a.next : a.next + 1, records: r ? a.records.map((x) => (x.id === n ? made : x)) : [...a.records, made], ...castEvent(a, r ? (r.consent !== f.consent ? "consent" : "updated") : "created", made.code, me.id, now.today, clockNow(), n) } };
    }, r ? "Casting saved" : "Casting added", { kind: r ? "other" : "create", what: `${r ? "edited" : "added"} the casting record “${f.name.trim()}”` });
    closeModal();
  };
  return (
    <Dialog title={r ? "Edit casting" : "Add casting"} sub={<>{r ? <><span className={k("code")}>{r.code}</span>. </> : "A CAST ID is generated automatically. "}The media itself stays in Drive; this record is the index over it.</>} foot={<B cls="primary" onClick={save}>{r ? "Save changes" : "Add casting"}</B>}>
      <Row><Field label="Casting name / reference" need error={tried ? noName : null}><input className={k("inp")} value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field><Field label="Primary category" need><select className={k("inp")} value={f.category} onChange={(e) => set({ category: e.target.value })}><Categories /></select></Field></Row>
      <Row><Field label="Profession / role"><input className={k("inp")} placeholder="Doctor, Professor, Student…" value={f.profession} onChange={(e) => set({ profession: e.target.value })} /></Field><Field label="Age group" hint="Broad production ranges. Exact ages are not collected."><select className={k("inp")} value={f.age} onChange={(e) => set({ age: e.target.value as Age })}><Ages /></select></Field><Field label="Gender (only where needed)"><input className={k("inp")} placeholder="optional" value={f.gender} onChange={(e) => set({ gender: e.target.value })} /></Field></Row>
      <Row><Field label="Languages"><input className={k("inp")} placeholder="Gujarati, Hindi, English" value={f.languages} onChange={(e) => set({ languages: e.target.value })} /></Field><Field label="Campus"><select className={k("inp")} value={f.campus} onChange={(e) => set({ campus: e.target.value })}><option>Riverside Main Campus</option><option>North Campus</option></select></Field><Field label="Location"><input className={k("inp")} value={f.place} onChange={(e) => set({ place: e.target.value })} /></Field></Row>
      <Row><Field label="Availability"><select className={k("inp")} value={f.avail} onChange={(e) => set({ avail: e.target.value as Avail })}>{Object.entries(castAvail).map(([key, x]) => <option key={key} value={key}>{x.l}</option>)}</select></Field><Field label="Consent status" need hint={<>Only <b>confirmed</b> records appear in the crew’s Casting Preview.</>}><select className={k("inp")} value={f.consent} onChange={(e) => set({ consent: e.target.value as Consent })}>{Object.entries(castConsent).map(([key, x]) => <option key={key} value={key}>{x.l}</option>)}</select></Field></Row>
      <Row><Field label="Consent date"><input type="date" className={k("inp")} value={f.consentOn} onChange={(e) => set({ consentOn: e.target.value })} /></Field><Field label="Review by"><input type="date" className={k("inp")} value={f.review} onChange={(e) => set({ review: e.target.value })} /></Field></Row>
      <Field label="Usage scope (what they agreed to appear in)"><input className={k("inp")} placeholder="e.g. Institutional films and social media" value={f.scope} onChange={(e) => set({ scope: e.target.value })} /></Field>
      <Field label="Google Drive folder" need hint="The folder holding the approved reference media. NERVE never stores the media itself." error={tried ? badDrive : null}><input className={k("inp")} placeholder="https://drive.google.com/drive/folders/…" value={f.drive} onChange={(e) => set({ drive: e.target.value })} /></Field>
      <div className={k("field")}><span className={k("lbl")}>Casting tags</span>{Object.entries(tagKinds).map(([key, name]) => <div key={key} className={k("mb2")}><div className={k("xsmall mut3 mb1")}>{name}</div><div className={k("f wrap gap1")}>{c.tags.filter((t) => t.kind === key).map((t) => <button key={t.id} type="button" aria-pressed={f.tags.includes(t.id)} className={k(`chip ${f.tags.includes(t.id) ? "sel" : ""}`)} onClick={() => set({ tags: flip(f.tags, t.id) })}>{t.name}</button>)}</div></div>)}</div>
      <div className={k("field")}><span className={k("lbl")}>Collections</span><div className={k("f wrap gap1")}>{c.colls.map((t) => <button key={t.id} type="button" aria-pressed={f.colls.includes(t.id)} className={k(`chip ${f.colls.includes(t.id) ? "sel" : ""}`)} onClick={() => set({ colls: flip(f.colls, t.id) })}>{t.name}</button>)}</div></div>
      <Field label="Production notes"><textarea className={k("inp")} placeholder="Casting-relevant notes only" value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
    </Dialog>
  );
}

export function CastLinkForm() {
  const { me, change, closeModal } = useM();
  const [f, setF] = useState({ name: "", about: "", from: "", expires: "", domain: "riverside.example", check: true });
  const [tried, setTried] = useState(false);
  const error = !f.name.trim() ? "Give the campaign a name" : null;
  const save = () => { setTried(true); if (error) return; change((now) => ({ casting: { ...now.casting, next: now.casting.next + 1, links: [{ id: now.casting.next, name: f.name.trim(), about: f.about.trim(), domain: f.domain.trim() || "riverside.example", active: true, check: f.check, from: f.from || undefined, expires: f.expires || undefined, by: me.id, on: now.today }, ...now.casting.links] } }), "Registration link created", { kind: "create", what: `created the casting link “${f.name.trim()}”` }); closeModal(); };
  return (
    <Dialog title="Create registration link" sub="Share this with the university. People sign in with their official account. They never get a NERVE account, and their submission arrives in Requests." foot={<B cls="primary" onClick={save}>Create registration link</B>}>
      <Field label="Campaign name" need error={tried ? error : null}><input className={k("inp")} placeholder="e.g. University Casting Drive" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Description"><textarea className={k("inp")} placeholder="Shown to applicants on the registration page" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
      <Row><Field label="Opens"><input type="date" className={k("inp")} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field><Field label="Expires" hint="After this date the page closes itself. Submissions already made are untouched."><input type="date" className={k("inp")} value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} /></Field></Row>
      <Field label="Allowed domain" hint={me.role === "admin" ? "Only change this if a campaign genuinely needs a different domain." : "Locked to the university domain. Only an Admin can change it."}><input className={k("inp")} readOnly={me.role !== "admin"} value={f.domain} onChange={(e) => setF({ ...f, domain: e.target.value })} /></Field>
      <div className={k("switch-row")}><div className={k("sr-txt")}><b>University email verification (OTP)</b><span>{f.check ? `Applicants must verify an @${f.domain} email with a one-time code before the form opens.` : "No verification. Anyone with the link can register with any email address; submissions are marked unverified."}</span></div><Switch on={f.check} set={(check) => { if (me.role === "admin" || check) setF({ ...f, check }); }} label="University email verification" /></div>
    </Dialog>
  );
}
