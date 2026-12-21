export const CONNECTORS = [
  { kind: "discord", name: "Discord", api: "Discord bot (REST API)", costNote: "Free", setup: "Create an application at discord.com/developers → Bot → copy the token, enable Message Content intent, invite the bot to your server with Read/Send Messages, then paste the support channel id.", delay: "Polled every 5 minutes" },
  { kind: "discourse", name: "Discourse", api: "Discourse API", costNote: "Free", setup: "In your forum admin → API → New API key (user: a staff account, scope: read + write posts). Paste the forum URL, key and username.", delay: "Polled every 30 minutes" },
  { kind: "telegram", name: "Telegram", api: "Telegram Bot API", costNote: "Free", setup: "Message @BotFather → /newbot and paste the token. Customers message the bot; group messages arrive when the bot is added to the group with privacy mode off.", delay: "Polled every 5 minutes" },
] as const;
export type ConnectorKind = (typeof CONNECTORS)[number]["kind"];
export const isConnector = (k: string): k is ConnectorKind => CONNECTORS.some((c) => c.kind === k);

/** Channels that need a partner account or a paid plan. */
export const CONNECT_CARDS = [
  { kind: "threads", name: "Threads", api: "Threads API (Meta)", cost: "free-approval", costNote: "Free; Meta app review. Connect with a token in Publishing → Settings", env: [] },
  { kind: "tiktok", name: "TikTok", api: "TikTok Business / Content Posting API", cost: "free-approval", costNote: "Free; TikTok developer approval", env: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"] },
  { kind: "pinterest", name: "Pinterest", api: "Pinterest API v5", cost: "free-approval", costNote: "Free; app review for write access", env: ["PINTEREST_APP_ID", "PINTEREST_APP_SECRET"] },
  { kind: "line", name: "LINE Messenger", api: "LINE Messaging API", cost: "paid", costNote: "Free tier, then paid messages", env: ["LINE_CHANNEL_SECRET", "LINE_CHANNEL_ACCESS_TOKEN"] },
  { kind: "viber", name: "Viber", api: "Viber Business Messages", cost: "paid", costNote: "Paid; via a Viber partner", env: ["VIBER_AUTH_TOKEN"] },
  { kind: "gbp", name: "Google Business Profile", api: "Business Profile API (reviews, locations)", cost: "free-approval", costNote: "Free; Google access approval. Connect with a token in Publishing → Settings", env: [] },
  { kind: "telephony", name: "Calls (Twilio, Exotel…)", api: "Telephony provider webhooks + recordings", cost: "paid", costNote: "Paid per minute", env: ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN"] },
] as const;
