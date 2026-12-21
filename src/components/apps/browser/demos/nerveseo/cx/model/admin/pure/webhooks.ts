export const WEBHOOK_EVENTS = [
  { key: "ticket.created", label: "Ticket created" },
  { key: "ticket.updated", label: "Ticket updated (status, assignee, priority, tags)" },
  { key: "ticket.classified", label: "Ticket classified / fields changed" },
  { key: "message.received", label: "Customer message received" },
  { key: "message.sent", label: "Agent reply sent" },
  { key: "note.added", label: "Internal note added" },
  { key: "sla.warning", label: "SLA pre-breach warning" },
  { key: "sla.breached", label: "SLA breached / escalated" },
  { key: "alert.fired", label: "Alert fired" },
] as const;

export const MAX_RETRIES = 10;

export function safeWebhookUrl(url: string) {
  let u: URL;
  try { u = new URL(url.trim()); } catch { return null; }
  if (!["https:", "http:"].includes(u.protocol)) return null;
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === "[::1]" || /^\[?f[cd]/.test(h)) return null;
  return u.toString();
}

/** Not a key. The demo has no API, so the value says what it is. */
export const newToken = (kind: "account" | "user", id: string) => `${kind === "account" ? "cxa" : "cxu"}_demo_not_a_real_key_${id.replace(/[^a-z0-9]/gi, "").slice(-4).padStart(4, "0")}`;
export const tokenPrefix = (t: string) => `${t.slice(0, 8)}…${t.slice(-4)}`;

export type ApiRoute = { method: "GET" | "POST"; path: string; name: string; description: string; write: boolean };
export const API_ROUTES: ApiRoute[] = [
  { method: "GET", path: "groups", name: "groups", description: "The account (brand) this token belongs to.", write: false },
  { method: "GET", path: "topics", name: "topics", description: "Listening topics.", write: false },
  { method: "GET", path: "profiles", name: "profiles", description: "Connected channel profiles.", write: false },
  { method: "GET", path: "clusters", name: "clusters", description: "Topic clusters (brand, competitor, campaign, industry).", write: false },
  { method: "GET", path: "messages", name: "messages", description: "Ticket messages. Query: since, until, channel, direction, limit (≤500).", write: false },
  { method: "GET", path: "social-messages", name: "socialMessages", description: "Listening mentions by platform. Query: platform, since, limit.", write: false },
  { method: "GET", path: "posts", name: "posts", description: "Public posts by platform (youtube, linkedin…). Query: platform, limit.", write: false },
  { method: "GET", path: "classifications", name: "classifications", description: "Classification tree with sentiment per level.", write: false },
  { method: "GET", path: "severities", name: "severities", description: "Severity picklist.", write: false },
  { method: "GET", path: "commenter-types", name: "commenterTypes", description: "Commenter type picklist.", write: false },
  { method: "GET", path: "commenter-levels", name: "commenterLevels", description: "Commenter level picklist.", write: false },
  { method: "GET", path: "conversation-types", name: "conversationTypes", description: "Conversation type picklist.", write: false },
  { method: "GET", path: "additional-info", name: "additionalInfo", description: "Additional Info and Custom Info field definitions.", write: false },
  { method: "GET", path: "tickets", name: "tickets", description: "Tickets. Query: status, since, updated_since, limit (≤500).", write: false },
  { method: "POST", path: "tickets", name: "createTicket", description: "Create a ticket (custom channel). Body: subject, body, channel, contact {name,email,phone}.", write: true },
  { method: "GET", path: "tickets/:id", name: "ticket", description: "One ticket with messages, classification and fields.", write: false },
  { method: "GET", path: "tickets/:id/activity", name: "activity", description: "Ticket activity log.", write: false },
  { method: "POST", path: "tickets/:id/notes", name: "note", description: "Add an internal note. Body: body, author (optional custom author name).", write: true },
  { method: "POST", path: "tickets/:id/actions", name: "actions", description: "Update status, priority, assignee (email or id), team, tags.", write: true },
  { method: "POST", path: "tickets/:id/classify", name: "classify", description: "Set classification. Body: classification_ids or path [\"L1\",\"L2\"].", write: true },
  { method: "POST", path: "tickets/:id/resolve", name: "resolve", description: "Resolve the ticket.", write: true },
  { method: "POST", path: "tickets/:id/severity", name: "severity", description: "Set severity. Body: severity.", write: true },
  { method: "POST", path: "tickets/:id/custom-info", name: "customInfo", description: "Set Additional / Custom Info fields. Body: values {key: value}.", write: true },
  { method: "GET", path: "contacts/social-profiles", name: "socialProfiles", description: "Social profiles and tickets of a contact. Query: email or phone.", write: false },
  { method: "GET", path: "queue/active-users", name: "activeUsers", description: "Agents in the queue with status, load, office hours.", write: false },
];
