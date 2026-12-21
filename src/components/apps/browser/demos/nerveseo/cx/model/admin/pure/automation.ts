export type AutoField =
  | "channel" | "social_type" | "keyword" | "subject" | "intent" | "sentiment" | "language" | "email_domain"
  | "classification" | "field" | "length" | "business_hours" | "priority" | "severity" | "segment" | "contact_tag";
export type AutoOp = "is" | "is_not" | "contains" | "not_contains" | "eq" | "lt" | "gt" | "lte" | "gte" | "empty" | "not_empty";
export type AutoCondition = { field: AutoField; op: AutoOp; value: string; key?: string };
export type AutoActions = {
  assignee?: string | null;
  queue?: boolean;
  team?: string | null;
  priority?: "low" | "normal" | "high" | "urgent" | null;
  severity?: string | null;
  tags?: string[];
  classificationId?: string | null;
  fields?: Record<string, string>;
  reply?: string | null;
  note?: string | null;
  status?: string | null;
};
export type Automation = { id: string; name: string; trigger: "created" | "customer_reply"; social_type: string; position: number; active: boolean; stop: boolean; match: "all" | "any"; conditions: AutoCondition[]; actions: AutoActions };

export const TEXT_OPS: AutoOp[] = ["contains", "not_contains"];
export const SET_OPS: AutoOp[] = ["is", "is_not"];
export const NUM_OPS: AutoOp[] = ["eq", "lt", "gt", "lte", "gte"];
export const AUTO_FIELDS: { value: AutoField; label: string; ops: AutoOp[]; hint?: string }[] = [
  { value: "channel", label: "Channel", ops: SET_OPS },
  { value: "social_type", label: "Social type", ops: SET_OPS, hint: "public, private, custom" },
  { value: "keyword", label: "Subject or message", ops: TEXT_OPS },
  { value: "subject", label: "Subject", ops: TEXT_OPS },
  { value: "intent", label: "Intent", ops: SET_OPS },
  { value: "sentiment", label: "Sentiment", ops: SET_OPS },
  { value: "language", label: "Language", ops: SET_OPS },
  { value: "email_domain", label: "Sender email domain", ops: SET_OPS },
  { value: "classification", label: "Classification", ops: [...SET_OPS, "empty", "not_empty"] },
  { value: "field", label: "Additional / Custom info field", ops: [...SET_OPS, ...TEXT_OPS, "empty", "not_empty"] },
  { value: "length", label: "Message length (characters)", ops: NUM_OPS },
  { value: "business_hours", label: "Business hours", ops: ["is"], hint: "open or closed" },
  { value: "priority", label: "Priority", ops: SET_OPS },
  { value: "severity", label: "Severity", ops: [...SET_OPS, "empty"] },
  { value: "segment", label: "Customer segment", ops: [...SET_OPS, "empty"] },
  { value: "contact_tag", label: "Contact tag", ops: SET_OPS },
];
export const AUTO_OP_LABELS: Record<AutoOp, string> = {
  is: "is any of", is_not: "is none of", contains: "contains any of", not_contains: "contains none of",
  eq: "=", lt: "<", gt: ">", lte: "≤", gte: "≥", empty: "is empty", not_empty: "is set",
};

export function renderTemplate(body: string, v: { name?: string | null; ticket?: number; brand?: string; fields?: Record<string, unknown> }) {
  return body.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k: string) => {
    if (k === "name") return v.name || "there";
    if (k === "first_name") return (v.name || "there").split(/\s+/)[0];
    if (k === "ticket") return v.ticket != null ? `#${v.ticket}` : "";
    if (k === "brand") return v.brand ?? "";
    if (k.startsWith("field.")) { const x = v.fields?.[k.slice(6)]; return x == null ? "" : Array.isArray(x) ? x.join(", ") : String(x); }
    return "";
  });
}
