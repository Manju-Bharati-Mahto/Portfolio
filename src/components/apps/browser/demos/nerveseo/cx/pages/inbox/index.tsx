"use client";

import { InboxView } from "../../parts/inbox/inbox-view";
import { Redirect, usePathname } from "../../shim/nav";
import AskPage from "../ask/page";
import BookmarksPage from "../bookmarks/page";
import ContactPage from "../contacts/id-id/page";
import ContactsPage from "../contacts/page";
import KnowledgePage from "../knowledge/page";
import TasksPage from "../tasks/page";
import TicketPage from "../ticket/id-id/page";

/** Conversations, the queue, one ticket, bookmarks, tasks, contacts, the knowledge base and Ask AI. */
export default function InboxPages() {
  const [, , area, id] = usePathname().split("/");
  if (area === "inbox") return <InboxView key={id ?? "all"} queue={id === "queued"} />;
  if (area === "ticket" && id) return <TicketPage key={id} id={id} />;
  if (area === "contacts") return id ? <ContactPage key={id} id={id} /> : <ContactsPage />;
  if (area === "bookmarks") return <BookmarksPage />;
  if (area === "tasks") return <TasksPage />;
  if (area === "knowledge") return <KnowledgePage />;
  if (area === "ask") return <AskPage />;
  return <Redirect to="/cx/inbox" />;
}
