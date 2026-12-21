import { createContext, useContext, useMemo, type AnchorHTMLAttributes, type ReactNode, type Ref } from "react";
import { toast } from "./ui/toast";

/** Stand-ins for next/link and next/navigation. The address lives in the desktop browser, not in the real page. */
interface Place {
  user: { name: string; email: string };
  path: string;
  go: (path: string, replace?: boolean) => void;
}
const RouterContext = createContext<Place>({ user: { name: "", email: "" }, path: "/", go: () => {} });

export const RouterProvider = ({ user, path, go, children }: Place & { children: ReactNode }) => {
  const place = useMemo(() => ({ user, path, go }), [user, path, go]);
  return <RouterContext.Provider value={place}>{children}</RouterContext.Provider>;
};

/** What every page gets: the query as plain strings, and the parts of the address that name a record. */
export interface PageProps {
  sp: Record<string, string | undefined>;
  params: Record<string, string>;
}

const split = (path: string) => {
  const at = path.indexOf("?");
  return at < 0 ? { pathname: path, search: "" } : { pathname: path.slice(0, at), search: path.slice(at + 1) };
};

/** Who is signed in. */
export const useUser = () => useContext(RouterContext).user;
export const usePathname = () => split(useContext(RouterContext).path).pathname;

export function useSearchParams() {
  const { path } = useContext(RouterContext);
  return useMemo(() => new URLSearchParams(split(path).search), [path]);
}

export function useRouter() {
  const { path, go } = useContext(RouterContext);
  return useMemo(() => {
    const full = (href: string) => (href.startsWith("?") ? `${split(path).pathname}${href}` : href);
    return {
      push: (href: string, _options?: { scroll?: boolean }) => go(full(href)),
      replace: (href: string, _options?: { scroll?: boolean }) => go(full(href), true),
      /** The screen already follows the store, so there is nothing to fetch again. */
      refresh: () => {},
    };
  }, [path, go]);
}

/** A link inside the demo. Addresses on other sites are invented, so they only show a message. */
export function Link({ href, onClick, prefetch: _prefetch, scroll: _scroll, replace, target: _target, rel: _rel, ref, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean; scroll?: boolean; replace?: boolean; ref?: Ref<HTMLAnchorElement> }) {
  const router = useRouter();
  return (
    <a
      ref={ref}
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        e.preventDefault();
        if (href.startsWith("#")) document.getElementById(href.slice(1))?.scrollIntoView({ block: "start" });
        else if (href.startsWith("/api/")) void import("./downloads").then((m) => m.download(href));
        else if (/^[a-z]+:/i.test(href)) toast("This address is invented, so it opens nothing in the demo.", "info");
        else if (replace) router.replace(href);
        else router.push(href);
      }}
      {...rest}
    />
  );
}
