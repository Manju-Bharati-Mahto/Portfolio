import { Link } from "../router";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "link";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 select-none";
const variants: Record<Variant, string> = {
  primary: "bg-(--n-brand) text-white hover:bg-(--n-brand-hover) shadow-(--n-shadow-sm)",
  secondary: "bg-(--n-surface) text-(--n-text) border border-(--n-border-strong) hover:bg-(--n-surface-3) shadow-(--n-shadow-sm)",
  ghost: "text-(--n-text-2) hover:bg-(--n-surface-3) hover:text-(--n-text)",
  danger: "bg-(--n-critical) text-white hover:opacity-90",
  link: "text-(--n-link) hover:underline px-0 h-auto",
};
const sizes: Record<Size, string> = {
  sm: "h-7 px-2.5 text-[13.5px]",
  md: "h-8.5 px-3.5 text-[14px]",
  lg: "h-10 px-5 text-sm",
  icon: "h-8 w-8",
};

/** For a button with a long name: on a narrow window the name goes on two lines instead of off the edge */
export const LONG_NAME = "@max-2xl:h-auto @max-2xl:max-w-full @max-2xl:py-1.5 @max-2xl:whitespace-normal";

export function buttonClass(variant: Variant = "secondary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], variant === "link" ? "" : sizes[size], className);
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  loading,
  disabled,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button {...props} data-ui="button" data-variant={variant} data-size={size} className={buttonClass(variant, size, className)} disabled={loading || disabled} aria-busy={loading || undefined}>
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "secondary",
  size = "md",
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string; variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link data-ui="button" data-variant={variant} data-size={size} href={href} prefetch={href.includes("?") ? false : undefined} className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
