"use client";

import { can, gearSummary, heldBy, overdueGear, plural, rupees, userOf } from "@/lib/demos/nerve-media";
import { BookingForm } from "../../forms";
import { k, useM, useTab } from "../../media-context";
import { andList, B, Kpi, Live, PageHero, Tabs } from "../../ui";
import { GearAnalytics } from "./analytics";
import { GearPermissions, NewGearForm, ScanForm } from "./forms";
import { EquipmentItem } from "./item";
import { Dashboard, Imports, Physical, VerificationQueue } from "./manage";
import { Availability, BookingsTab, Catalog, Kits, Maintenance, Mine, Transactions } from "./tabs";

export default function EquipmentPage({ path }: { path: string }) {
  const tag = path.split("?")[0].split("/")[3];
  return tag ? <EquipmentItem tag={decodeURIComponent(tag)} /> : <Equipment />;
}
function Equipment() {
  const { d, me, modal, kiosk } = useM();
  const keep = can(me, "equipment.manage"), s = gearSummary(d), late = overdueGear(d), open = d.repairs.filter((r) => !r.resolved).length;
  const tabs = [
    { key: "dashboard", label: "Dashboard" }, ...(keep ? [{ key: "import", label: "Import" }, { key: "verify", label: "Physical" }] as const : []),
    { key: "catalog", label: "Catalog", count: s.total }, { key: "availability", label: "Availability" }, { key: "bookings", label: "Bookings", count: d.bookings.filter((b) => b.status === "reserved" || b.status === "active").length }, { key: "mine", label: "My items", count: heldBy(d, me.id).length },
    { key: "transactions", label: "Transactions", count: d.moves.length }, { key: "maintenance", label: "Maintenance", count: open }, { key: "kits", label: "Kits", count: d.kits.length },
    ...(keep ? [{ key: "verification", label: "Verification", count: d.gearing.review.filter((r) => r.state === "pending").length }] as const : []), ...(can(me, "equipment.analytics") ? [{ key: "analytics", label: "Analytics" }] as const : []),
  ] as const;
  type Key = (typeof tabs)[number]["key"];
  const [tab, setTab] = useTab<Key>(tabs.map((t) => t.key), "catalog");
  return (
    <>
      <PageHero icon="camera" group="Assets" title="Equipment" tag="Gear in good hands" live={late.length ? <Live tone="bad">{plural(late.length, "item")} overdue</Live> : s.out ? <Live tone="info">{s.out} out with the crew</Live> : <Live still>Everything is in</Live>}
        sub={<>Book, check out and return equipment: {andList([<><b>{s.available}</b> of <b>{s.total}</b> available now</>, <><b>{s.out}</b> checked out</>, <><b>{s.maintenance}</b> under maintenance</>])}.</>}
        actions={<>{me.role === "admin" && <><B icon="kiosk" onClick={kiosk}>Kiosk mode</B><B icon="shield" onClick={() => modal(<GearPermissions />)}>Permissions</B></>}<B icon="calendar" onClick={() => modal(<BookingForm />, "wide")}>Book <span className={k("kbd")}>B</span></B><B icon="scan" onClick={() => modal(<ScanForm />, "small")}>Scan</B>{keep && <B cls="primary" icon="plus" onClick={() => modal(<NewGearForm />)}>Add item</B>}</>}
        kpis={[<Kpi key="1" label="Total items" value={s.total} meta={`${rupees(s.value)} book value`} />, <Kpi key="2" label="Available now" value={s.available} meta={`${s.out} out · ${s.booked} booked`} />, <Kpi key="3" label="Overdue" value={late.length} tone={late.length ? "alert" : ""} meta={late.length ? "escalating" : "clean ledger"} />, <Kpi key="4" label="Under maintenance" value={s.maintenance} meta={plural(open, "open record")} />]} />
      {late.length > 0 && <div className={k("note danger mb4")}><b>{late.length === 1 ? "1 item is" : `${late.length} items are`} overdue.</b> {late.map((o) => `${o.gear.tag} (${userOf(d, o.move.user).name}, ${plural(o.days, "day")})`).join(" · ")}. The holder and custodian are told on day 1, team leads and admins on day 3. From day 7, the holder can’t check out more gear.</div>}
      <Tabs on={tab} set={setTab} tabs={tabs} />
      {tab === "dashboard" ? <Dashboard setTab={setTab} /> : tab === "import" ? <Imports /> : tab === "verify" ? <Physical /> : tab === "catalog" ? <Catalog /> : tab === "availability" ? <Availability /> : tab === "bookings" ? <BookingsTab /> : tab === "mine" ? <Mine /> : tab === "transactions" ? <Transactions /> : tab === "maintenance" ? <Maintenance /> : tab === "kits" ? <Kits /> : tab === "verification" ? <VerificationQueue /> : <GearAnalytics />}
    </>
  );
}
