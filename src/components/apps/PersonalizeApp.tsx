"use client";

import { useId } from "react";
import { Avatar } from "@/components/os/Avatar";
import { Wallpaper } from "@/components/os/Wallpaper";
import { tints, wallpaperGroups } from "@/config/themes";
import { cn } from "@/lib/cn";
import { useSystemStore } from "@/store/useSystemStore";
import { ControlPanelLayout, Section } from "./shared/ControlPanelLayout";

export default function PersonalizeApp() {
  const wallpaper = useSystemStore((s) => s.wallpaper);
  const tint = useSystemStore((s) => s.tint);
  const intensity = useSystemStore((s) => s.intensity);
  const transparency = useSystemStore((s) => s.transparency);
  const muted = useSystemStore((s) => s.muted);
  const { setPreferences, toggleMute } = useSystemStore.getState();
  // Letters only: this ends up inside url(#...) references.
  const uid = `pv${useId().replace(/\W/g, "")}`;
  return (
    <ControlPanelLayout links={["skills", "personality"]}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-[16px] text-heading">Change the visuals on this computer</h3>
          <p className="mt-1">Choices apply right away and are remembered for your next visit.</p>
        </div>
        <Avatar size={54} />
      </div>
      <Section title="Desktop background">
        {wallpaperGroups.map((g) => (
          <div key={g.label} role="group" aria-label={g.label} className="mb-3">
            <h4 className="mb-1 text-[#4c607a]">{g.label}</h4>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(124px,1fr))] gap-2">
              {g.items.map((w) => (
                <button key={w.id} aria-pressed={w.id === wallpaper} data-selected={w.id === wallpaper} className="item p-1.5 text-center" onClick={() => setPreferences({ wallpaper: w.id })}>
                  <span className="relative block aspect-video overflow-hidden border border-black/50 shadow-[1px_1px_3px_rgba(0,0,0,0.35)]"><Wallpaper id={w.id} uid={uid} small /></span>
                  <span className="mt-1.5 block">{w.name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </Section>
      <Section title="Window color">
        <div className="flex flex-wrap gap-2">
          {tints.map((t) => (
            <button key={t.name} aria-label={t.name} title={t.name} aria-pressed={t.color === tint} className={cn("size-[58px] rounded-[6px] border p-[3px]", t.color === tint ? "border-[#2b86c6] bg-[#cfe8fa] shadow-[0_0_6px_#7cc4f0]" : "border-[#b5bfca] bg-white")} onClick={() => setPreferences({ tint: t.color, intensity: t.intensity })}>
              <span className="block h-full w-full rounded-[3px] border border-black/30" style={{ background: `linear-gradient(115deg, rgb(255 255 255 / .75), rgb(255 255 255 / .15) 48%, transparent 49%), linear-gradient(transparent, rgb(255 255 255 / .35)), color-mix(in srgb, ${t.color} 78%, white)` }} />
            </button>
          ))}
        </div>
        <p className="mt-2">Current color: {tints.find((t) => t.color === tint)?.name}</p>
        <label className="mt-3 flex items-center gap-2"><input type="checkbox" checked={transparency} onChange={() => setPreferences({ transparency: !transparency })} className="size-4 accent-[#2b86c6]" /> Enable transparency</label>
        <label className="mt-3 flex max-w-sm items-center gap-3">
          Color intensity
          <input type="range" min={10} max={85} value={intensity} className="flex-1 accent-[#2b86c6]" onChange={(e) => setPreferences({ intensity: Number(e.target.value) })} />
        </label>
      </Section>
      <Section title="Sounds">
        <label className="flex items-center gap-2"><input type="checkbox" checked={!muted} onChange={toggleMute} className="size-4 accent-[#2b86c6]" /> Play Windows sounds</label>
      </Section>
      <Section title="About this desktop">
        <p>A fan-made tribute to Windows 7, for a personal portfolio. It is not affiliated with or endorsed by Microsoft. The sounds, icons and games here are original, and the photos are public domain or CC0.</p>
        <a className="link mt-1 inline-block" href="/wallpapers/CREDITS.txt" target="_blank" rel="noopener noreferrer">Photo credits</a>
      </Section>
    </ControlPanelLayout>
  );
}
