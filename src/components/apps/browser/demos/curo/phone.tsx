import { useContext, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AppContext } from "./app";
import s from "./curo.module.css";
import { Snacks } from "./ui";

/** The desk the phone lies on. With room to spare there is a note beside it. */
export const Stage = ({ children, side }: { children: ReactNode; side: ReactNode }) => (
  <div className="flex min-h-0 flex-1 items-center justify-center bg-[#e9dfc3] @xl:gap-10 @xl:px-4">
    {children}
    <div className={cn("hidden max-h-full shrink overflow-y-auto py-4 @3xl:block", s.row)}>{side}</div>
  </div>
);

/** The app fills the screen on a phone. In a wider window it sits in a drawn phone, as tall as the window allows. */
export function Phone({ children, lift }: { children: ReactNode; lift: number }) {
  const app = useContext(AppContext);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  return (
    <div className={cn(s.app, "relative h-full w-full min-w-0 overflow-hidden bg-[#fffbeb] @xl:h-[calc(100%-14px)] @xl:max-h-[820px] @xl:w-[400px] @xl:shrink-0 @xl:rounded-[34px] @xl:border-[7px] @xl:border-[#2b1a0d] @xl:shadow-[0_18px_40px_rgba(62,39,35,0.35)]")}>
      <AppContext.Provider value={app && { ...app, layer }}>{children}</AppContext.Provider>
      <Snacks lift={lift} />
      <div ref={setLayer} className="pointer-events-none absolute inset-0 z-20" />
    </div>
  );
}
