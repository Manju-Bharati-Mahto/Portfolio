import { seedDesign } from "@/lib/demos/nerve-dept-design-seed";
import type { DesignData } from "@/lib/demos/nerve-dept-design";
import { createDemo, today } from "../../../session";
import { say } from "../../main/store";

/** The Design team's records. The admin and the designer share them. */
export const useDesign = createDemo(() => seedDesign(today(), Date.now()));

export const records = () => useDesign.getState().data;
/** Messages go through the same place as the rest of Nerve, so there is only ever one on screen. */
export function change(edit: (data: DesignData) => DesignData, message?: string) {
  useDesign.getState().change(edit);
  if (message) say(message);
}
