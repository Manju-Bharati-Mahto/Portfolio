import { useEffect, useRef, useState } from "react";
import { firstName, rideOf, timeText, userOf } from "@/lib/demos/curo";
import { directThread, tripPeople } from "@/lib/demos/curo-rules";
import { cn } from "@/lib/cn";
import { post } from "./actions";
import { useApp, useData } from "./app";
import s from "./curo.module.css";
import { Icon } from "./icons";
import { Empty, Page } from "./ui";

/** One conversation: the group on a ride, or two people. */
function Thread({ id, title, banner, empty, hint, people }: { id: string; title: string; banner: string; empty: string; hint: string; people: string[] }) {
  const d = useData();
  const { me } = useApp();
  const [text, setText] = useState("");
  const list = d.chats[id] ?? [];
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (end.current) end.current.scrollTop = end.current.scrollHeight; }, [list.length]);
  return (
    <Page back title={title} fixed>
      <p className="px-4 py-2 text-[12px] text-[#78716c]">{banner}</p>
      <div ref={end} role="log" aria-label="Messages" tabIndex={0} className={cn("min-h-0 flex-1 overflow-y-auto px-3 py-2", s.body)}>
        {!list.length && <p className="grid h-full place-items-center text-[#78716c]">{empty}</p>}
        {list.map((m) => {
          const mine = m.from === me;
          return (
            <div key={m.id} className={cn("my-1 flex", mine && "justify-end")}>
              <div className={cn("max-w-[72%] rounded-[14px] border border-[#f1e5c0] px-3 py-2", mine ? "bg-[#4a2c0f] text-right text-white" : "bg-white text-[#3e2723]")}>
                {!mine && <p className="text-[11px] font-semibold text-[#78716c]">{userOf(d, m.from)?.name ?? "RU staff"}</p>}
                <p className="break-words">{m.text}</p>
                <p className={cn("mt-0.5 text-[10px]", mine ? "text-white/70" : "text-[#78716c]")}>{timeText(m.at)}</p>
              </div>
            </div>
          );
        })}
      </div>
      <form className="flex shrink-0 items-center gap-2 bg-white px-3 py-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; post(id, me, people, text); setText(""); }}>
        <div className={s.box}><input aria-label={hint} placeholder={hint} autoComplete="off" maxLength={500} className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-[16px] placeholder:text-[#78716c]" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <button type="submit" aria-label="Send" title="Send" className={cn(s.press, "grid size-10 shrink-0 place-items-center rounded-full bg-[#f59e0b] text-[#3e2723]")}><Icon name="send" size={22} /></button>
      </form>
    </Page>
  );
}
export function TripChat({ id }: { id: string }) {
  const d = useData();
  const { me } = useApp();
  const people = tripPeople(d, id);
  // Only the driver and confirmed passengers share a trip's chat
  if (!rideOf(d, id) || !people.includes(me)) return <Page back title="Trip chat"><Empty icon="lock" title="This chat is for the trip's members" text="Once the driver accepts your request, you can talk here." /></Page>;
  return <Thread id={id} title="Trip chat" banner="Use this chat only to coordinate the trip." empty="Say hello to your trip group" hint="Message the group" people={people} />;
}
export function DirectChat({ id }: { id: string }) {
  const d = useData();
  const { me } = useApp();
  const peer = userOf(d, id);
  if (!peer || peer.id === me) return <Page back title="Direct chat"><Empty icon="personOff" title="Nobody here" text="This person is not in the demo." /></Page>;
  const name = firstName(peer.name);
  return <Thread id={directThread(me, id)} title={peer.name} banner="Chat stays in-app. Phone numbers are never shared. Be respectful." empty={`Say hello to ${name}`} hint={`Message ${name}`} people={[me, id]} />;
}
