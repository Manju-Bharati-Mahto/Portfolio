import { seedMain } from "@/lib/demos/nerve-main-seed";
import { createDemo, today } from "../../session";

/** Everything this part of the demo remembers. */
export const useMain = createDemo(() => seedMain(today()));

export function activeProfile({ data, user }: ReturnType<typeof useMain.getState>) {
  return data.users.find((person) => person.full_name === user);
}

export const main = () => useMain.getState().data;
export const edit = useMain.getState().change;
export const say = useMain.getState().say;
