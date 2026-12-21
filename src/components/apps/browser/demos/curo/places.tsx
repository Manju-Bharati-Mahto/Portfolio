import { useEffect, useState } from "react";
import { zonesFor } from "@/lib/demos/curo";
import { deviceSpot } from "@/lib/demos/curo-rules";
import { placeName, type Camera } from "@/lib/demos/curo-map";
import { cn } from "@/lib/cn";
import { placePin } from "./actions";
import { useApp, useData, useMe } from "./app";
import s from "./curo.module.css";
import { Icon } from "./icons";
import { StreetMap } from "./map";
import { change, useUi } from "./store";
import { C, Filled, IconButton, Page, Plain, Spinner, Tile } from "./ui";

/** A fixed pin with the map moving under it. */
export function MapPicker() {
  const d = useData();
  const me = useMe();
  const { back } = useApp();
  const pick = useUi((x) => x.pick);
  const [camera, setCamera] = useState<Camera>(() => ({ at: pick?.at ?? deviceSpot(d, me), zoom: 16.5 }));
  const [named, setNamed] = useState<Camera["at"] | null>(null);
  // Like the app, the place is looked up once the map has been still for a moment
  useEffect(() => {
    const t = setTimeout(() => setNamed(camera.at), 500);
    return () => clearTimeout(t);
  }, [camera.at]);
  const ready = named === camera.at;
  const confirm = () => {
    // Opened straight from its address there is no form waiting, so the spot becomes the home pickup
    if (!pick) useUi.getState().set({ pick: { for: "home", at: camera.at } });
    placePin(me.id, camera.at);
    back();
  };
  return (
    <Page fixed title={<span className="flex items-center gap-2"><span className="-ml-3"><IconButton icon="close" label="Close" onClick={() => { useUi.getState().set({ pick: null }); back(); }} /></span>Pick exact pickup</span>}>
      <StreetMap label="Map for choosing your pickup. The pin stays in the middle" camera={camera} show={[camera.at]} onMove={setCamera} min={11} className="absolute inset-0">
        {(_, v) => <span className="pointer-events-none absolute text-[#f59e0b] drop-shadow-[0_3px_3px_rgba(0,0,0,0.35)]" style={{ left: v.w / 2 - 24, top: v.h / 2 - 44 }}><Icon name="place" size={48} /></span>}
      </StreetMap>
      <div className="pointer-events-none relative mt-auto flex flex-col items-end">
        <button type="button" aria-label="Centre on my location" title="Centre on my location" className={cn(s.press, "pointer-events-auto mr-4 grid size-14 place-items-center rounded-[16px] bg-[#f59e0b] text-[#3e2723] shadow-[0_3px_8px_rgba(0,0,0,0.3)]")} onClick={() => setCamera({ at: deviceSpot(d, me), zoom: 16.5 })}><Icon name="myLocation" /></button>
        <div className="pointer-events-auto m-3 w-[calc(100%-24px)] rounded-[12px] bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.26)]">
          <div className="flex items-center gap-2" aria-live="polite"><Icon name="placeOutlined" color={C.primary} /><div className="min-w-0">{ready ? <p className="truncate font-bold">{placeName(camera.at)}</p> : <p className="flex items-center gap-2 text-[13px] text-[#78716c]"><Spinner size={12} color={C.primary} />Resolving place name…</p>}<p className="text-[12px] text-[#78716c]">{camera.at[0].toFixed(5)}, {camera.at[1].toFixed(5)}</p></div></div>
          <p className="my-2.5 text-[12px] text-[#78716c]">Drag the map so the pin lands on your exact pickup spot. The driver will see this location on their map.</p>
          <Filled icon="check" onClick={confirm}>Confirm pickup here</Filled>
        </div>
      </div>
    </Page>
  );
}

export function ZonePicker() {
  const d = useData();
  const me = useMe();
  const { back, push } = useApp();
  const [chosen, setChosen] = useState(me.home);
  const done = () => { change((x) => ({ ...x, users: x.users.map((u) => (u.id === me.id ? { ...u, home: chosen } : u)) }), "Home pickup zone saved."); back(); };
  return (
    <Page back title="Pick a zone" actions={<Plain onClick={done}>Done</Plain>}>
      <div className="divide-y divide-[#f1e5c0]">
        <Tile icon="myLocation" iconColor={C.primary} title="Use my current location" sub="Opens the map at your location" onClick={() => { useUi.getState().set({ pick: { for: "home", at: deviceSpot(d, me) } }); push("/pickup/map"); }} />
        {zonesFor(d, me.id).map((z) => (
          <button key={z.id} type="button" role="checkbox" aria-checked={chosen === z.id} className={cn(s.press, "flex min-h-14 w-full items-center gap-4 py-2 pl-4 pr-6 text-left")} onClick={() => setChosen(z.id)}>
            <Icon name="placeOutlined" color={C.primary} /><span className="flex-1 text-[16px]">{z.name}</span>
            <span className={cn("grid size-[18px] place-items-center rounded-[2px] border-2", chosen === z.id ? "border-[#f59e0b] bg-[#f59e0b] text-white" : "border-[#504539]")}>{chosen === z.id && <Icon name="check" size={16} />}</span>
          </button>
        ))}
      </div>
    </Page>
  );
}
