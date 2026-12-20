"use client";

import { useState, type FormEvent } from "react";
import { portfolio } from "@/config/portfolio.data";
import { Icon } from "@/components/os/Icons";
import { visit } from "@/lib/actions";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";

export default function ContactMail() {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const mobile = useSystemStore(selectIsMobile);
  const { openDialog } = useWindowStore.getState();
  const { email, name, socials } = portfolio;

  /** Hands the message to the visitor's own mail app: no server, nothing stored. */
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!email) {
      openDialog("Windows Live Mail", { kind: "error", heading: "The message could not be sent.", message: "An email address hasn't been added yet. Please check back soon.", buttons: [{ label: "OK" }] });
      return;
    }
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    openDialog("Windows Live Mail", { kind: "info", heading: "Your mail app should be opening.", message: `If nothing happens, write to ${email}. Your message is still in this window.`, buttons: [{ label: "OK" }] });
  };

  return (
    <form className="flex h-full flex-col" onSubmit={send}>
      <div className="toolbar flex shrink-0 items-center gap-1 px-2 py-1">
        <button type="submit" className="flex items-center gap-2 font-semibold"><Icon name="mail" size={22} /> Send</button>
        <button type="button" disabled={!subject && !body} onClick={() => { setSubject(""); setBody(""); }}>Clear</button>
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
            <span>To:</span>
            <span className="truncate px-1.5 py-1">{name}{email && ` (${email})`}</span>
            <label htmlFor="mail-subject">Subject:</label>
            <input id="mail-subject" type="text" required className="field" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <textarea aria-label="Message" required placeholder="Write your message here" className="scroll min-h-0 flex-1 resize-none select-text p-3 text-[13px] leading-relaxed outline-none placeholder:text-[#666] max-md:text-[16px]" value={body} onChange={(e) => setBody(e.target.value)} />
        </div>
      </div>
    </form>
  );
}
