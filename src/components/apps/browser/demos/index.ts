import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { DemoId } from "@/config/demos";
import type { DemoProps } from "./kit";

/** Each demo is its own download, fetched when someone opens it. */
export const demoApps: Record<DemoId, LazyExoticComponent<ComponentType<DemoProps>>> = {
  nerve: lazy(() => import("./nerve")),
  nerveseo: lazy(() => import("./nerveseo")),
  curo: lazy(() => import("./curo")),
  finclusion: lazy(() => import("./finclusion")),
};
