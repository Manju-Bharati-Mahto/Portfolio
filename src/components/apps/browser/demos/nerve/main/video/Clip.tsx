"use client";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

const LENGTH = 24;
const clock = (s: number) => `0:${String(Math.floor(s)).padStart(2, "0")}`;

/** Stands in for the video player. The demo has no video files, so the preview is drawn and the bar really runs. */
export default function Clip({ title, className = "" }: { title: string; className?: string }) {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTime((t) => { if (t + 0.25 < LENGTH) return t + 0.25; setPlaying(false); return 0; }), 250);
    return () => clearInterval(id);
  }, [playing]);
  const hue = [...title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <figure className={`relative flex min-h-[200px] flex-col overflow-hidden rounded-[8px] text-white ${className}`} style={{ background: `linear-gradient(${150 + time * 4}deg, hsl(${hue} 45% 26%), hsl(${(hue + 40) % 360} 50% 14%))` }}>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-base font-semibold">{title}</p>
        <figcaption className="text-[12px] opacity-90">Preview drawn for the demo. There is no video file behind it.</figcaption>
      </div>
      <div className="flex items-center gap-3 bg-black/40 px-3 py-2">
        <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"} className="grid h-9 w-9 place-items-center rounded-full bg-white/20 hover:bg-white/30">{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
        <input type="range" min={0} max={LENGTH} step={0.25} value={time} onChange={(e) => setTime(Number(e.target.value))} aria-label="Position in the video" className="min-w-0 flex-1 accent-white" />
        <span className="text-[12px] tabular-nums">{clock(time)} / {clock(LENGTH)}</span>
      </div>
    </figure>
  );
}
