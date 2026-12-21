import { Link } from "../router";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { InfoTip } from "./tooltip";

export function Card({ className, children, id }: { className?: string; children: ReactNode; id?: string }) {
  return (
    <section data-ui="card" id={id} className={cn("rounded-lg border border-(--n-border) bg-(--n-surface) shadow-(--n-shadow-sm)", className)}>
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  info,
  actions,
  className,
  href,
}: {
  title: ReactNode;
  description?: ReactNode;
  info?: string;
  actions?: ReactNode;
  className?: string;
  href?: string;
}) {
  return (
    <header data-ui="card-header" className={cn("flex items-start justify-between gap-3 px-4 pt-3.5 pb-2", className)}>
      <div className="min-w-0">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-(--n-text)">
          {href ? (
            <Link href={href} className="hover:text-(--n-link)">
              {title}
            </Link>
          ) : (
            title
          )}
          {info && <InfoTip text={info} />}
        </h2>
        {description && <p className="mt-0.5 text-[13.5px] text-(--n-text-3)">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div data-ui="card-body" className={cn("px-4 pb-4", className)}>{children}</div>;
}

export function CardFooter({ className, children }: { className?: string; children: ReactNode }) {
  return <footer className={cn("border-t border-(--n-border) px-4 py-2.5 text-[13.5px]", className)}>{children}</footer>;
}
