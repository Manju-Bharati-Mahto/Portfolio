import { AlertTriangle, CheckCircle2, Info, OctagonAlert, SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-(--n-surface-3) text-(--n-text-3)">{icon ?? <SearchX className="h-5 w-5" />}</div>
      <h3 className="text-[16px] font-semibold text-(--n-text)">{title}</h3>
      {description && <p className="mt-1 max-w-md text-[14px] text-(--n-text-2)">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

type CalloutTone = "info" | "good" | "warning" | "critical";
const calloutStyles: Record<CalloutTone, { box: string; icon: ReactNode }> = {
  info: { box: "border-(--n-link)/25 bg-(--n-info-soft)", icon: <Info className="h-4 w-4 text-(--n-link)" /> },
  good: { box: "border-(--n-good)/30 bg-(--n-good-soft)", icon: <CheckCircle2 className="h-4 w-4 text-(--n-good-ink)" /> },
  warning: { box: "border-(--n-warning)/40 bg-(--n-warning-soft)", icon: <AlertTriangle className="h-4 w-4 text-(--n-warning-ink)" /> },
  critical: { box: "border-(--n-critical)/30 bg-(--n-critical-soft)", icon: <OctagonAlert className="h-4 w-4 text-(--n-critical-ink)" /> },
};
export function Callout({ tone = "info", title, children, className, action }: { tone?: CalloutTone; title?: ReactNode; children?: ReactNode; className?: string; action?: ReactNode }) {
  const s = calloutStyles[tone];
  return (
    <div className={cn("flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[14px]", s.box, className)}>
      <span className="mt-0.5 shrink-0">{s.icon}</span>
      <div className="min-w-0 flex-1 text-(--n-text-2)">
        {title && <div className="font-semibold text-(--n-text)">{title}</div>}
        {children}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-md", className)} aria-hidden />;
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cn("inline-block h-4 w-4 animate-spin rounded-full border-2 border-(--n-brand) border-r-transparent", className)} aria-label="Loading" />;
}
