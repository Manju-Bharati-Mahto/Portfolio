"use client";

import { B, Kpi, Live, PageHero } from "../../ui";
import { Analytics } from "./analytics";
import { Assistant } from "./assistant";
import { creatorNav, currentCreatorPage } from "./nav";
import { useCreators } from "./parts";
import { Payouts } from "./payouts";
import { CreatorForm, Creators, Overview, TeamForm, Teams } from "./people";
import { Points } from "./points";
import { Recognition } from "./recognition";
import { EventForm, Events, Review, Tasks } from "./work";

const about: Record<string, string> = {
  assistant: "Ask about your creator work, and see what needs doing.", tasks: "Your assigned creator work, and what you have submitted.", analytics: "Your own submissions, approvals and points over time.", points: "Every point you have earned, and the entry that produced it.", payouts: "What your points were worth, and what is still owed.",
  teams: "The creator teams and who leads them.", review: "Submitted creator content awaiting a verdict.", creators: "The people on the network, their role, team and standing.", events: "Events, and the creator opportunities inside them.", recognition: "Achievements, Creator of the Cycle and the War Zone.",
};
const heroIcon: Record<string, string> = { payouts: "wallet" };
const pages: Record<string, () => React.ReactNode> = { overview: Overview, creators: Creators, teams: Teams, events: Events, tasks: Tasks, review: Review, points: Points, payouts: Payouts, recognition: Recognition, analytics: Analytics, assistant: Assistant };
/** The whole network as the people who run it see it. Each page has its own address under /media/creator. */
export default function CreatorPages({ path }: { path: string }) {
  const { c, modal } = useCreators(), it = currentCreatorPage(path), landing = it.key === creatorNav[0].items[0].key, Page = pages[it.key];
  const n = (s: string) => c.creators.filter((x) => x.status === s).length;
  return (
    <>
      <PageHero icon={heroIcon[it.key] ?? it.icon} group="Creator Network" title={landing ? "Creator Management" : it.label} tag={landing ? "Riverside’s creator workforce" : ""} live={<Live tone="info" still>Managing the network</Live>}
        sub={landing ? <>A Media Ops module. Directory, teams, work, points and money across the whole Creator Network: <b>{n("active")}</b> active of <b>{c.creators.length}</b> on the network.</> : about[it.key]}
        actions={<><B icon="plus" onClick={() => modal(<TeamForm />)}>Team</B><B icon="plus" onClick={() => modal(<EventForm />, "wide")}>Event</B><B cls="primary" icon="plus" onClick={() => modal(<CreatorForm />)}>Creator</B></>}
        kpis={landing ? [["Active", "active"], ["Inactive", "inactive"], ["Suspended", "suspended"], ["Archived", "archived"]].map(([l, key]) => <Kpi key={key} label={l} value={n(key)} tone={key === "suspended" && n(key) ? "alert" : ""} />) : []} />
      <Page />
    </>
  );
}
