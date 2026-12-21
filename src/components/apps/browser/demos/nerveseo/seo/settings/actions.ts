import { demos } from "@/config/demos";
import { AppError } from "@/lib/demos/nerveseo-format";
import { act, edit, now, useSeo } from "../store";

export const updateProfileAction = ({ name }: { name: string }) =>
  act(() => {
    if (!name.trim()) throw new AppError("Name is required");
    edit((d) => ({ ...d, displayName: name.trim() }));
  });

export const changePasswordAction = ({ current, next, confirm, signOutOthers }: { current: string; next: string; confirm: string; signOutOthers: boolean }) =>
  act(() => {
    const me = demos.nerveseo.accounts.find((a) => a.name === useSeo.getState().user) ?? demos.nerveseo.accounts.find((a) => a.start === "/dashboard");
    if (current !== me?.password) throw new AppError("Your current password is not correct.");
    if (next.length < 10) throw new AppError("Use at least 10 characters.");
    if (next !== confirm) throw new AppError("The passwords do not match.");
    const signedOut = signOutOthers ? now().otherSessions : 0;
    if (signedOut) edit((d) => ({ ...d, otherSessions: 0 }));
    return { signedOut };
  });

export const signOutOtherSessionsAction = () =>
  act(() => {
    const signedOut = now().otherSessions;
    edit((d) => ({ ...d, otherSessions: 0 }));
    return { signedOut };
  });

export const updateBudgetAction = ({ usd }: { usd: number }) =>
  act(() => {
    edit((d) => ({ ...d, budget: usd }));
    return { usd };
  });

export const deleteAccountAction = (_: { email: string; password: string }) =>
  act<void>(() => {
    throw new AppError("The demo account cannot be deleted. To start over, use Reset demo at the top of the window.");
  });
