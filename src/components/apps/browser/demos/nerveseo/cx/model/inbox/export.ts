import { downloadBlob, downloadCsv } from "../../base/csv";
import { buildXlsx } from "../../base/xlsx";
import { crmLabel, toPlainText } from "./model";
import type { TicketDetail, TicketListRow } from "./store";

const HEAD = ["Ticket", "Subject", "Status", "Priority", "Severity", "Channel", "Customer", "Email", "Assignee", "Team", "Sentiment", "Tags", "Created", "Updated", "Last message"];

/** Saves the tickets on screen as a file on the visitor's own computer. Returns how many went in. */
export function exportTickets(rows: TicketListRow[], format: "xlsx" | "csv") {
  const when = (v: string) => v.slice(0, 16).replace("T", " ");
  const table = [HEAD, ...rows.map((t) => [t.number, t.subject, crmLabel(t.crm_status), t.priority, t.severity ?? "", t.channel_kind, t.contact_name ?? "", t.contact_email ?? "", t.assignee_name ?? "", t.team ?? "", t.sentiment ?? "", t.tags.join(", "), when(t.created_at), when(t.updated_at), toPlainText(t.last_body ?? "")])];
  const name = `tickets-${new Date().toISOString().slice(0, 10)}`;
  if (format === "csv") downloadCsv(name, table);
  else downloadBlob(`${name}.xlsx`, new Blob([buildXlsx([{ name: "Tickets", rows: table }])], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  return rows.length;
}

/** The whole conversation as a file: plain text to read, or rows for a spreadsheet. */
export function saveTranscript(detail: TicketDetail, format: "txt" | "xlsx") {
  const t = detail.ticket, name = `ticket-${t.number}`;
  const who = (m: TicketDetail["messages"][number]) => (m.direction === "in" ? m.author_name : m.direction === "note" ? `${m.author_name} (internal note)` : `${m.author_name} (reply)`);
  if (format === "xlsx") {
    const rows = [["When", "Who", "Kind", "Message"], ...detail.messages.map((m) => [m.created_at.slice(0, 16).replace("T", " "), m.author_name, m.direction === "in" ? "Customer" : m.direction === "note" ? "Note" : "Reply", toPlainText(m.body)])];
    downloadBlob(`${name}.xlsx`, new Blob([buildXlsx([{ name: "Conversation", rows }])], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  } else {
    const text = [`Ticket #${t.number}: ${t.subject}`, `Customer: ${t.contact_name ?? "Unknown"}`, `Status: ${crmLabel(t.crm_status)}`, "", ...detail.messages.map((m) => `[${m.created_at.slice(0, 16).replace("T", " ")}] ${who(m)}\n${toPlainText(m.body)}\n`)].join("\n");
    downloadBlob(`${name}.txt`, new Blob([text], { type: "text/plain;charset=utf-8" }));
  }
}
