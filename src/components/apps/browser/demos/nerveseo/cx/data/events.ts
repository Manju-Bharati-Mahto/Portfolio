import type { CxData } from "../store";
import { newId, nowIso } from "./common";

/** Adds a line to a ticket's history. */
export const logEvent = (d: CxData, ticket_id: string, actor: string, kind: string, detail: string): CxData => ({ ...d, events: [...d.events, { id: newId(), ticket_id, actor, kind, detail, created_at: nowIso() }] });
