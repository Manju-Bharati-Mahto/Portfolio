import { useBrowser } from "@/store/useBrowser";
import { useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";
import { soundManager } from "./soundManager";

/** Opens an address in the desktop's own browser, maximized so a project gets the whole screen. */
export function browse(address: string) {
  useBrowser.getState().openTab(address);
  useWindowStore.getState().open("browser", { max: true });
}

/** Opens a link in the visitor's real browser, or explains that it has not been set yet. */
export function visit(label: string, url: string) {
  if (url) {
    soundManager.play("click");
    useSystemStore.getState().setFlyout(null);
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  useWindowStore.getState().openDialog(label, {
    kind: "error",
    heading: `Windows can't find "${label}".`,
    message: "This link hasn't been added yet. Please check back soon.",
    buttons: [{ label: "OK" }],
  });
}

export function confirmEmptyBin() {
  const { binEmpty, emptyBin } = useSystemStore.getState();
  if (binEmpty) return;
  useWindowStore.getState().openDialog("Delete Multiple Items", {
    kind: "question",
    heading: "Permanently delete these items?",
    message: "Everything in the Recycle Bin will be gone until you restart.",
    buttons: [{ label: "Yes", action: emptyBin }, { label: "No" }],
  });
}

export function shutDown(restart: boolean) {
  if (!restart && window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  useWindowStore.getState().closeAll();
  useSystemStore.getState().powerDown(restart);
  // Restart is a click too, so the chime can be cued for the coming logo reveal.
  if (restart) soundManager.cue("startup");
}
