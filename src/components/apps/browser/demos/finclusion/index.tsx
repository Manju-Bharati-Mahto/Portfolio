"use client";

import "@fontsource-variable/league-spartan/wght.css";
import { useEffect, type CSSProperties, type ReactNode } from "react";
import { useSize } from "@/lib/useSize";
import { DemoFrame, type DemoProps, type Theme } from "../kit";
import { Dashboard } from "./Dashboard";
import { Login } from "./Login";
import { useFin } from "./store";
import s from "./finclusion.module.css";

const theme: Theme = { accent: "#00BF63", onAccent: "#000", soft: "#222", page: "#000", surface: "#111", ink: "#fff", muted: "#aaa", line: "#333", nav: "#111", navInk: "#fff", navOn: "#222", navOnInk: "#00BF63", radius: "6px", dark: true };

/**
 * The real dashboard is drawn for a full desktop screen. In a narrower window the
 * whole page is scaled down together, so it keeps its layout. Phones get a stack.
 */
const DRAWN_FOR = 1560;
function Screen({ children }: { children: ReactNode }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const phone = !size || size.w < 768;
  const zoom = phone ? 1 : Math.min(1, size.w / DRAWN_FOR);
  const height = (size?.h ?? 600) / zoom;
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
      {size && <div className={s.root} style={{ zoom, width: size.w / zoom, height, "--rem": phone ? "16px" : "20.8px", "--vh": `${Math.max(height, 940) / 100}px` } as CSSProperties}>{children}</div>}
    </div>
  );
}

function App({ path, go, signOut }: DemoProps & { signOut: () => void }) {
  // The real app has one page, so every other address leads to it
  useEffect(() => {
    if (path !== "/dashboard") go("/dashboard", true);
  }, [path, go]);
  return <Dashboard signOut={signOut} />;
}

export default function Finclusion(props: DemoProps) {
  return (
    <DemoFrame demo="finclusion" use={useFin} theme={theme} {...props} login={(form) => <Screen><Login form={form} /></Screen>}>
      {(_, signOut) => <Screen><App {...props} signOut={signOut} /></Screen>}
    </DemoFrame>
  );
}
