import type { CxData } from "../../store";
import { profileHandle } from "./pure/settings";

/** A connected channel with what its card and its edit form show. */
export type ChannelRow = { id: string; project_id: string; kind: string; name: string; config: Record<string, unknown>; status: "active" | "paused" | "error"; last_error: string | null; last_synced_at: string | null; created_at: string; has_secret: boolean; tickets: number; open: number };
export type Profile = Omit<ChannelRow, "project_id"> & { handle: string; avatar: string | null; color: string; creator: string | null };

export function listProfiles(d: CxData): Profile[] {
  return d.channels.map((c) => {
    const extra = d.settings.profiles[c.id], mine = d.tickets.filter((t) => t.channel_id === c.id);
    const base = c.kind === "email" ? { user: c.handle, fromAddress: c.handle, fromName: d.brand.name, imapHost: "imap.riverside.demo", imapPort: 993, smtpHost: "smtp.riverside.demo", smtpPort: 465, mailbox: "INBOX", lastCheck: extra?.last_synced_at, imported: mine.length } : { accountId: c.handle };
    const config: Record<string, unknown> = { ...base, ...extra?.config };
    return {
      id: c.id, kind: c.kind, name: c.name, status: c.status, created_at: c.created_at, color: c.color, config, avatar: null,
      handle: profileHandle(c.kind, config) || c.handle, last_error: extra?.last_error ?? null, last_synced_at: extra?.last_synced_at ?? null, has_secret: extra?.has_secret ?? false,
      creator: d.agents.find((a) => a.id === c.created_by)?.name ?? c.created_by, tickets: mine.length, open: mine.filter((t) => !["solved", "closed"].includes(t.status)).length,
    };
  });
}
