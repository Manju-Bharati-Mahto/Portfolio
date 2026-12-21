"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { portfolio } from "@/config/portfolio.data";
import { Icon } from "@/components/os/Icons";
import { visit } from "@/lib/actions";
import { LIMITS, gmailUrl, mailtoUrl } from "@/lib/mail";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";

const TITLE = "Windows Live Mail";

/**
 * Two ways to send. If the site has its mail key, the message goes straight to the inbox.
 * If not, Gmail opens with everything filled in, signed in as whoever uses this browser.
 * A page can't read which account that is: browsers keep it private.
 */
export default function ContactMail() {
  const [from, setFrom] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [direct, setDirect] = useState(false);
  const [sending, setSending] = useState(false);
  const trap = useRef<HTMLInputElement>(null);
  const mobile = useSystemStore(selectIsMobile);
  const { openDialog } = useWindowStore.getState();
  const { email, name, socials } = portfolio;

  useEffect(() => {
    let current = true;
    fetch("/api/mail").then((r) => r.json()).then((d: { ready?: boolean }) => current && setDirect(d.ready === true), () => {});
    return () => {
      current = false;
    };
  }, []);

  const clear = () => {
    setSubject("");
    setBody("");
  };
  const gmail = () => visit("Gmail", gmailUrl(email, subject, body));

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return openDialog(TITLE, { kind: "error", heading: "The message could not be sent.", message: "An email address hasn't been added yet. Please check back soon.", buttons: [{ label: "OK" }] });
    if (!direct) {
      gmail();
      return openDialog(TITLE, { kind: "info", heading: "Finish in Gmail", message: "Gmail opened in a new tab with your message filled in, under the account you're signed in to. Press Send there. Your message is still in this window too.", buttons: [{ label: "OK" }, { label: "Use my mail app", action: () => window.location.assign(mailtoUrl(email, subject, body)) }] });
    }
    setSending(true);
    const status = await fetch("/api/mail", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ from, subject, body, website: trap.current?.value }) }).then((r) => r.status, () => 0);
    setSending(false);
    if (status === 200) {
      clear();
      return openDialog(TITLE, { kind: "info", heading: "Your message was sent.", message: `${name} will answer at ${from}.`, buttons: [{ label: "OK" }] });
    }
    openDialog(TITLE, {
      kind: "error",
      heading: "The message could not be sent.",
      message: `${status === 429 ? "Too many messages were sent in a short time." : status === 400 ? "Check that your email address is right." : "The mail server didn't answer."} Your message is still in this window. You can also send it with Gmail.`,
      buttons: [{ label: "OK" }, { label: "Open Gmail", action: gmail }],
    });
  };

  return (
    <form className="flex h-full flex-col" onSubmit={send}>
      <div className="toolbar flex shrink-0 items-center gap-1 px-2 py-1">
        <button type="submit" disabled={sending} className="flex items-center gap-2 font-semibold"><Icon name="mail" size={24} /> {sending ? "Sending..." : "Send"}</button>
        <button type="button" disabled={sending || (!subject && !body)} onClick={clear}>Clear</button>
      </div>
      <div className={`flex min-h-0 flex-1 ${mobile ? "flex-col-reverse" : ""}`}>
        <div className={`scroll shrink-0 bg-[linear-gradient(90deg,#f3f8fd,#e6effa)] p-3 ${mobile ? "border-t border-[#c6d4e4]" : "w-48 border-r border-[#c6d4e4]"}`}>
          <p className="pb-1.5 text-heading">Elsewhere</p>
          <ul className="max-md:grid max-md:grid-cols-2">
            {socials.map((s) => (
              <li key={s.id}>
                <button type="button" className="item w-full px-1.5 py-1 text-left max-md:py-2" onClick={() => visit(s.label, s.url)}>
                  {s.label}<span className="block truncate text-[#555]">{s.handle}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="grid shrink-0 grid-cols-[64px_1fr] items-center gap-y-1.5 border-b border-[#c6d4e4] bg-[#f5f9fd] p-3">
            {direct && (
              <>
                <label htmlFor="mail-from">From:</label>
                {/* The browser offers the addresses it has saved */}
                <input id="mail-from" type="email" name="email" autoComplete="email" required maxLength={LIMITS.from} placeholder="Your email address" className="field" value={from} onChange={(e) => setFrom(e.target.value)} />
                <input ref={trap} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
              </>
            )}
            <span>To:</span>
            <span className="truncate px-1.5 py-1">{name}{email && ` (${email})`}</span>
            <label htmlFor="mail-subject">Subject:</label>
            <input id="mail-subject" type="text" required maxLength={LIMITS.subject} className="field" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <textarea aria-label="Message" required maxLength={LIMITS.body} placeholder="Write your message here" className="scroll min-h-0 flex-1 resize-none select-text p-3 text-[13px] leading-relaxed outline-none placeholder:text-[#666] max-md:text-[16px]" value={body} onChange={(e) => setBody(e.target.value)} />
        </div>
      </div>
    </form>
  );
}
