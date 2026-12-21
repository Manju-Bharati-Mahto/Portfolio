import { BarChart3, FolderKanban } from "lucide-react";
import { Link } from "../router";
import { Card, CardBody } from "../ui/card";

export function AccountSummary({ name, email, since, projects, reports }: { name: string; email: string; since: string; projects: number; reports: number }) {
  return (
    <Card className="h-fit">
      <CardBody className="pt-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-(--n-brand) text-[19px] font-semibold text-white uppercase">{(name || email)[0]}</span>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold text-(--n-text)">{name || "Your account"}</div>
            <div className="truncate text-[13.5px] text-(--n-text-3)">{email}</div>
          </div>
        </div>
        <dl className="mt-4 space-y-2 border-t border-(--n-border) pt-3 text-[13.5px]">
          <div className="flex justify-between">
            <dt className="text-(--n-text-3)">Member since</dt>
            <dd className="text-(--n-text)">{since}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-(--n-text-3)">Projects</dt>
            <dd>
              <Link href="/projects" className="inline-flex items-center gap-1 text-(--n-link) hover:underline">
                <FolderKanban className="h-3.5 w-3.5" /> {projects}
              </Link>
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-(--n-text-3)">Saved reports</dt>
            <dd>
              <Link href="/reports" className="inline-flex items-center gap-1 text-(--n-link) hover:underline">
                <BarChart3 className="h-3.5 w-3.5" /> {reports}
              </Link>
            </dd>
          </div>
        </dl>
      </CardBody>
    </Card>
  );
}
