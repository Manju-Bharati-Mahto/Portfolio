"use client";

import type { ReactNode } from "react";
import { apps, type AppId } from "@/config/apps.registry";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";

export function ControlPanelLayout({ links, children }: { links: AppId[]; children: ReactNode }) {
  const mobile = useSystemStore(selectIsMobile);
  const open = useWindowStore.getState().open;
  return (
    <div className="flex h-full">
      {!mobile && (
        <div className="w-44 shrink-0 bg-[linear-gradient(90deg,#f3f8fd,#e2edf9)] p-4">
          <p className="pb-2">Control Panel Home</p>
          <ul className="space-y-1.5">{links.map((id) => <li key={id}><button className="link" onClick={() => open(id)}>{apps[id].label}</button></li>)}</ul>
          <p className="pb-2 pt-8 text-[#555]">See also</p>
          <ul className="space-y-1.5">{(["about", "contact"] as AppId[]).map((id) => <li key={id}><button className="link" onClick={() => open(id)}>{apps[id].label}</button></li>)}</ul>
        </div>
      )}
      <div className="scroll min-w-0 flex-1 select-text p-5 max-md:p-4">{children}</div>
    </div>
  );
}

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-5">
    <h4 className="mb-2.5 flex items-center gap-3 text-[#222] after:h-px after:flex-1 after:bg-hair">{title}</h4>
    {children}
  </section>
);
