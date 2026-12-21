import { cn } from "@/lib/cn";

export function Wordmark({ workspace, className }: { workspace?: "CX" | "SEO"; className?: string }) {
  return (
    <span className={cn("whitespace-nowrap text-[18px] tracking-[-0.045em] text-(--n-text)", className)}>
      <span className="font-extrabold">Nerve</span>{" "}<span className="font-medium">Signal</span>
      {workspace && <span className="ml-1 align-super text-[9px] font-semibold tracking-wider text-(--n-text-3)">{workspace}</span>}
    </span>
  );
}
