import { AppError, run } from "../../../data/common";
import { isConnector } from "../../../model/admin/connectors";
import { checkProfile, keepChannel } from "./actions";

/** Discord, Discourse and Telegram. Nothing is verified with them, and the token is not kept. */
export const saveConnectorAction = (_brand: string, kind: string, name: string, f: { token: string; channelId: string; base: string; username: string }, id?: string) =>
  run(() => {
    if (!isConnector(kind)) throw new AppError("Unknown connector.");
    if (!f.token.trim() && !id) throw new AppError(kind === "discourse" ? "Enter the API key." : "Enter the bot token.");
    if (kind === "discourse" && !/^https?:\/\/\S+\.\S+/.test(f.base.trim())) throw new AppError("Enter the forum URL, starting with https://.");
    if (kind === "discord" && !f.channelId.trim()) throw new AppError("Enter the support channel id.");
    const config = kind === "discourse" ? { base: f.base.trim(), username: f.username.trim() } : kind === "discord" ? { channelId: f.channelId.trim(), channelName: "student-help" } : { bot: "riverside_help_bot" };
    return keepChannel({ id, kind, name, handle: kind === "discourse" ? f.base.trim().replace(/^https?:\/\//, "") : kind === "discord" ? "#student-help" : "@riverside_help_bot", config, secret: !!f.token });
  });
export const syncConnectorAction = (_brand: string, id: string) => run(() => ({ created: checkProfile(id), threaded: 0 }));
