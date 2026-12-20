import { memo, type ReactNode } from "react";
import type { WallpaperId } from "@/config/themes";
import { Flag } from "./Icons";

/**
 * Wallpapers are drawn, not downloaded: sharp at any size and a few KB each.
 * `uid` keeps gradient ids unique, because Personalize shows all four at once.
 */

const Canvas = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

const harmony = (u: string) => (
  <Canvas>
    <defs>
      <radialGradient id={`${u}bg`} cx=".5" cy=".5" r=".75">
        <stop offset="0" stopColor="#8fe0f7" />
        <stop offset=".28" stopColor="#3fa9dd" />
        <stop offset=".62" stopColor="#1763ab" />
        <stop offset="1" stopColor="#07306b" />
      </radialGradient>
      <radialGradient id={`${u}halo`}>
        <stop offset="0" stopColor="#f2fdff" stopOpacity=".95" />
        <stop offset=".35" stopColor="#a5ecff" stopOpacity=".5" />
        <stop offset="1" stopColor="#58c6f2" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${u}ray`} x1="0" x2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset=".5" stopColor="#d8f8ff" stopOpacity=".55" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <filter id={`${u}soft`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="26" /></filter>
      <filter id={`${u}fine`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3" /></filter>
    </defs>
    <rect width="1600" height="900" fill={`url(#${u}bg)`} />
    <g fill="none" stroke={`url(#${u}ray)`} filter={`url(#${u}soft)`}>
      <path d="M-100 760C300 560 620 900 1000 560S1500 260 1750 330" strokeWidth="90" />
      <path d="M-100 250C350 420 560 60 900 260s520 330 850 180" strokeWidth="70" />
      <path d="M200 980C420 520 900 480 1180 -80" strokeWidth="60" />
    </g>
    <g fill="none" stroke={`url(#${u}ray)`} filter={`url(#${u}fine)`}>
      <path d="M-100 700C300 520 640 840 1010 520S1480 220 1750 270" strokeWidth="3" />
      <path d="M-100 730C300 545 640 865 1010 545S1480 245 1750 300" strokeWidth="5" />
      <path d="M-100 300C350 470 560 110 900 300s520 300 850 150" strokeWidth="3" />
      <path d="M-100 190C380 380 600 20 930 210s500 360 820 250" strokeWidth="2" />
      <path d="M300 980C470 560 880 440 1130 -80" strokeWidth="3" />
    </g>
    <ellipse cx="800" cy="440" rx="430" ry="340" fill={`url(#${u}halo)`} />
  </Canvas>
);

const aurora = (u: string) => (
  <Canvas>
    <defs>
      <linearGradient id={`${u}bg`} x1="0" y1="0" x2=".5" y2="1">
        <stop offset="0" stopColor="#031a33" />
        <stop offset=".55" stopColor="#07575f" />
        <stop offset="1" stopColor="#0a8a72" />
      </linearGradient>
      <linearGradient id={`${u}a`} x1="0" x2="1">
        <stop offset="0" stopColor="#2bffd0" stopOpacity="0" />
        <stop offset=".45" stopColor="#9dffd8" stopOpacity=".75" />
        <stop offset="1" stopColor="#39c7ff" stopOpacity="0" />
      </linearGradient>
      <filter id={`${u}soft`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="34" /></filter>
      <filter id={`${u}mid`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7" /></filter>
    </defs>
    <rect width="1600" height="900" fill={`url(#${u}bg)`} />
    <g fill="none" stroke={`url(#${u}a)`}>
      <path d="M-100 620C260 260 620 780 980 420s560-300 780-160" strokeWidth="170" filter={`url(#${u}soft)`} />
      <path d="M-100 780C400 560 700 900 1150 600s420-160 640-120" strokeWidth="110" filter={`url(#${u}soft)`} opacity=".7" />
      <path d="M-100 560C260 200 620 720 980 360s560-300 780-160" strokeWidth="12" filter={`url(#${u}mid)`} />
      <path d="M-100 660C280 330 620 800 1000 450s540-290 760-140" strokeWidth="5" filter={`url(#${u}mid)`} />
    </g>
  </Canvas>
);

const hills = (u: string) => (
  <Canvas>
    <defs>
      <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1f66c9" />
        <stop offset=".6" stopColor="#7db9f2" />
        <stop offset="1" stopColor="#dcefff" />
      </linearGradient>
      <linearGradient id={`${u}far`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7fae3c" />
        <stop offset="1" stopColor="#4d8424" />
      </linearGradient>
      <linearGradient id={`${u}near`} x1=".2" y1="0" x2=".6" y2="1">
        <stop offset="0" stopColor="#a5d04a" />
        <stop offset=".5" stopColor="#62a128" />
        <stop offset="1" stopColor="#2c6412" />
      </linearGradient>
      <filter id={`${u}soft`} x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="16" /></filter>
    </defs>
    <rect width="1600" height="900" fill={`url(#${u}sky)`} />
    <g fill="#fff" filter={`url(#${u}soft)`}>
      <g opacity=".85">
        <ellipse cx="1040" cy="190" rx="190" ry="34" /><ellipse cx="1110" cy="160" rx="100" ry="36" /><ellipse cx="960" cy="172" rx="70" ry="26" />
      </g>
      <g opacity=".7">
        <ellipse cx="480" cy="300" rx="230" ry="26" /><ellipse cx="420" cy="276" rx="110" ry="28" /><ellipse cx="1400" cy="350" rx="210" ry="22" />
      </g>
    </g>
    <path d="M0 610C260 500 560 560 820 600s560-40 780-90v390H0z" fill={`url(#${u}far)`} />
    <path d="M0 720C300 560 700 570 1040 690s420 90 560 60v150H0z" fill={`url(#${u}near)`} />
    <path d="M0 800c340-110 720-120 1100 10 200 66 380 60 500 40v50H0z" fill="#1f4f0b" opacity=".28" filter={`url(#${u}soft)`} />
  </Canvas>
);

const dusk = (u: string) => (
  <Canvas>
    <defs>
      <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1b1f4b" />
        <stop offset=".42" stopColor="#7a3f74" />
        <stop offset=".66" stopColor="#f08a5d" />
        <stop offset=".78" stopColor="#ffd39a" />
      </linearGradient>
      <radialGradient id={`${u}sun`}>
        <stop offset="0" stopColor="#fffbe6" />
        <stop offset=".18" stopColor="#ffe9ae" stopOpacity=".9" />
        <stop offset="1" stopColor="#ffb56b" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${u}sea`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e58d6c" />
        <stop offset=".35" stopColor="#6c3a67" />
        <stop offset="1" stopColor="#151638" />
      </linearGradient>
      <filter id={`${u}soft`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="8" /></filter>
    </defs>
    <rect width="1600" height="900" fill={`url(#${u}sky)`} />
    <circle cx="1080" cy="600" r="330" fill={`url(#${u}sun)`} />
    <path d="M0 596c180-60 330-96 470-60s260 60 420 72H0z" fill="#3c2450" />
    <path d="M1180 608c120-70 270-110 420-104v104z" fill="#4c2a58" />
    <rect y="604" width="1600" height="296" fill={`url(#${u}sea)`} />
    <g stroke="#ffe2b0" strokeLinecap="round" filter={`url(#${u}soft)`} opacity=".8">
      <path d="M980 622h200" strokeWidth="7" /><path d="M1000 656h150" strokeWidth="6" /><path d="M960 700h230" strokeWidth="6" /><path d="M1020 752h110" strokeWidth="7" /><path d="M970 818h200" strokeWidth="8" />
    </g>
  </Canvas>
);

const art: Record<WallpaperId, (uid: string) => ReactNode> = { harmony, aurora, hills, dusk };

export const Wallpaper = memo(function Wallpaper({ id, uid = "wp", flag = false }: { id: WallpaperId; uid?: string; flag?: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {art[id](`${uid}-${id}-`)}
      {flag && id === "harmony" && (
        <div className="absolute inset-0 grid place-items-center">
          <Flag className="h-auto w-[clamp(120px,15vw,210px)] -translate-y-[8%] drop-shadow-[0_0_26px_rgba(235,252,255,0.95)]" />
        </div>
      )}
    </div>
  );
});
