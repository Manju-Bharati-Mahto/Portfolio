"use client";

import { useState, type ReactNode } from "react";
import { daysBetween } from "@/lib/demos/dates";
import { clockNow } from "@/lib/demos/nerve-media-actions";
import { fmt, projectOf, userOf } from "@/lib/demos/nerve-media";
import { roleNames } from "@/lib/demos/nerve-media-config";
import { waEvents, waForms, waResults, waStates, waUsable, type Wa, type WaMessage } from "@/lib/demos/nerve-media-admin";
import { Ic } from "../../icons";
import { k, useM, useTab } from "../../media-context";
import { B, Dialog, Empty, Field, Switch, TableWrap, Tag } from "../../ui";

const views = [["messages", "Messages sent"], ["forms", "Forms received"], ["crew", "Crew numbers"], ["setup", "Connection"]] as const;
const when = (t: string) => `${fmt(t.slice(0, 10))}, ${t.slice(11)}`;
const since = (t: string, today: string) => { const n = daysBetween(t.slice(0, 10), today); return n ? `${n}d ago` : `today, ${t.slice(11)}`; };
/** WhatsApp marks bold words with stars */
const Bubble = ({ text }: { text: string }) => <div className={k("wa-bubble")} style={{ whiteSpace: "pre-line" }}>{text.split(/\*([^*\n]+)\*/).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</div>;
const useWa = () => { const { d, change } = useM(); return { wa: d.admin.wa, set: (x: (w: Wa) => Partial<Wa>, message: string, what?: string) => change((now) => ({ admin: { ...now.admin, wa: { ...now.admin.wa, ...x(now.admin.wa) } } }), message, what ? { kind: "other", what } : undefined) }; };
export function WhatsApp() {
  const { d, say } = useM();
  const { wa } = useWa(), ready = wa.on && !!wa.key && !!wa.url, [tab, setTab] = useTab(views.map((v) => v[0]), ready ? "messages" : "setup");
  const crew = d.users.filter((u) => u.active), with_ = crew.filter((u) => waUsable(wa.phones[u.id])).length, none = crew.length - with_, bad = wa.messages.filter((m) => m.status === "failed" || m.status === "not_sent").length, waiting = wa.messages.filter((m) => m.status === "queued").length, refused = wa.forms.filter((f) => f.status !== "done").length;
  const stat = (icon: string, tone: string, label: string, n: ReactNode, meta: string) => <div className={k("stat")}><span className={k(`stat-ico ${tone}`)}><Ic n={icon} /></span><div className={k("stat-main")}><span className={k("stat-label")}>{label}</span><span className={k("stat-val")}>{n}</span><span className={k("stat-meta")}>{meta}</span></div></div>;
  return (
    <>
      {!wa.key || !wa.url ? <div className={k("note info mb4 f wrap ac gap2")}><span><b>WhatsApp is not connected yet.</b> Digital Communication’s console needs a key from here, and Nerve needs the console’s address.</span>{tab !== "setup" && <B cls="xs" onClick={() => setTab("setup")}>Open Connection</B>}</div>
        : !wa.on ? <div className={k("note warn mb4 f wrap ac gap2")}><span><b>WhatsApp is switched off.</b> Forms are turned away and no messages are sent.</span>{tab !== "setup" && <B cls="xs" onClick={() => setTab("setup")}>Open Connection</B>}</div> : null}
      <div className={k("grid g4 mb4")}>{stat("send", "", "Messages sent", wa.messages.length - bad, waiting ? `${waiting} waiting to go` : "Last 30 days")}{stat("alert", bad ? "red" : "", "Not delivered", bad, "Last 30 days")}{stat("file", "blue", "Forms completed", wa.forms.length - refused, refused ? `${refused} not accepted` : "Last 30 days")}{stat("smartphone", none ? "amber" : "", "Crew with a number", <>{with_}<small>/ {crew.length}</small></>, none ? `${none} cannot be messaged` : "Everyone can be messaged")}</div>
      <div className={k("between wrap gap2 mb3")}><div style={{ maxWidth: "100%", overflowX: "auto" }}><div className={k("seg")} role="tablist" aria-label="WhatsApp">{views.map(([key, l]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={k(tab === key ? "on" : "")} onClick={() => setTab(key)}>{l}</button>)}</div></div><B cls="sm" icon="refresh" onClick={() => say("Everything here is up to date")}>Refresh</B></div>
      {{ messages: <Messages />, forms: <Forms />, crew: <Crew />, setup: <Setup open={setTab} /> }[tab]}
    </>
  );
}
const Head = ({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) => <div className={k("card-head f wrap ac gap2")}><div style={{ flex: 1, minWidth: 220 }}><h3>{title}</h3><p className={k("small mut3")}>{sub}</p></div>{children}</div>;
function ProjectCell({ id, about }: { id: number | null; about?: string }) {
  const { d, go } = useM();
  const p = id ? projectOf(d, id) : null;
  return p ? <><button type="button" className={k("sec-link")} onClick={() => go(`/media/projects/${p.id}`)}>{p.name}</button><div className={k("code")}>{p.code}</div></> : about ? <>{about}</> : <span className={k("mut3")}>—</span>;
}
function Messages() {
  const { d, modal } = useM();
  const { wa, set } = useWa(), [show, setShow] = useState("");
  const list = wa.messages.filter((m) => !show || (show === "problem" ? ["failed", "not_sent"] : show === "waiting" ? ["queued"] : ["sent", "delivered", "read"]).includes(m.status));
  const again = (m: WaMessage) => set((w) => ({ messages: w.messages.map((x) => (x.id === m.id ? (waUsable(w.phones[m.to]) && w.on ? { ...x, status: "sent", error: undefined, on: `${d.today}T${clockNow()}` } : x) : x)) }), waUsable(wa.phones[m.to]) ? (wa.on ? "Marked as sent again. The demo sends no real message" : "Switch WhatsApp on first") : "Add their WhatsApp number first");
  const view = (m: WaMessage) => modal(<Dialog plain title={`To ${userOf(d, m.to).name}`} sub={wa.phones[m.to] || "No number"}><Bubble text={m.text} /><dl className={k("kv mt4")}><dt>Status</dt><dd><Tag tone={waStates[m.status][1]} mark="dot">{waStates[m.status][0]}</Tag>{m.error && <span className={k("small")}> {m.error}</span>}</dd><dt>Asked for</dt><dd>{when(m.on)}</dd></dl></Dialog>, "small");
  return (
    <div className={k("card")}>
      <Head title="Messages sent" sub="Every WhatsApp message Nerve has asked the console to send, newest first."><div className={k("seg")} role="radiogroup" aria-label="Show">{[["", "All"], ["sent", "Sent"], ["waiting", "Waiting"], ["problem", "Not delivered"]].map(([key, l]) => <button key={key} type="button" role="radio" aria-checked={show === key} className={k(show === key ? "on" : "")} onClick={() => setShow(key)}>{l}</button>)}</div></Head>
      {list.length ? <TableWrap cls="m-cards" label="Messages sent" head={<><th>To</th><th>Message</th><th>Project</th><th>When</th><th>Status</th><th /></>}>{list.map((m) => <tr key={m.id}><td data-m="title"><div className={k("t-main")}>{userOf(d, m.to).name}</div><div className={k("t-sub nowrap")}>{wa.phones[m.to] || "No number"}</div></td><td data-m="meta">{waEvents[m.event]}</td><td data-m="meta" className={k("small")}><ProjectCell id={m.project} /></td><td data-m="meta" className={k("small nowrap")} title={when(m.on)}>{since(m.on, d.today)}</td><td data-m="aside"><Tag tone={waStates[m.status][1]} mark="dot">{waStates[m.status][0]}</Tag>{m.error && <div className={k("t-sub")} style={{ maxWidth: 220 }}>{m.error}</div>}</td><td data-m="actions"><span className={k("f gap2")}><B cls="xs" onClick={() => view(m)}>View</B>{m.error && <B cls="xs primary" onClick={() => again(m)}>Send again</B>}</span></td></tr>)}</TableWrap>
        : <Empty pad={32} title={show ? "Nothing here" : "No messages yet"}>{show ? "No message matches this filter." : "When somebody is given work through a WhatsApp form, the message they get is listed here."}</Empty>}
    </div>
  );
}
function Forms() {
  const { d, modal } = useM();
  const { wa } = useWa();
  return <div className={k("card")}><Head title="Forms received" sub="Every form filled in on WhatsApp, and what Nerve did with it, newest first." /><TableWrap cls="m-cards" label="Forms received" head={<><th>From</th><th>Form</th><th>About</th><th>When</th><th>Result</th><th /></>}>{wa.forms.map((f) => { const u = userOf(d, f.from); return <tr key={f.id}><td data-m="title"><div className={k("t-main")}>{u.name}</div><div className={k("t-sub nowrap")}>{wa.phones[f.from]}</div></td><td data-m="meta">{waForms[f.kind]}</td><td data-m="meta" className={k("small")}><ProjectCell id={f.project} about={f.about} /></td><td data-m="meta" className={k("small nowrap")} title={when(f.on)}>{since(f.on, d.today)}</td><td data-m="aside"><Tag tone={waResults[f.status][1]} mark="dot">{waResults[f.status][0]}</Tag></td><td data-m="actions"><B cls="xs" onClick={() => modal(<Dialog plain title={`${waForms[f.kind]} form`} sub={`From ${u.name}, ${when(f.on)}`}><Bubble text={f.reply} /><p className={k("small mut3 mt3")}>What Nerve answered, for the console to show the sender.</p></Dialog>, "small")}>View reply</B></td></tr>; })}</TableWrap></div>;
}
function Crew() {
  const { d, modal } = useM();
  const { wa } = useWa(), list = d.users.filter((u) => u.active).sort((a, b) => Number(waUsable(wa.phones[a.id])) - Number(waUsable(wa.phones[b.id])) || a.name.localeCompare(b.name));
  return <div className={k("card")}><Head title="Crew numbers" sub="Nerve messages each person on this number, and knows who sent a form by it. People without one are listed first." /><TableWrap cls="m-cards" label="Crew numbers" head={<><th>Name</th><th>WhatsApp number</th><th>Can fill in forms</th><th /></>}>{list.map((u) => { const n = wa.phones[u.id], ok = waUsable(n); return <tr key={u.id}><td data-m="title"><div className={k("t-main")}>{u.name}</div><div className={k("t-sub")}>{u.role === "employee" ? "Crew" : roleNames[u.role]}</div></td><td data-m="aside">{ok ? <span className={k("nowrap")}>{n}</span> : <><Tag tone="warn" mark="alert">{n ? "Not a usable number" : "No number"}</Tag>{n && <div className={k("t-sub")}>{n}</div>}</>}</td><td data-m="meta">{u.role === "employee" ? <span className={k("mut3")}>Gets messages only</span> : <Tag tone="success" mark="check">Yes</Tag>}</td><td data-m="actions"><B cls={`xs ${ok ? "" : "primary"}`} onClick={() => modal(<PhoneForm user={u.id} />, "small")}>{ok ? "Change" : "Add number"}</B></td></tr>; })}</TableWrap></div>;
}
function PhoneForm({ user }: { user: number }) {
  const { d, closeModal } = useM();
  const { wa, set } = useWa(), [n, setN] = useState(wa.phones[user] ?? ""), [error, setError] = useState("");
  const save = () => { if (n.trim() && !waUsable(n)) return setError("A mobile number has ten digits."); closeModal(); set((w) => ({ phones: { ...w.phones, [user]: n.trim() } }), n.trim() ? "Number saved" : "Number removed", `changed the WhatsApp number of ${userOf(d, user).name}`); };
  return <Dialog title="WhatsApp number" sub={userOf(d, user).name} foot={<B cls="primary" onClick={save}>Save</B>}><Field label="Mobile number" error={error || null} hint={`The number they use WhatsApp on. Leave it empty to stop messages to them.${userOf(d, user).role === "employee" ? "" : " Nerve also knows a form is from them by this number."}`}><input className={k("inp")} type="tel" inputMode="tel" placeholder="00000 00000" value={n} onChange={(e) => setN(e.target.value)} /></Field></Dialog>;
}
/** A question with an input or a warning, then one button. */
function Ask({ title, sub, text, go, danger, run, input }: { title: string; sub?: string; text?: string; go: string; danger?: boolean; input?: string; run: (value: string) => void }) {
  const { closeModal } = useM();
  const [v, setV] = useState(input ?? ""), [error, setError] = useState("");
  return <Dialog title={title} sub={sub} foot={<B cls={danger ? "danger" : "primary"} onClick={() => { if (input !== undefined && !/^https:\/\/\S+\.\S+/.test(v.trim())) return setError("It must start with https."); closeModal(); run(v.trim()); }}>{go}</B>}>{text && <p>{text}</p>}{input !== undefined && <Field label="Address" error={error || null} hint="Nerve sends every message to this address. It must start with https."><input className={k("inp")} type="url" placeholder="https://" value={v} onChange={(e) => setV(e.target.value)} /></Field>}</Dialog>;
}
function TestForm() {
  const { d, me, closeModal, go } = useM();
  const { wa, set } = useWa(), list = d.users.filter((u) => u.active && waUsable(wa.phones[u.id])), [to, setTo] = useState(list.some((u) => u.id === me.id) ? me.id : list[0]?.id ?? 0);
  const send = () => { closeModal(); set((w) => ({ messages: [{ id: Math.max(...w.messages.map((m) => m.id)) + 1, to, event: "test", project: null, on: `${d.today}T${clockNow()}`, status: "sent", text: "This is a test message from Nerve." }, ...w.messages] }), "Listed as sent. The demo sends no real message", "sent a WhatsApp test message"); go("/media/admin/whatsapp?tab=messages"); };
  return <Dialog title="Send a test message" foot={<B cls="primary" onClick={send}>Send</B>}><Field label="To"><select className={k("inp")} value={to} onChange={(e) => setTo(Number(e.target.value))}>{list.map((u) => <option key={u.id} value={u.id}>{u.name} ({wa.phones[u.id]})</option>)}</select></Field></Dialog>;
}
function Setup({ open }: { open: (tab: "crew") => void }) {
  const { d, me, modal, say } = useM();
  const { wa, set } = useWa(), linked = !!wa.key && !!wa.url, crew = d.users.filter((u) => u.active), ready = linked && wa.on;
  const row = (t: string, s: ReactNode, v: ReactNode) => <div className={k("switch-row")}><div className={k("sr-txt")} style={{ minWidth: "min(230px, 100%)" }}><b>{t}</b><span>{s}</span></div><div className={k("f wrap gap2")}>{v}</div></div>;
  const last = wa.messages[0], make = () => set(() => ({ key: { hint: `D${String(wa.messages.length * 7 + 13)}K`, made: d.today, by: me.name } }), "Key made. The demo has no real key to copy", "made a new WhatsApp key");
  return (
    <div className={k("card")}>
      <Head title="Connection" sub="The link between Nerve and Digital Communication’s WhatsApp console." />
      <div className={k("card-body")}>
        {row("WhatsApp", wa.on ? "On. Forms are accepted and messages are sent." : linked ? "Off. Switch it on when Digital Communication is ready." : "Off. Connect the console below first.", <Switch on={wa.on} label="WhatsApp" set={(on) => (on && !linked ? say("Connect the console first.", true) : set(() => ({ on }), on ? "WhatsApp switched on" : "WhatsApp switched off", `switched WhatsApp ${on ? "on" : "off"}`))} />)}
        {row("1. Nerve’s address", <>Give this to Digital Communication. Their console sends forms to <span className={k("mono")} style={{ overflowWrap: "anywhere" }}>https://nerve.example/forms</span></>, <B cls="sm" icon="copy" onClick={() => say("This address is only an example, so there is nothing to copy.")}>Copy</B>)}
        {row("2. Key for the console", wa.key ? `Ends in ${wa.key.hint}. Made by ${wa.key.by} ${fmt(wa.key.made)}.` : "Not made yet. The console proves who it is with this key.", <B cls={`sm ${wa.key ? "" : "primary"}`} icon="key" onClick={() => modal(<Ask title={wa.key ? "Replace the key?" : "Make a key"} danger={!!wa.key} go={wa.key ? "Replace key" : "Make key"} text={wa.key ? "The key in use stops working straight away. WhatsApp forms will fail until Digital Communication puts the new one in their console." : "Digital Communication puts this key in their console, so Nerve knows the forms are really from them."} run={make} />, "small")}>{wa.key ? "Replace key" : "Make a key"}</B>)}
        {row("3. Console’s address", wa.url ? <>Nerve sends messages to <span className={k("mono")} style={{ overflowWrap: "anywhere" }}>{wa.url}</span></> : "Not set yet. Digital Communication gives you this: the address Nerve sends messages to.", <><B cls={`sm ${wa.url ? "" : "primary"}`} onClick={() => modal(<Ask title="Console’s address" sub="Digital Communication gives you this" go="Save" input={wa.url} run={(url) => set(() => ({ url }), "Address saved", "changed the WhatsApp console’s address")} />, "small")}>{wa.url ? "Change" : "Set address"}</B>{wa.url && <><B cls="sm" onClick={() => modal(<Ask danger title="Make a new signing secret?" go="Make new secret" text="The console will reject messages from Nerve until Digital Communication puts the new secret in." run={() => say("Done. The demo has no real secret to show")} />, "small")}>New signing secret</B><B cls="sm" onClick={() => modal(<Ask danger title="Remove the console’s address?" go="Remove" text="Nerve stops sending WhatsApp messages. Forms still work." run={() => set(() => ({ url: "", on: false }), "Address removed", "removed the WhatsApp console’s address")} />, "small")}>Remove</B></>}</>)}
        {row("4. Crew numbers", `${crew.filter((u) => waUsable(wa.phones[u.id])).length} of ${crew.length} people have a WhatsApp number in Nerve.`, <B cls="sm" onClick={() => open("crew")}>Open</B>)}
        {row("5. Test message", last ? `The last message went ${since(last.on, d.today)}.` : "Send one message to one person to see that it works.", <B cls="sm" icon="send" disabled={!ready} title={ready ? undefined : "Connect the console and switch WhatsApp on first"} onClick={() => modal(<TestForm />, "small")}>Send a test</B>)}
      </div>
    </div>
  );
}
