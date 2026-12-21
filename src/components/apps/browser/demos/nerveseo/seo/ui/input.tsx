import { cloneElement, isValidElement, useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const field =
  "w-full rounded-md border border-(--n-border-strong) bg-(--n-surface) px-2.5 text-[14px] text-(--n-text) placeholder:text-(--n-text-3) focus:border-(--n-brand) focus:ring-2 focus:ring-(--n-brand)/20 focus:outline-none disabled:opacity-60";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(field, "h-8.5 min-h-8.5", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(field, "min-h-24 py-2 leading-relaxed", className)} {...props} />;
}

const CHEVRON = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237a8494' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
  backgroundSize: "14px",
  backgroundPosition: "right 8px center",
  backgroundRepeat: "no-repeat",
};

export function Select({ className, children, style, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(field, "h-8.5 appearance-none pr-7", className)} style={{ ...CHEVRON, ...style }} {...props}>
      {children}
    </select>
  );
}

export function Label({ className, children, ...props }: ComponentProps<"label">) {
  return (
    <label className={cn("mb-1 block text-[13.5px] font-medium text-(--n-text-2)", className)} {...props}>
      {children}
    </label>
  );
}

export function Field({ label, hint, error, children, className, htmlFor }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode; className?: string; htmlFor?: string }) {
  const auto = useId();
  // The label has to name its field for screen readers, so a single input gets an id when it has none.
  const input = isValidElement<{ id?: string }>(children) && (children.type === Input || children.type === Textarea || children.type === Select) ? children : null;
  const id = htmlFor ?? (input ? (input.props.id ?? auto) : undefined);
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      {input && !input.props.id ? cloneElement(input, { id }) : children}
      {error ? <p className="mt-1 text-[13px] text-(--n-critical-ink)">{error}</p> : hint ? <p className="mt-1 text-[13px] text-(--n-text-3)">{hint}</p> : null}
    </div>
  );
}

export function Checkbox({ className, ...props }: ComponentProps<"input">) {
  return <input type="checkbox" className={cn("h-3.5 w-3.5 rounded border-(--n-border-strong) accent-[var(--n-brand)]", className)} {...props} />;
}
