import { FolderKanban } from "lucide-react";
import { Link } from "../router";
import type { ReactNode } from "react";
import { database } from "@/lib/demos/nerveseo-format";
import type { Project } from "@/lib/demos/nerveseo-projects";
import { DomainAvatar } from "../shared/badges";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/feedback";
import { NewProjectButton } from "./project-form";

export function ProjectGate({
  projects,
  basePath,
  title,
  description,
  status,
  keep,
}: {
  projects: Project[];
  basePath: string;
  title: string;
  description: string;
  status?: Record<string, ReactNode>;
  keep?: Record<string, string | undefined>;
}) {
  const extra = Object.entries(keep ?? {})
    .filter(([, v]) => v)
    .map(([k, v]) => `&${encodeURIComponent(k)}=${encodeURIComponent(v!)}`)
    .join("");
  const redirectTo = `${basePath}?project={id}${extra}`;
  if (!projects.length)
    return (
      <Card>
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title={`Create a project to use ${title}`}
          description={description}
          action={<NewProjectButton redirectTo={redirectTo} />}
        />
      </Card>
    );
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--n-border) px-4 py-3">
        <div>
          <h2 className="text-[15px] font-semibold">Choose a project</h2>
          <p className="text-[13.5px] text-(--n-text-3)">{description}</p>
        </div>
        <NewProjectButton redirectTo={redirectTo} variant="secondary" label="New project" />
      </div>
      <ul className="divide-y divide-(--n-border)">
        {projects.map((p) => (
          <li key={p.id}>
            <Link href={`${basePath}?project=${p.id}${extra}`} className="flex items-center gap-3 px-4 py-3 hover:bg-(--n-surface-2)">
              <DomainAvatar domain={p.domain} size={28} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-(--n-text)">{p.name}</div>
                <div className="truncate text-[13.5px] text-(--n-text-3)">
                  {p.domain} · {database(p.country).flag} {database(p.country).name} · {p.device}
                </div>
              </div>
              <div className="text-right text-[13.5px] text-(--n-text-2)">{status?.[p.id] ?? <span className="text-(--n-link)">Open →</span>}</div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
