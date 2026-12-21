import { minutesAfter, type CxCore } from "@/lib/demos/nerveseo-cx";
import { DEFAULT_PREFS, DEFAULT_SETTINGS, type InboxPrefs, type InboxSettings } from "../model/inbox/model";
import type { TicketReview } from "../model/inbox/reviews-model";

export type Reminder = { id: string; ticket_id: string; remind_at: string; note: string; user_ids: string[]; created_by: string | null; created_by_name: string; fired_at: string | null };
export type SentEmail = { id: string; ticket_id: string; kind: string; to_addrs: string[]; cc_addrs: string[]; bcc_addrs: string[]; subject: string; body: string; attachments: { id?: string; name?: string; type?: string; size?: number; url?: string }[]; status: string; error: string | null; sent_by_name: string; created_at: string };

/** What only the ticket pages keep. */
export interface InboxSlice {
  /** "Automatic" in the profile menu, instead of a status the person picked */
  autoPresence: boolean;
  prefs: InboxPrefs;
  settings: InboxSettings;
  reminders: Reminder[];
  emails: SentEmail[];
  reviews: TicketReview[];
  /** Files picked on this computer. They stay in the browser's memory. */
  files: { id: string; name: string; type: string; size: number; url: string }[];
}

export function seedInbox(core: CxCore, now: number): InboxSlice {
  const open = core.tickets.filter((t) => t.status === "open" && t.assignee_id);
  const at = (minutes: number) => minutesAfter(new Date(now).toISOString(), minutes);
  const name = (id: string | null) => core.agents.find((a) => a.id === id)?.name ?? null;
  return {
    autoPresence: true,
    prefs: { ...DEFAULT_PREFS, viewConfigured: true },
    settings: DEFAULT_SETTINGS,
    reminders: open.slice(0, 2).map((t, i) => ({ id: `rm-${i + 1}`, ticket_id: t.id, remind_at: at(95 + i * 300), note: i ? "Check if the form went through" : "Ring back before the office closes", user_ids: [core.me], created_by: core.me, created_by_name: name(core.me) ?? "", fired_at: null })),
    emails: open.slice(2, 3).map((t) => ({ id: "em-1", ticket_id: t.id, kind: "escalate", to_addrs: ["warden@riverside.demo"], cc_addrs: [], bcc_addrs: [], subject: `[#${t.number}] ${t.subject}`, body: "Please look at this today and tell us what to say to the student.", attachments: [], status: "sent", error: null, sent_by_name: "Arjun Mehra", created_at: at(-190) })),
    reviews: core.tickets.filter((t) => t.review).map((t, i) => ({ id: `rv-${i + 1}`, ticket_id: t.id, agent_id: t.assignee_id, agent_name: name(t.assignee_id), reviewer_name: t.review!.by, rating: t.review!.score, verdict: "good" as TicketReview["verdict"], comment: t.review!.note, created_at: t.review!.at, updated_at: t.review!.at })),
    files: [],
  };
}
