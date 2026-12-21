"use client";

import "@fontsource/orbitron/latin-800.css";
import type { ReactNode } from "react";
import { demos, type DemoAccount } from "@/config/demos";
import { demoPeople, firstName } from "@/lib/demos/curo";
import { cn } from "@/lib/cn";
import { DemoFrame, type AppProps, type DemoProps, type Theme } from "../kit";
import { Admin } from "./admin";
import { AppContext, travel } from "./app";
import { DirectChat, TripChat } from "./chat";
import { CreateRide } from "./create";
import s from "./curo.module.css";
import { Find } from "./find";
import { Home } from "./home";
import { Icon, type IconName } from "./icons";
import { Login, Wordmark } from "./login";
import { Notices, Policy, Rewards, Safety, Settings, Sos, Sustainability } from "./more";
import { Nearby } from "./nearby";
import { Phone, Stage } from "./phone";
import { MapPicker, ZonePicker } from "./places";
import { EditProfile, EditRole, EditVehicle, EditZones, Profile } from "./profile";
import { Requests, RideDetail } from "./ride";
import { MyRides } from "./rides";
import { useCuro, useUi } from "./store";
import { Trip } from "./trip";

const theme: Theme = { accent: "#f59e0b", onAccent: "#3e2723", soft: "#fff4d6", page: "#fffbeb", surface: "#ffffff", ink: "#3e2723", muted: "#6f655f", line: "#eddfb4", nav: "#ffffff", navInk: "#6f655f", navOn: "#fff4d6", navOnInk: "#4a2c0f", radius: "12px" };

const tabs: { to: string; label: string; icon: IconName; on: IconName; page: () => ReactNode }[] = [
  { to: "/home", label: "Home", icon: "homeOutlined", on: "home", page: () => <Home /> },
  { to: "/search", label: "Find", icon: "search", on: "search", page: () => <Find /> },
  { to: "/nearby", label: "Nearby", icon: "mapOutlined", on: "map", page: () => <Nearby /> },
  { to: "/rides", label: "My rides", icon: "carOutlined", on: "car", page: () => <MyRides /> },
  { to: "/profile", label: "Profile", icon: "personOutlined", on: "person", page: () => <Profile /> },
];
const pages: [RegExp, (id: string) => ReactNode][] = [
  [/^\/rides\/create$/, () => <CreateRide />],
  [/^\/rides\/edit\/([^/]+)$/, (id) => <CreateRide id={id} />],
  [/^\/rides\/([^/]+)$/, (id) => <RideDetail id={id} />],
  [/^\/trip\/([^/]+)\/chat$/, (id) => <TripChat id={id} />],
  [/^\/trip\/([^/]+)$/, (id) => <Trip id={id} />],
  [/^\/chat\/dm\/([^/]+)$/, (id) => <DirectChat id={id} />],
  [/^\/bookings\/requests$/, () => <Requests />],
  [/^\/notifications$/, () => <Notices />],
  [/^\/zones\/pick$/, () => <ZonePicker />],
  [/^\/pickup\/map$/, () => <MapPicker />],
  [/^\/safety$/, () => <Safety />],
  [/^\/sos$/, () => <Sos />],
  [/^\/settings$/, () => <Settings />],
  [/^\/settings\/cancellation$/, () => <Policy />],
  [/^\/sustainability$/, () => <Sustainability />],
  [/^\/rewards$/, () => <Rewards />],
  [/^\/admin$/, () => <Admin />],
  [/^\/onboarding\/profile$/, () => <EditProfile />],
  [/^\/onboarding\/role$/, () => <EditRole />],
  [/^\/onboarding\/vehicle$/, () => <EditVehicle />],
  [/^\/onboarding\/zones$/, () => <EditZones />],
];

function Curo({ account, signOut, path, go }: AppProps) {
  const clean = path.split(/[?#]/)[0].replace(/(.)\/+$/, "$1");
  const move = travel(clean, go);
  const hit = pages.map(([match, page]) => ({ found: match.exec(clean), page })).find((p) => p.found);
  // An address the app doesn't know opens Home
  const tab = hit ? null : (tabs.find((t) => t.to === clean) ?? tabs[0]);
  const leave = () => { useUi.getState().reset(); signOut(); };
  const others: DemoAccount[] = demos.curo.accounts.filter((a) => a.name !== account.name);
  const swap = (other: DemoAccount) => { useUi.getState().reset(); useCuro.getState().signIn(other.name); go(other.start); };
  return (
    <AppContext.Provider value={{ me: demoPeople[account.name], path: clean, ...move, signOut: leave, layer: null }}>
      <Stage
        side={
          <div className="w-[230px] text-[13px] leading-relaxed text-[#57493f]">
            <p className="mb-3 text-[#3e2723]"><Wordmark size={24} /></p>
            <p>Signed in as <b>{account.name}</b>, the {account.role.toLowerCase()}.</p>
            <p className="mt-2">{account.role === "Transport admin" ? "See where staff live, who has strikes, and send an announcement to everyone." : account.role === "Driver" ? "Accept seat requests, offer rides and run a trip from Live trip view." : "Find a ride, ask for a seat, then follow the trip live."}</p>
            {others.map((other) => <button key={other.name} type="button" className={cn(s.press, "mt-3 w-full px-3 min-h-10 rounded-[12px] border border-[#4a2c0f] bg-white font-semibold text-[#4a2c0f]")} onClick={() => swap(other)}>Switch to {firstName(other.name)}, the {other.role.toLowerCase()}</button>)}
            <p className="mt-2 text-[12px]">All three logins see the same rides.</p>
          </div>
        }
      >
        <Phone lift={tab ? 64 : 0}>
          <div className="flex h-full flex-col">
            <div key={account.name + clean} className="min-h-0 flex-1">{hit ? hit.page(hit.found![1]) : tab!.page()}</div>
            {tab && (
              <nav aria-label="App" className="flex h-16 shrink-0 bg-white text-[#504539]">
                {tabs.map((t) => {
                  const on = t === tab;
                  return (
                    <button key={t.to} type="button" aria-current={on ? "page" : undefined} className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5" onClick={() => move.tab(t.to)}>
                      <span className={cn("grid h-8 w-16 max-w-full place-items-center rounded-full transition-colors", on ? "bg-[#f59e0b]/12 text-[#4a2c0f]" : "group-hover:bg-[#1d1b20]/6")}><Icon name={on ? t.on : t.icon} /></span>
                      <span className={cn("text-[12px] font-medium leading-4 tracking-[0.5px]", on && "text-[#1d1b20]")}>{t.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
        </Phone>
      </Stage>
    </AppContext.Provider>
  );
}

export default function CuroDemo(props: DemoProps) {
  return (
    <DemoFrame demo="curo" use={useCuro} also={[useUi]} theme={theme} ownToasts {...props} login={(form) => <Login form={form} />}>
      {(account, signOut) => <Curo account={account} signOut={signOut} {...props} />}
    </DemoFrame>
  );
}
