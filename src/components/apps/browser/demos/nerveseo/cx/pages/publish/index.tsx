"use client";

import { usePathname } from "../../shim/nav";
import AbTestPage from "../ab-testing/id-id/page";
import AbTestingPage from "../ab-testing/page";
import ComposePage from "../compose/page";
import AssetsPage from "../publishing/assets/page";
import CalendarPage from "../publishing/calendar/page";
import PostPage from "../publishing/id-id/page";
import PublishingPage from "../publishing/page";

/** Compose, posts, links, campaigns and channels, the calendar, the asset library, one post, and A/B tests. */
export default function PublishPages() {
  const [, , area, id] = usePathname().split("/");
  if (area === "compose") return <ComposePage />;
  if (area === "ab-testing") return id ? <AbTestPage key={id} id={id} /> : <AbTestingPage />;
  if (id === "calendar") return <CalendarPage />;
  if (id === "assets") return <AssetsPage />;
  return id ? <PostPage key={id} id={id} /> : <PublishingPage />;
}
