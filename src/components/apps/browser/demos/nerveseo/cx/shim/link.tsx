"use client";

import type { ComponentProps, KeyboardEvent, MouseEvent } from "react";
import { useCx } from "../store";
import { isOutside, useRouter } from "./nav";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string; scroll?: boolean; replace?: boolean; prefetch?: boolean };

const outside = (href: string) =>
  href.startsWith("mailto:") ? "This opens your mail program. The demo sends nothing."
  : href.startsWith("tel:") ? "This starts a phone call. The demo calls nobody."
  : /^(blob|data):/.test(href) ? "This opens the file in a new tab. The demo keeps it on this page."
  : "This opens the original post on its network. The demo has no outside pages.";

/**
 * A link inside the demo. It has no real address on purpose: "open in new tab" would load a page
 * of the portfolio that does not exist.
 */
export default function Link({ href, scroll: _scroll, replace, prefetch: _prefetch, onClick, onKeyDown, target: _target, rel: _rel, ...rest }: Props) {
  const router = useRouter();
  const open = () => {
    if (isOutside(href)) useCx.getState().say(outside(href));
    else if (replace) router.replace(href);
    else router.push(href);
  };
  return (
    <a
      role="link"
      tabIndex={0}
      {...rest}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (!e.defaultPrevented) open();
      }}
      onKeyDown={(e: KeyboardEvent<HTMLAnchorElement>) => {
        onKeyDown?.(e);
        if (e.key !== "Enter" || e.defaultPrevented || e.target !== e.currentTarget) return;
        e.preventDefault();
        e.currentTarget.click();
      }}
    />
  );
}
