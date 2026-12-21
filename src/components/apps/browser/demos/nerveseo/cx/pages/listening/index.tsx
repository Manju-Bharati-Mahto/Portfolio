"use client";

import { Redirect, usePathname, useSearchParams } from "../../shim/nav";
import CommandPage from "../command/page";
import StreamsPage from "../command/streams/page";
import DebriefPage from "../crisis/debrief/page";
import CrisisPage from "../crisis/page";
import PlaybooksPage from "../crisis/playbooks/page";
import PlatformsPage from "./platforms/page";

/** Mentions per platform, crisis events with their playbooks and report, the live wall and the streams. */
export default function ListeningPages() {
  const [, , area, sub] = usePathname().split("/"), query = useSearchParams().toString();
  if (area === "command") return sub === "streams" ? <StreamsPage /> : <CommandPage />;
  if (area === "crisis") return sub === "playbooks" ? <PlaybooksPage /> : sub === "debrief" ? <DebriefPage /> : <CrisisPage />;
  // Listening opens the platforms page and keeps the filters it was given
  return sub === "platforms" ? <PlatformsPage /> : <Redirect to={`/cx/listening/platforms${query ? `?${query}` : ""}`} />;
}
