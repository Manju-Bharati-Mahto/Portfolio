import { usePathname, useRouter, useSearchParams } from "../router";
import { type ReactNode, useCallback } from "react";
import { Drawer } from "../position-tracking/drawer";

export function UrlDrawer({ title, subtitle, children, param = "page", actions }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode; param?: string; actions?: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const close = useCallback(() => {
    const p = new URLSearchParams(search.toString());
    p.delete(param);
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  }, [router, pathname, search, param]);
  return (
    <Drawer open onClose={close} size="lg" title={<span className="break-all">{title}</span>} subtitle={subtitle && <div className="flex flex-wrap items-center gap-2 text-(--n-text-3)">{subtitle}</div>} actions={actions}>
      {children}
    </Drawer>
  );
}
