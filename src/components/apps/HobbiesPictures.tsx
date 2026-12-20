"use client";

import { portfolio } from "@/config/portfolio.data";
import { useWindowStore } from "@/store/useWindowStore";
import { ExplorerLayout } from "./shared/ExplorerLayout";
import { Picture } from "./shared/Picture";

export default function HobbiesPictures() {
  const { openDialog } = useWindowStore.getState();
  return (
    <ExplorerLayout
      app="hobbies"
      crumbs={["Libraries", "Pictures", "Hobbies"]}
      startView="icons"
      openLabel="Tell me more"
      empty="This folder is empty."
      items={portfolio.hobbies.map((h) => ({
        id: h.id,
        name: h.name,
        type: h.blurb,
        line: h.blurb,
        thumb: (size) => <Picture src={h.image} size={size} fallback="pictures" />,
        onOpen: () => openDialog("Hobbies", { kind: "info", heading: h.name, message: h.blurb, buttons: [{ label: "Nice" }] }),
      }))}
    />
  );
}
