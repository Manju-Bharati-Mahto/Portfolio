import { seedAdmin, type AdminData } from "@/lib/demos/nerve-media-admin";
import { seedCasting, type CastingData } from "@/lib/demos/nerve-media-casting";
import { seedCreator, type CreatorData } from "@/lib/demos/nerve-media-creator";
import { seedGear, type GearData } from "@/lib/demos/nerve-media-gear";
import { seedIntake, type IntakeData } from "@/lib/demos/nerve-media-intake";
import { seedCore } from "@/lib/demos/nerve-media-seed";
import { seedSmc, type SmcData } from "@/lib/demos/nerve-media-smc";
import type { MediaCore } from "@/lib/demos/nerve-media-types";
import { createDemo, today } from "../../session";

/** The whole workspace. Each big module keeps its own part, so it can be read and changed on its own. */
export interface MediaData extends MediaCore {
  creator: CreatorData;
  casting: CastingData;
  smc: SmcData;
  intake: IntakeData;
  gearing: GearData;
  admin: AdminData;
}
export const useMedia = createDemo<MediaData>(() => {
  const day = today();
  return { ...seedCore(day), creator: seedCreator(day), casting: seedCasting(day), smc: seedSmc(day), intake: seedIntake(day), gearing: seedGear(day), admin: seedAdmin(day) };
});
