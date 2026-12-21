import type { CxCore } from "@/lib/demos/nerveseo-cx";
import { seedSocialData, type SocialSlice } from "@/lib/demos/nerveseo-cx-social";

export type { SocialSlice };
export const seedSocial = (_core: CxCore, now: number): SocialSlice => seedSocialData(now);
