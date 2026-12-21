import { channelInfo } from "../channels";
import { mediaLabel } from "../ops/model";
import { buildXlsx } from "../../base/xlsx";
import { applyFilters, loadConversationsRaw, loadTicketRows, mediaOptions, messagesByTicket, profileNames, type ReportCtx } from "./data";
import { sentimentView, shareOfVoiceView } from "./listening";
import type { Msg } from "./model";
import {
  coverSheet, ONE_CLICK_REPORTS, prefixed, sentimentSheets, sovSheets, ticketingSheets, ticketingSummary, uniqueSheetNames, workbookName,
  type OneClickChoice, type OneClickReport, type Sheet,
} from "./one-click-model";

export function ticketRows(ctx: ReportCtx) {
  return applyFilters(ctx, loadTicketRows(ctx, ctx.filters.range));
}

export function ticketingView(ctx: ReportCtx) {
  const rows = ticketRows(ctx);
  const ids = new Set(rows.map((r) => r.ticketId));
  const messages: Msg[] = [...messagesByTicket(ctx.d)].filter(([id]) => ids.has(id)).flatMap(([, list]) => list.filter((m) => m.direction !== "note"));
  const names = profileNames(ctx.d);
  const reopen = new Map(ctx.d.tickets.map((x) => [x.id, x.reopens]));
  const profileName = (id: string) => names.get(id) ?? (id.startsWith("kind:") ? (channelInfo(id.slice(5))?.name ?? id.slice(5)) : id === "unknown" ? "Unknown profile" : "Removed channel");
  return ticketingSummary(rows, messages, reopen, ctx.filters.range, ctx.filters.interval, profileName);
}

export function oneClickPreview(ctx: ReportCtx) {
  const raw = loadConversationsRaw(ctx, ctx.filters.range);
  const tickets = ticketRows(ctx);
  return { conversations: applyFilters(ctx, raw).length, tickets: tickets.length, mediaOptions: mediaOptions(raw, ctx.filters.range) };
}

function sheetsFor(ctx: ReportCtx, report: OneClickReport): { sheets: Sheet[]; empty: boolean } {
  const interval = ctx.filters.interval;
  if (report === "sov") {
    const v = shareOfVoiceView(ctx, {});
    return { sheets: sovSheets(v, interval), empty: v.empty };
  }
  if (report === "sentiment") {
    const v = sentimentView(ctx, {});
    return { sheets: sentimentSheets(v, interval), empty: v.empty };
  }
  const v = ticketingView(ctx);
  return { sheets: ticketingSheets(v, interval), empty: v.total === 0 };
}

export function buildOneClick(ctx: ReportCtx, choice: OneClickChoice, now = new Date()) {
  const reports = choice === "all" ? ONE_CLICK_REPORTS : ONE_CLICK_REPORTS.filter((r) => r.id === choice);
  const parts = reports.map((r) => sheetsFor(ctx, r.id));
  const label = choice === "all" ? "All reports" : reports[0].label;
  const empty = parts.every((p) => p.empty);
  const cover = coverSheet({
    report: choice === "all" ? `${label} (${reports.map((r) => r.label).join(", ")})` : label,
    brand: ctx.brandName,
    range: ctx.filters.range,
    scope: ctx.scope.isDefault ? `All of ${ctx.brandName}` : ctx.scope.label,
    media: ctx.filters.media.map(mediaLabel),
    basis: ctx.filters.basis,
    interval: ctx.filters.interval,
    generatedAt: now,
  });
  const body = choice === "all" ? parts.flatMap((p, i) => prefixed(reports[i].prefix, p.sheets)) : parts[0].sheets;
  const sheets = uniqueSheetNames([cover, ...body]);
  return {
    empty,
    name: workbookName(ctx.brandName, label, ctx.filters.range),
    sheets: sheets.map((s) => s.name),
    data: buildXlsx(sheets),
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
}
