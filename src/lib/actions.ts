import { useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";
import { soundManager } from "./soundManager";

/** Opens a link in a new tab, or explains that it has not been set yet. */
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
  useWindowStore.getState().closeAll();
  useSystemStore.getState().powerDown(restart);
}
