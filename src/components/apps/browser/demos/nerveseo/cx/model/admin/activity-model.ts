export const ACTIVITY_CATEGORIES = [
  { id: "ticket", label: "Tickets" },
  { id: "access", label: "Sign-ins & passwords" },
  { id: "profile", label: "Profiles & tokens" },
  { id: "listening", label: "Listening topics" },
  { id: "team", label: "Users & roles" },
  { id: "status", label: "Agent status" },
  { id: "publishing", label: "Publishing" },
  { id: "settings", label: "Other settings" },
] as const;
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number]["id"];

const LABELS: Record<string, string> = {
  "channel.create": "Connected a profile", "channel.update": "Updated a profile", "channel.token": "Changed a profile's access token", "channel.delete": "Deleted a profile", "channel.pause": "Paused a profile", "channel.resume": "Resumed a profile",
  "google.connect": "Connected with Google", "google.disconnect": "Disconnected Google", "member.invite": "Invited a user", "member.add": "Added a user", "member.create": "Created a user", "member.remove": "Removed a user", "member.role": "Changed a user's role",
  "agent.status": "Changed status",
};
/** A readable sentence for an action. */
export function actionLabel(action: string) {
  if (LABELS[action]) return LABELS[action];
  const s = action.replace(/[._]/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
