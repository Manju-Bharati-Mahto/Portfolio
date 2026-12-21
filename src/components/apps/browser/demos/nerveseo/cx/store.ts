import { seedCore } from "@/lib/demos/nerveseo-cx-seed";
import type { CxCore } from "@/lib/demos/nerveseo-cx";
import { createDemo } from "../../session";
import { DEFAULT_PREFS, type UiPrefs } from "./model/ui/prefs-logic";
import { seedInbox, type InboxSlice } from "./slices/inbox";
import { seedListening, type ListeningSlice } from "./slices/listening";
import { seedPublish, type PublishSlice } from "./slices/publish";
import { seedReports, type ReportsSlice } from "./slices/reports";
import { seedSettings, type SettingsSlice } from "./slices/settings";
import { seedSocial, type SocialSlice } from "./slices/social";

export interface CxData extends CxCore {
  prefs: UiPrefs;
  theme: "light" | "dark";
  inbox: InboxSlice;
  listening: ListeningSlice;
  publish: PublishSlice;
  social: SocialSlice;
  reports: ReportsSlice;
  settings: SettingsSlice;
}

/** Everything this part of the demo remembers. Shared records are at the top level, each area's own in its slice. */
export const useCx = createDemo<CxData>(() => {
  const now = Date.now();
  const core = seedCore(now);
  return {
    ...core,
    prefs: DEFAULT_PREFS,
    theme: "light",
    inbox: seedInbox(core, now),
    listening: seedListening(core, now),
    publish: seedPublish(core, now),
    social: seedSocial(core, now),
    reports: seedReports(core, now),
    settings: seedSettings(core, now),
  };
});
