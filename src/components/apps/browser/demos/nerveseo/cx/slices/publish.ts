import type { CxCore } from "@/lib/demos/nerveseo-cx";
import type { PublishSlice } from "@/lib/demos/nerveseo-cx-publish";
import { seedPublishing } from "@/lib/demos/nerveseo-cx-publish-seed";

export type { PublishSlice };
export const seedPublish = (_core: CxCore, now: number): PublishSlice => seedPublishing(now);
