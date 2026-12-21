import { seedFinclusion, type FinclusionData } from "@/lib/demos/finclusion";
import { createDemo, today } from "../session";

export const useFin = createDemo<FinclusionData>(() => seedFinclusion(today()));
/** Things the real app sends out or opens elsewhere. The demo says what would happen instead. */
export const pretend = (text: string) => useFin.getState().say(text);
