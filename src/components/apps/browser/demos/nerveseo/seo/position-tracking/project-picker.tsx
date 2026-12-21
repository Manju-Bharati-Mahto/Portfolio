import { FolderKanban } from "lucide-react";
import { Link } from "../router";
import { database } from "@/lib/demos/nerveseo-format";
import { timeAgo } from "@/lib/demos/nerveseo-format";
import type { Project } from "@/lib/demos/nerveseo-projects";
import { DomainAvatar } from "../shared/badges";
import { NewProjectButton } from "../projects/project-form";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/feedback";

export function ProjectPicker({ projects, status, extra = "" }: { projects: Project[]; status: Map<string, { keywords: number; lastCheckAt: string | null }>; extra?: string }) {
  const redirectTo = `/position-tracking?project={id}${extra}`;
  if (!projects.length)
    return (
      <Card>
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="Create a project to track rankings"
          description="Position Tracking monitors daily Google rankings of a project's domain and its competitors."
          action={
            <div className="text-left">
              <NewProjectButton redirectTo={redirectTo} />
            </div>
          }
        />
      </Card>
    );
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--n-border) px-4 py-3">
        <div>
          <h2 className="text-[15px] font-semibold">Choose a project</h2>
          <p className="text-[13.5px] text-(--n-text-3)">Each project has one tracking campaign: keywords, competitors, device and location.</p>
        </div>
        <NewProjectButton redirectTo={redirectTo} variant="secondary" label="New project" />
      </div>
      <ul className="divide-y divide-(--n-border)">
        {projects.map((p) => {
          const s = status.get(p.id);
          return (
            <li key={p.id}>
              <Link href={`/position-tracking?project=${p.id}${extra}`} className="flex items-center gap-3 px-4 py-3 hover:bg-(--n-surface-2)">
                <DomainAvatar domain={p.domain} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-(--n-text)">{p.name}</div>
                  <div className="truncate text-[13.5px] text-(--n-text-3)">
                    {p.domain} · {database(p.country).flag} {database(p.country).name}
                  </div>
                </div>
                <div className="shrink-0 text-right text-[13.5px]">
                  {s ? (
                    <>
                      <Badge tone="good">{s.keywords.toLocaleString()} keywords</Badge>
                      <div className="mt-0.5 text-(--n-text-3)">{s.lastCheckAt ? `Updated ${timeAgo(s.lastCheckAt)}` : "First check pending"}</div>
                    </>
                  ) : (
                    <span className="text-(--n-link)">Set up tracking →</span>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
