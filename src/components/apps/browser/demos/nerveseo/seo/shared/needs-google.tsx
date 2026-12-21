import { Database, Plug } from "lucide-react";
import { Link } from "../router";
import { buttonClass } from "../ui/button";
import { Card } from "../ui/card";

/** Shown next to a report that would say more with a linked Search Console property. */
export function NeedsGoogle({ projectId, title, shows, className }: { projectId: string; title: string; shows: string[]; className?: string }) {
  return (
    <Card className={className}>
      <div className="flex items-start gap-4 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--n-brand-soft) text-(--n-brand-ink)">
          <Plug className="h-5 w-5" />
        </span>
        <div className="w-full min-w-0 break-words">
          <h3 className="text-[16px] font-semibold text-(--n-text)">{title}</h3>
          <p className="mt-1 text-[14px] text-(--n-text-2)">Real clicks, queries, positions and organic sessions for the sites you own.</p>
          <ul className="mt-3 grid gap-1 text-[13.5px] text-(--n-text-2)">
            {shows.map((s) => (
              <li key={s} className="flex items-start gap-1.5">
                <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--n-text-3)" />
                {s}
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Link href={`/organic-traffic-insights?project=${projectId}`} className={buttonClass("secondary", "sm")}>
              How to connect
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
