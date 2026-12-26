"use client";

import { portfolio } from "@/config/portfolio.data";
import { useBrief } from "@/store/useBrief";
import { useWindowStore } from "@/store/useWindowStore";
import { ExplorerLayout } from "./shared/ExplorerLayout";
import { Picture } from "./shared/Picture";
import { mediaUrl } from "@/store/useContent";

export default function ProjectsExplorer() {
  const open = useWindowStore.getState().open;
  return (
    <ExplorerLayout
      app="projects"
      crumbs={["Computer", "My Projects"]}
      openLabel="Open project"
      empty="This folder is empty."
      items={portfolio.projects.map((p) => ({
        id: p.id,
        name: p.name,
        type: p.year ? `Project, ${p.year}` : "Project",
        line: p.tagline,
        meta: p.stack.join(", "),
        thumb: (size) => <Picture src={mediaUrl(p.image)} size={size} fallback="project" />,
        onPick: () => useBrief.getState().show(p.id),
        onOpen: () => open("project", { param: p.id, title: p.name }),
      }))}
    />
  );
}
