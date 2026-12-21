"use client";

import type { ComponentProps } from "react";
import { useRouter } from "./nav";

/** A search or filter form that puts its fields in the address, as a plain GET form does. */
export function QueryForm({ action, onSubmit: _onSubmit, ...rest }: ComponentProps<"form"> & { action: string }) {
  const router = useRouter();
  return (
    <form
      {...rest}
      onSubmit={(e) => {
        e.preventDefault();
        const query = new URLSearchParams();
        for (const [k, v] of new FormData(e.currentTarget)) if (typeof v === "string" && v) query.append(k, v);
        router.push(`${action}${query.size ? `?${query}` : ""}`);
      }}
    />
  );
}
