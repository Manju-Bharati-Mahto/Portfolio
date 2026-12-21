import { useState } from "react";
import { plural } from "@/lib/demos/curo";
import { broadcast, isSuspended, overview, strikesOf } from "@/lib/demos/curo-rules";
import { useData, useMe, useNow } from "./app";
import { Icon, type IconName } from "./icons";
import { placeOf } from "./parts";
import { change } from "./store";
import { Avatar, C, Dialog, Empty, Filled, Outlined, Page, Plain, SectionHead, TextBox, Tile, mix } from "./ui";

/** The transport office's page, opened from Profile by an admin. */
export function Admin() {
  const d = useData();
  const me = useMe();
  const now = useNow();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  if (!me.admin) return <Page back title="Admin dashboard"><div className="grid min-h-full place-items-center"><Empty icon="lock" title="Admins only" text="Sign in as the Transport admin to see this page." /></div></Page>;
  const o = overview(d, now);
  const stats: [IconName, string, number, string][] = [["car", "Active rides", o.active, C.primary], ["checkCircleOutlined", "Completed trips", o.completed, C.good], ["people", "Registered staff", d.users.length, C.accent], ["cancelOutlined", "Cancellations", o.cancelled, C.warn]];
  const close = () => setOpen(false);
  const send = () => {
    if (text.trim()) change((x) => broadcast(x, text, Date.now()), `Sent to ${d.users.length} staff`);
    setText("");
    close();
  };
  return (
    <Page back title="Admin dashboard">
      <div className="grid grid-cols-2 gap-3 p-4">
        {stats.map(([icon, label, n, color]) => (
          <div key={label} className="flex min-h-[92px] flex-col justify-between rounded-[12px] border border-[#f1e5c0] bg-white p-3.5">
            <p className="flex items-center gap-1.5 text-[12px] text-[#78716c]"><Icon name={icon} size={18} color={color} />{label}</p>
            <p className="text-[22px] font-extrabold leading-tight">{n}</p>
          </div>
        ))}
      </div>
      {o.suspended > 0 && <p className="mx-4 flex items-center gap-2 rounded-[12px] p-3 font-semibold" style={{ background: mix(C.bad, 10) }}><Icon name="block" color={C.bad} />{plural(o.suspended, "user")} currently suspended</p>}
      <SectionHead title="Demand heatmap by zone" />
      <div className="bg-white">{o.demand.map((z) => <Tile key={z.zone} icon="placeOutlined" iconColor={C.primary} title={placeOf(d, z.zone)} end={<b>{z.staff} staff</b>} />)}</div>
      <SectionHead title="User management" />
      <div className="bg-white">
        {d.users.slice(0, 8).map((u) => (
          <Tile key={u.id} title={<span className="flex items-center gap-4"><Avatar user={u} plain /><span className="min-w-0"><span className="block truncate">{u.name}</span><span className="block truncate text-[14px] leading-5 text-[#504539]">{u.department}</span></span></span>}
            end={isSuspended(d, u.id, now) ? <span className="shrink-0 rounded-[8px] border px-3 py-1.5 text-[14px] font-medium text-[#1d1b20]" style={{ background: mix(C.bad, 20), borderColor: mix(C.bad, 30) }}>Suspended</span> : <span className="shrink-0 text-[12px] text-[#78716c]">{strikesOf(d, u.id, now)} strikes</span>} />
        ))}
      </div>
      <SectionHead title="Broadcast" />
      <div className="px-4 pb-6"><Outlined icon="campaign" onClick={() => setOpen(true)}>Send platform-wide announcement</Outlined></div>
      {open && (
        <Dialog title="Broadcast announcement" onClose={close} actions={<div className="flex items-center gap-2"><Plain onClick={close}>Cancel</Plain><Filled small onClick={send}>Send to all staff</Filled></div>}>
          <TextBox first label="Announcement" hint="Service advisory, policy update, weather alert…" lines={4} value={text} onChange={setText} behind="#f3e6da" />
        </Dialog>
      )}
    </Page>
  );
}
