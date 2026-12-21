import type { ReactNode } from "react";
import { BrandSwitcher } from "../brand-switcher";

export const cxHref = (path: string, brand: string, extra: Record<string, string | number | undefined> = {}) => {
  const p = new URLSearchParams({ brand });
  for (const [k, v] of Object.entries(extra)) if (v != null && v !== "") p.set(k, String(v));
  return `${path}${path.includes("?") ? "&" : "?"}${p.toString()}`;
};

export const ticketHref = (brand: string, ticketId: string) => cxHref("/cx/inbox", brand, { ticket: ticketId });

export function BrandMeta({ switcher, current, children }: { switcher: { id: string; name: string; domain: string }[]; current: string; children?: ReactNode }) {
  return (
    <>
      <BrandSwitcher brands={switcher} current={current} />
      {children}
    </>
  );
}

