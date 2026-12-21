import { seedBranding } from "@/lib/demos/nerve-dept-branding-seed";
import type { BrandingData } from "@/lib/demos/nerve-dept-branding-types";
import { createDemo } from "../../../session";
import { say } from "../../main/store";

/** Everything the branding department remembers, shared by the admin and the member. */
export const useBranding = createDemo(() => seedBranding(new Date()));
export const branding = () => useBranding.getState().data;

/** Makes a change and says so, or says why it could not be made. Answers whether it worked. */
export function act(edit: (d: BrandingData, now: Date) => BrandingData, message?: string): boolean {
  try {
    const after = edit(branding(), new Date());
    useBranding.setState({ data: after });
    if (message) say(message);
    return true;
  } catch (e) {
    say(e instanceof Error ? e.message : "That did not work.", true);
    return false;
  }
}
