import { create } from "zustand";
import type { UiPrefs } from "@/lib/demos/nerveseo-prefs-logic";
import { edit, useSeo } from "../store";

/** The accent being tried out in the colour dialog, before it is saved. */
const usePreview = create<{ color: string | null }>(() => ({ color: null }));
const previewAccent = (color: string | null) => usePreview.setState({ color });

async function update(patch: Partial<UiPrefs>) {
  edit((d) => ({ ...d, prefs: { ...d.prefs, ...patch } }));
  return true;
}

/** Display preferences. They last as long as the demo does: nothing is saved to the computer. */
export function useUiPrefs() {
  const prefs = useSeo((s) => s.data.prefs);
  const preview = usePreview((s) => s.color);
  return { prefs, update, accent: preview ?? prefs.colorTheme, previewAccent };
}
