"use client";

import { Icon } from "@/components/os/Icons";
import { portfolio } from "@/config/portfolio.data";
import { confirmEmptyBin } from "@/lib/actions";
import { useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";
import { ExplorerLayout } from "./shared/ExplorerLayout";

export default function RecycleBin() {
  const empty = useSystemStore((s) => s.binEmpty);
  const { openDialog } = useWindowStore.getState();
  return (
    <ExplorerLayout
      app="recycle"
      crumbs={["Desktop", "Recycle Bin"]}
      openLabel="Properties"
      empty="The Recycle Bin is empty. Very tidy."
      actions={[{ label: "Empty the Recycle Bin", disabled: empty, run: confirmEmptyBin }]}
      items={(empty ? [] : portfolio.recycleBin).map((r) => ({
        id: r.id,
        name: r.name,
        type: "Deleted item",
        line: r.note,
        thumb: (size) => <Icon name={r.name.includes(".") ? "notepad" : "folder"} size={size} />,
        onOpen: () => openDialog(r.name, { kind: "info", heading: r.name, message: r.note, buttons: [{ label: "Leave it there" }] }),
      }))}
    />
  );
}
