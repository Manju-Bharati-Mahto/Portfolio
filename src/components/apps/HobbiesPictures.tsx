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
      crumbs={["Libraries", "Pictures", "Media"]}
      startView="icons"
      openLabel="Open"
      empty="This folder is empty."
      items={portfolio.hobbies.map((h) => ({
        id: h.id,
        name: h.name,
        type: h.blurb,
        line: h.blurb,
        thumb: (size) => <Picture src={h.image ?? (h.id === "me" ? portfolio.photosOfMe[0]?.src : undefined)} size={size} fallback="pictures" />,
        onOpen: () => {
          if (h.id === "me") return useWindowStore.getState().open("photos", { title: "Me - Windows Photo Viewer" });
          if (h.id === "books") return useWindowStore.getState().open("books");
          const message = h.id === "certifications"
            ? portfolio.certifications.map(c => `${c.title} — ${c.detail}`).join("\n\n")
            : h.blurb;
          openDialog("Media", { kind: "info", heading: h.name, message, buttons: [{ label: "OK" }] });
        },
      }))}
    />
  );
}
