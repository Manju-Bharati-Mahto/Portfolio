"use client";

import { type ComponentPropsWithoutRef, createElement, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { Overlay } from "../shim/overlay";
import { FLOATING_STYLE } from "./floating";

/** A list or panel that floats next to its field, drawn above the page so nothing clips it. Pair it with useFloating. */
export function Float({ as = "div", ref, className, style, ...rest }: ComponentPropsWithoutRef<"div"> & { as?: "div" | "ul" | "span"; ref?: RefObject<HTMLDivElement | null> | RefObject<HTMLUListElement | null> | RefObject<HTMLSpanElement | null> }) {
  return <Overlay>{createElement(as, { ...rest, ref, "data-float": "", style: { ...FLOATING_STYLE, ...style }, className: cn("pointer-events-auto", className) })}</Overlay>;
}
