import type { CxCore } from "@/lib/demos/nerveseo-cx";
import { CLASSES } from "@/lib/demos/nerveseo-cx-seed";
import type { FieldDef } from "../model/admin/pure/fields";
import { DEFAULT_NOTIFY } from "../model/ops/model";
import type { AgentQueueInfo, SettingsSlice, StatusLine } from "../slices/settings";
import { seedQuality } from "./settings-seed-quality";

const HOUR = 3_600_000;
const field = (order: number, id: string, label: string, type: FieldDef["type"], options: string[] = [], more: Partial<FieldDef> = {}): FieldDef => ({ id, key: id.replace(/-/g, "_"), label, scope: "ticket", group: "additional_info", type, options, required: false, validation: null, encrypted: false, hidden: false, order, ...more });

/** Everything the settings pages start with. People, addresses and numbers are made up. */
export function seedSettingsState(core: CxCore, now: number): SettingsSlice {
  const at = (hoursAgo: number) => new Date(now - hoursAgo * HOUR).toISOString();
  const days = (n: number) => at(n * 24);
  const ahead = (n: number) => at(-n * 24);
  const team = (description: string, age: number, start = "09:00", end = "18:00") => ({ description, created_at: days(age), timezone: core.brand.timezone, start, end });
  const info = (capacity: number | null, sinceHours: number, more: Partial<AgentQueueInfo> = {}): AgentQueueInfo => ({ capacity, officeStart: null, officeEnd: null, timezone: null, since: at(sinceHours), pausedBy: null, ...more });
  const line = (n: number, user: string, status: string, from: number, to: number | null, over = false): StatusLine => ({ id: `sl-${n}`, user, status, started_at: at(from), ended_at: to === null ? null : at(to), over_limit: over });

  return {
    classes: CLASSES,
    fields: [
      field(1, "programme", "Programme", "select", ["Design", "Engineering", "Nursing", "MBA", "Science", "Arts"]),
      field(2, "intake", "Intake", "select", ["January", "July"]),
      field(3, "application-no", "Application number", "text", [], { validation: { regex: "^RU-\\d{5}$" } }),
      field(4, "callback", "Call back on", "date"),
      field(5, "city", "City", "text", [], { scope: "contact", group: "custom_info" }),
      field(6, "severity", "Severity", "select", ["Sev 1", "Sev 2", "Sev 3"], { group: "system" }),
      field(7, "commenter_type", "Commenter type", "select", ["Student", "Parent", "Applicant", "Alumni"], { group: "system" }),
    ],
    quickActions: [
      { id: "qa-1", name: "Send to Admissions", description: "Tag it, raise the priority and mark it as work in progress", actions: { status: "wip", priority: "high", addTags: ["admissions"], classificationId: "cl-adm" }, uses: 14, position: 1 },
      { id: "qa-2", name: "Thank and close", description: "For praise that needs no answer", actions: { status: "closed", addTags: ["praise"] }, uses: 31, position: 2 },
      { id: "qa-3", name: "Fee query", description: "File under Fees and set a follow-up", actions: { status: "follow_up", addTags: ["fees"], classificationId: "cl-fee" }, uses: 9, position: 3 },
    ],
    queue: {
      enabled: true, paused: false, assignmentType: "equal", maxPerAgent: 10, cleanupMinutes: 60, resetOnStatus: true, resetAfterMinutes: 10, removeOn: ["solved", "closed", "ignored"], byTimezone: false, rrCursor: 0, pausedBy: null, pausedAt: null,
      segments: [{ id: "sg-1", name: "Applicants", weight: 80, match: [{ field: "contact_tag", values: ["applicant"] }] }, { id: "sg-2", name: "Parents", weight: 60, match: [{ field: "contact_tag", values: ["parent"] }] }],
    },
    sla: [
      { id: "tat-1", name: "Urgent on social", priority: "urgent", channels: ["instagram", "facebook", "x"], segment: null, team: null, first_response_minutes: 30, every_response_minutes: 60, resolution_minutes: 240, business_hours: false, start_from: "created", valid_from: null, valid_to: null, windows: [], active: true, position: 1 },
      { id: "tat-2", name: "Admissions weekdays", priority: null, channels: [], segment: null, team: "Admissions", first_response_minutes: 120, every_response_minutes: null, resolution_minutes: 1440, business_hours: true, start_from: "queued", valid_from: null, valid_to: null, windows: [{ start: "09:00", end: "18:00" }], active: true, position: 2 },
    ],
    admin: { piiMask: false, allowedDomains: [], statusRequiredWithReply: false, showQueueTimer: true, queueTimerMinutes: 15 },
    canned: [
      { id: "cn-hello", title: "Greeting", shortcut: "hello", body: "Hi {{first_name}}, thank you for writing to Riverside University. How can we help?", uses: 42 },
      { id: "cn-fees", title: "Fee instalments", shortcut: "fees", body: "Hi {{first_name}}, fees can be paid in two instalments. The first is due at admission and the second before the mid-term exams.", uses: 27 },
      { id: "cn-visit", title: "Campus visit", shortcut: "visit", body: "Hi {{first_name}}, campus tours run Monday to Saturday at 11 am and 3 pm. Which day suits you?", uses: 19 },
    ],

    group: { country: "IN", language: "en", logo: "", description: "Admissions, student life and campus news for Riverside University.", industry: "Education", supportEmail: "support@riverside.demo", createdAt: days(410), updatedAt: days(20) },
    roles: [
      { id: "ro-social", name: "Social agent", description: "Answers public comments and messages. No exports.", pages: ["page:inbox", "page:contacts", "page:knowledge", "page:listening"], actions: ["reply_public", "reply_private", "status:open", "status:wip", "status:follow_up", "status:closed", "assign", "quick_actions", "classify", "content_tags"], created_at: days(120) },
      { id: "ro-quality", name: "Quality reviewer", description: "Reads conversations and scores them.", pages: ["page:inbox", "page:quality", "page:surveys", "page:insights"], actions: ["reply_private", "export"], created_at: days(70) },
    ],
    roleOf: { "u-omar": "ro-social" },
    access: {},
    invites: [{ id: "iv-1", name: "Rhea Kapoor", email: "rhea@riverside.demo", role: "agent", customRoleId: null, team: "Admissions", createdBy: "u-sana", createdAt: days(2), expiresAt: ahead(5), tabs: null, items: null }],
    userGroups: [
      { id: "ug-1", name: "Admissions season desk", description: "Extra hands from January to March", memberIds: ["u-nisha", "u-leena"], creator: "Sana Qureshi", createdAt: days(80) },
      { id: "ug-2", name: "Weekend cover", description: "", memberIds: ["u-dev", "u-omar"], creator: "Arjun Mehra", createdAt: days(44) },
    ],
    ip: { enabled: false, cidrs: ["203.0.113.0/24"], updatedAt: days(30), updatedBy: "Sana Qureshi" },
    audit: [
      { id: "au-1", actor_id: "u-sana", actor_name: "Sana Qureshi", action: "role.assign", target: "Omar Sheikh", detail: "Social agent", created_at: days(6) },
      { id: "au-2", actor_id: "u-sana", actor_name: "Sana Qureshi", action: "role.update", target: "Quality reviewer", detail: "4 pages, 2 actions", created_at: days(12) },
      { id: "au-3", actor_id: "u-arjun", actor_name: "Arjun Mehra", action: "pii.reveal", target: "Ticket #1012", detail: "email", created_at: days(15) },
    ],
    teamInfo: {
      Admissions: team("Programmes, fees and application forms", 400),
      "Student services": team("Fees, results, documents and transport", 390),
      "Campus life": team("Hostels, food, clubs and events", 300, "10:00", "20:00"),
      Communications: team("Public posts, press and the main pages", 410),
    },
    hours: { timezone: core.brand.timezone, hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: day > 0, start: "09:00", end: day === 6 ? "14:00" : "18:00" })), holidays: [{ date: "2027-01-26", name: "Republic Day" }, { date: "2027-08-15", name: "Independence Day" }] },
    slaPolicies: [
      { priority: "urgent", first_response_minutes: 30, resolution_minutes: 240, business_hours: false },
      { priority: "high", first_response_minutes: 60, resolution_minutes: 480, business_hours: false },
      { priority: "normal", first_response_minutes: 240, resolution_minutes: 1440, business_hours: false },
      { priority: "low", first_response_minutes: 480, resolution_minutes: 2880, business_hours: false },
    ],
    escalations: [{ id: "es-1", name: "Urgent and late", match: "all", conditions: [{ field: "priority", op: "is", value: "urgent" }], prebreach: [15, 5], levels: [{ afterMinutes: 0, notifyUserIds: ["u-arjun"], emails: [], reassignTo: null, priority: null }, { afterMinutes: 60, notifyUserIds: ["u-sana"], emails: ["desk@riverside.demo"], reassignTo: "u-arjun", priority: "urgent" }], active: true }],
    statuses: [
      { id: "st-lunch", name: "Lunch", available: false, limit_minutes: 45, position: 1 },
      { id: "st-training", name: "Training", available: false, limit_minutes: 120, position: 2 },
    ],
    agentInfo: { "u-nisha": info(null, 3.2), "u-dev": info(8, 2.1), "u-leena": info(null, 0.9, { pausedBy: "Arjun Mehra" }), "u-omar": info(6, 14, { officeStart: "12:00", officeEnd: "20:00", timezone: "Asia/Kolkata" }), "u-sana": info(null, 4), "u-arjun": info(null, 3.6), "u-kavya": info(null, 30) },
    statusLog: [
      line(1, "u-leena", "Lunch", 0.9, null, true), line(2, "u-leena", "Available", 4.2, 0.9), line(3, "u-dev", "Available", 2.1, null), line(4, "u-dev", "Training", 3.4, 2.1), line(5, "u-nisha", "Available", 3.2, null),
      line(6, "u-arjun", "Available", 3.6, null), line(7, "u-sana", "Available", 4, null), line(8, "u-omar", "Offline", 14, null), line(9, "u-omar", "Available", 22, 14), line(10, "u-nisha", "Lunch", 26, 25.3), line(11, "u-dev", "Lunch", 27, 26.1),
    ],
    automations: [
      { id: "am-1", name: "Hostel water goes to Campus life", trigger: "created", social_type: "any", position: 1, active: true, stop: false, match: "any", conditions: [{ field: "keyword", op: "contains", value: "water, hot water, tap" }, { field: "classification", op: "is", value: "cl-hos" }], actions: { team: "Campus life", priority: "high", tags: ["hostel"] }, hits: 64, last_hit_at: at(5) },
      { id: "am-2", name: "Reply when we are closed", trigger: "created", social_type: "private", position: 2, active: true, stop: false, match: "all", conditions: [{ field: "business_hours", op: "is", value: "closed" }], actions: { reply: "Hi {{first_name}}, our desk opens at 9 am. We have your message and will answer first thing." }, hits: 118, last_hit_at: at(11) },
      { id: "am-3", name: "Reopen after a customer reply", trigger: "customer_reply", social_type: "any", position: 3, active: false, stop: true, match: "all", conditions: [{ field: "sentiment", op: "is", value: "negative" }], actions: { status: "open", note: "Customer wrote back and is unhappy." }, hits: 7, last_hit_at: days(9) },
    ],
    rules: [
      { id: "ru-1", kind: "route", name: "Admissions words", position: 1, active: true, match: "any", conditions: [{ field: "keyword", op: "contains", value: "admission, apply, eligibility" }, { field: "intent", op: "is", value: "admission" }], actions: { team: "Admissions", assignee: null, priority: null, tags: [] }, hits: 212, last_hit_at: at(2) },
      { id: "ru-2", kind: "route", name: "Unhappy on X", position: 2, active: true, match: "all", conditions: [{ field: "channel", op: "is", value: "x" }, { field: "sentiment", op: "is", value: "negative" }], actions: { team: "Communications", assignee: null, priority: "high", tags: [] }, hits: 38, last_hit_at: at(19) },
      { id: "ru-3", kind: "tag", name: "Scholarship tag", position: 3, active: true, match: "any", conditions: [{ field: "keyword", op: "contains", value: "scholarship, fee waiver" }], actions: { team: null, assignee: null, priority: null, tags: ["scholarship"] }, hits: 51, last_hit_at: at(30) },
    ],
    alerts: [
      { id: "al-1", name: "Angry posts about hostels", source: "mentions", filters: { keywords: ["hostel", "water"], exclude: [], channels: [], sentiments: ["negative"], priorities: [], minItems: 3 }, delivery: { inapp: true, emails: ["desk@riverside.demo"], bcc: [], slack: false, telegram: false }, format: "text", delay_minutes: 0, active_hours: null, active: true, checked_at: at(0.2), last_fired_at: at(7), fired: 9 },
      { id: "al-2", name: "Urgent tickets at night", source: "tickets", filters: { keywords: [], exclude: ["test"], channels: [], sentiments: [], priorities: ["urgent"], minItems: 1 }, delivery: { inapp: true, emails: [], bcc: [], slack: false, telegram: false }, format: "text", delay_minutes: 10, active_hours: { start: "20:00", end: "08:00", timezone: core.brand.timezone, days: [0, 1, 2, 3, 4, 5, 6] }, active: false, checked_at: at(12), last_fired_at: days(4), fired: 3 },
    ],
    integrations: { slack: { connected: false, channel: "" }, telegram: { connected: false, chatId: "", bot: "" } },
    alertLog: [
      { id: "ag-1", name: "Angry posts about hostels", channel: "in-app", items: 14, status: "sent", error: null, created_at: at(7) }, { id: "ag-2", name: "Angry posts about hostels", channel: "email", items: 14, status: "sent", error: null, created_at: at(7) },
      { id: "ag-3", name: "Urgent tickets at night", channel: "in-app", items: 2, status: "sent", error: null, created_at: days(4) }, { id: "ag-4", name: "Angry posts about hostels", channel: "email", items: 5, status: "failed", error: "The mailbox refused the message.", created_at: days(8) },
    ],
    tokens: [{ id: "tk-1", kind: "account", name: "Student portal", prefix: "cxa_demo…0001", user_name: null, last_used_at: at(3), revoked_at: null, created_at: days(60) }],
    webhooks: [{ id: "wh-1", name: "Student portal", url: "https://portal.riverside.demo/hooks/tickets", events: ["ticket.created", "ticket.updated"], active: true, failures: 0, last_status: 200, last_error: null, last_delivery_at: at(1), deactivated_at: null, created_at: days(60) }],
    deliveries: [
      { id: "dl-1", webhook_id: "wh-1", webhook: "Student portal", event: "ticket.created", status: "delivered", http_status: 200, attempts: 1, last_error: null, created_at: at(1) }, { id: "dl-2", webhook_id: "wh-1", webhook: "Student portal", event: "ticket.updated", status: "delivered", http_status: 200, attempts: 1, last_error: null, created_at: at(4) },
      { id: "dl-3", webhook_id: "wh-1", webhook: "Student portal", event: "ticket.updated", status: "failed", http_status: 503, attempts: 10, last_error: "Service unavailable", created_at: days(3) },
    ],
    externalApis: [{ id: "ex-1", name: "Student record", target: "contact", method: "GET", url: "https://portal.riverside.demo/students?email={{email}}", body: "", mapping: [{ label: "Programme", path: "student.programme" }, { label: "Year", path: "student.year" }], active: true, has_headers: true }],
    profiles: Object.fromEntries(core.channels.map((c, i) => [c.id, { config: { handle: c.handle }, has_secret: !["livechat", "webform"].includes(c.kind), last_error: null, last_synced_at: at(0.1 + i * 0.07) }])),
    google: [{ purpose: "youtube", email: "media@riverside.demo", account_id: "demo-channel-1", account_name: "Riverside Campus TV", avatar: "", last_error: null, connected_at: days(320) }],
    socialProfiles: [
      { id: "sp-4", network: "instagram", handle: "@northgateuni", name: "Northgate University", url: "https://instagram.example/northgateuni", relation: "competitor", color: "#d6409f", active: true, posts: 31, lastFetchedAt: at(6), lastError: null, creator: "Sana Qureshi", createdAt: days(180), followers: 42300 },
      { id: "sp-1", network: "youtube", handle: "@northgateuni", name: "Northgate University", url: "https://youtube.example/@northgateuni", relation: "competitor", color: "#eb6834", active: true, posts: 42, lastFetchedAt: at(6), lastError: null, creator: "Arjun Mehra", createdAt: days(200), followers: 18400 },
      { id: "sp-2", network: "mastodon", handle: "@lakeview@mastodon.example", name: "Lakeview Institute", url: "https://mastodon.example/@lakeview", relation: "competitor", color: "#8e4ec6", active: true, posts: 17, lastFetchedAt: at(6), lastError: null, creator: "Sana Qureshi", createdAt: days(150), followers: 2100 },
      { id: "sp-3", network: "reddit", handle: "r/campusstories", name: "Campus stories", url: "https://reddit.example/r/campusstories", relation: "other", color: "#f76b15", active: false, posts: 0, lastFetchedAt: null, lastError: "Reddit is not connected.", creator: "Sana Qureshi", createdAt: days(30), followers: 0 },
    ],
    linkedin: ["Neha Bhatt", "Vikram Rao", "", "Maya Iyer", "", "Brightline Labs"].map((name, i) => ({ urn: i === 5 ? "urn:li:organization:demo-6" : `urn:li:person:demo-${i + 1}`, name, notes: i === 0 ? "Alumni, batch of 2019" : "", tags: i === 0 ? ["alumni"] : [], seen: 7 - i, last_seen_at: at(6 + i * 20), kind: i === 5 ? "organization" as const : "person" as const, photo_url: "", profile_url: "", department: i === 3 ? "Placements" : "" })),
    keys: { GEMINI_API_KEY: "app", YOUTUBE_API_KEY: "app", SMTP_HOST: "server" },
    aiChoices: {},
    aiModels: {},
    ...seedQuality(core, now),
    coachingFlags: [],
    signature: { body: "Sana Qureshi\nCommunications, Riverside University", enabled: true },
    notify: { ...DEFAULT_NOTIFY },
    inboxPrefs: { soundNewTicket: true, soundNewMessage: false, enterToSend: false },
  };
}
