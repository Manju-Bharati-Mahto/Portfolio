import { act, edit } from "../store";

export const setOnboardingHiddenAction = (hidden: boolean) => act(() => edit((d) => ({ ...d, onboardingHidden: hidden })));
