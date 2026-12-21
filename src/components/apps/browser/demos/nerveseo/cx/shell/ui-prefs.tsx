"use client";

import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";
import type { UiPrefs } from "../model/ui/prefs-logic";
import { useCx } from "../store";

interface Preview {
  preview: string | null;
  previewAccent: (color: string | null) => void;
}
const PreviewContext = createContext<Preview>({ preview: null, previewAccent: () => {} });
/** Holds the colour being tried out in the picker, before it is applied. */
export function UiPrefsProvider({ children }: { children: ReactNode }) {
  const [preview, previewAccent] = useState<string | null>(null);
  const value = useMemo(() => ({ preview, previewAccent }), [preview]);
  return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>;
}

export function useUiPrefs() {
  const prefs = useCx((s) => s.data.prefs);
  const { preview, previewAccent } = useContext(PreviewContext);
  const update = useCallback(async (patch: Partial<UiPrefs>) => {
    useCx.getState().change((d) => ({ ...d, prefs: { ...d.prefs, ...patch } }));
    return true;
  }, []);
  return { prefs, update, accent: preview ?? prefs.colorTheme, previewAccent };
}
