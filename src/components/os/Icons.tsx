import type { ReactNode } from "react";
import { gameIcons } from "./GameIcons";

export type IconName =
  | "paint" | "calculator" | "snipping"
  | "notepad"
  | "folder"
  | "project"
  | "update"
  | "computer"
  | "index"
  | "media"
  | "pictures"
  | "sticky"
  | "pdf"
  | "mail"
  | "bin"
  | "binFull"
  | "personalize"
  | "browser"
  | "games"
  | keyof typeof gameIcons
  | "error"
  | "question"
  | "info";

/** Glossy, original SVG icons in the Windows 7 style. All share a 48x48 grid. */

const Stops = ({ id, from, to, flat }: { id: string; from: string; to: string; flat?: boolean }) => (
  <linearGradient id={id} x1="0" y1="0" x2={flat ? "1" : "0"} y2={flat ? "0" : "1"}>
    <stop offset="0" stopColor={from} />
    <stop offset="1" stopColor={to} />
  </linearGradient>
);

const Paper = ({ id }: { id: string }) => (
  <>
    <defs>
      <Stops id={id} from="#fff" to="#dfe7ef" />
    </defs>
    <path d="M10 3h20l9 9v33H10z" fill={`url(#${id})`} stroke="#8794a3" />
    <path d="M30 3v9h9z" fill="#c4d0dc" stroke="#8794a3" strokeLinejoin="round" />
  </>
);

const bin = (full: boolean) => (
  <>
    <defs>
      <Stops id="bin-g" from="#f4fbff" to="#9cc3dc" flat />
      <Stops id="bin-r" from="#fff" to="#8fb0c6" />
    </defs>
    {full && (
      <g stroke="#9aa7b3" strokeWidth=".7">
        <path d="M12 13l5-9 8 4 3 7z" fill="#fff" />
        <path d="M22 13l4-10 10 5-2 8z" fill="#f2f6fa" />
        <path d="M18 14l7-6 6 6z" fill="#e3ebf2" />
      </g>
    )}
    <path d="M8 13h32l-4 31a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2z" fill="url(#bin-g)" fillOpacity=".82" stroke="#5f88a3" />
    <path d="M14 18l3 24M34 18l-3 24M24 18v24" stroke="#fff" strokeOpacity=".75" strokeWidth="1.5" />
    <ellipse cx="24" cy="13" rx="17" ry="3.6" fill={full ? "none" : "#6f97b1"} fillOpacity=".5" stroke="url(#bin-r)" strokeWidth="2.4" />
    <g fill="none" stroke="#2f8f3a" strokeWidth="2.6" strokeLinejoin="round">
      <path d="M20 29l4-6 4 6" />
      <path d="M29 31l1.6 5H25" />
      <path d="M22 36h-5l1.8-5" />
    </g>
  </>
);

const art: Record<IconName, ReactNode> = {
  ...gameIcons,
  calculator: <g><defs><Stops id="calc-case" from="#f2fbff" to="#7b9fc8"/></defs>
    <rect x="6" y="2" width="36" height="44" rx="4" fill="url(#calc-case)" stroke="#344e76"/>
    <rect x="10" y="6" width="28" height="10" rx="1" fill="#cfebed" stroke="#536877"/>
    <path d="M22 9v4m3-4h3v2h-3v2h3m2-4h3v4h-3m0-2h3" stroke="#153145" fill="none"/>
    {Array.from({length:16},(_,i)=><rect key={i} x={10+i%4*7.4} y={20+Math.floor(i/4)*6} width="5.7" height="4.6" rx="1" fill={i===15?"#ff992d":i%4===3?"#468ad5":"white"} stroke="#557094" strokeWidth=".6"/>)}</g>,
  snipping: <g><ellipse cx="20" cy="17" rx="17" ry="13" stroke="#d83232" strokeWidth="3" fill="#ebfaff" strokeDasharray="5 2"/>
    <path d="M18 11L38 36M40 10L24 37" stroke="#526877" strokeWidth="4"/><path d="M18 10L38 35M40 9L24 36" stroke="white" strokeWidth="2"/>
    {[23,39].map(x=><circle key={x} cx={x} cy="38" r="6" fill="none" stroke="#1689cc" strokeWidth="4"/>)}</g>,
  paint: <g><defs><Stops id="paint-base" from="#fff6dd" to="#dab37f"/></defs>
    <path d="M28 35Q35 47 17 43C-5 37 0 8 23 6S52 32 36 31Q25 29 28 35Z" fill="url(#paint-base)" stroke="#995d35"/>
    {["#1344cd","#00ac75","#ffdc00","#ec4523"].map((c,i)=><circle key={c} cx={[10,10,18,29][i]} cy={[29,19,12,12][i]} r="4" fill={c}/>)}
    <path d="M44 2L23 30" stroke="#904520" strokeWidth="5" strokeLinecap="round"/><path d="M19 38Q12 26 24 25L28 29Z" fill="#33486a"/></g>,
  folder: (
    <>
      <defs>
        <Stops id="fo-b" from="#e9c35c" to="#c8922a" />
        <Stops id="fo-f" from="#fff0b0" to="#f0c24e" />
      </defs>
      <path d="M5 11a2 2 0 0 1 2-2h11l4 4h19a2 2 0 0 1 2 2v25H5z" fill="url(#fo-b)" stroke="#a87a1c" />
      <path d="M10 12h28v22H10z" fill="#fff" stroke="#b8c2cc" transform="rotate(-2 24 23)" />
      <path d="M13 17h20M13 21h20" stroke="#a9c3de" strokeWidth="1.4" transform="rotate(-2 24 23)" />
      <path d="M3 22a2 2 0 0 1 2-2h38a2 2 0 0 1 2 2l-3 19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="url(#fo-f)" stroke="#b98a25" />
      <path d="M5 22h38l-1 7C30 26 18 33 6 30z" fill="#fff" fillOpacity=".4" />
    </>
  ),
  project: (
    <>
      <defs>
        <Stops id="pr-b" from="#fdfefe" to="#d5e0ea" />
        <Stops id="pr-t" from="#5fa9e6" to="#1d62a8" />
      </defs>
      <rect x="4" y="7" width="40" height="34" rx="2.5" fill="url(#pr-b)" stroke="#5d7387" />
      <path d="M4.5 9.5a2 2 0 0 1 2-2h35a2 2 0 0 1 2 2V16h-39z" fill="url(#pr-t)" />
      <path d="M5 8.5h38V12H5z" fill="#fff" fillOpacity=".35" />
      <path d="M36 10l3.5 3.5M39.500 10L36 13.500" stroke="#fff" strokeWidth="1.5" />
      <path d="M17 22l-6 6 6 6M31 22l6 6-6 6M26 20l-4 16" fill="none" stroke="#2a6cab" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  notepad: (
    <>
      <defs>
        <Stops id="np-p" from="#fff" to="#e3ecf4" />
        <Stops id="np-b" from="#8fd0ee" to="#3a8fc0" />
      </defs>
      <path d="M9 8h30v36H9z" fill="url(#np-p)" stroke="#7a8b9b" />
      <path d="M9 8h30v6H9z" fill="url(#np-b)" stroke="#2f7ba6" />
      <path d="M13 20h22M13 25h22M13 30h22M13 35h15" stroke="#9cb7d0" strokeWidth="1.4" />
      <g stroke="#5c6b78" strokeWidth="2" strokeLinecap="round">
        <path d="M13 5v6M18.500 5v6M24 5v6M29.500 5v6M35 5v6" />
      </g>
      <path d="M41 21l3 3-12 14-5 2 1.600-5z" fill="#f5c94a" stroke="#9b7413" strokeLinejoin="round" />
    </>
  ),
  update: (
    <>
      <defs>
        <radialGradient id="up-c" cx=".4" cy=".3" r=".8">
          <stop offset="0" stopColor="#dff6ff" />
          <stop offset=".6" stopColor="#4fa9de" />
          <stop offset="1" stopColor="#1a5f9e" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#up-c)" stroke="#16507f" />
      <path d="M24 12v13l8 5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 20C9 8 24 2 35 9" fill="none" stroke="#f3a81c" strokeWidth="4.500" strokeLinecap="round" />
      <path d="M32 2l9 10-12 3z" fill="#f3a81c" />
      <path d="M41 28C39 40 24 46 13 39" fill="none" stroke="#4fae3a" strokeWidth="4.500" strokeLinecap="round" />
      <path d="M16 46L7 36l12-3z" fill="#4fae3a" />
    </>
  ),
  computer: (
    <>
      <defs>
        <Stops id="co-f" from="#eef3f7" to="#8f9daa" />
        <Stops id="co-s" from="#9be0ff" to="#1a5fa8" />
      </defs>
      <path d="M18 34h12l2 7H16z" fill="url(#co-f)" stroke="#5f6d7a" />
      <path d="M11 41h26v3H11z" fill="#c9d3dc" stroke="#5f6d7a" />
      <rect x="3" y="5" width="42" height="30" rx="2.500" fill="url(#co-f)" stroke="#4d5a66" />
      <rect x="6" y="8" width="36" height="24" fill="url(#co-s)" stroke="#274a6b" />
      <path d="M6 8h36v7C28 14 18 24 6 23z" fill="#fff" fillOpacity=".38" />
    </>
  ),
  index: (
    <>
      <defs>
        <Stops id="ix-b" from="#fcfdfe" to="#cfdae4" />
      </defs>
      <circle cx="24" cy="25" r="20" fill="url(#ix-b)" stroke="#66788a" strokeWidth="1.500" />
      <g fill="none" strokeWidth="6">
        <path d="M11 32a15 15 0 0 1 2-17" stroke="#d8432f" />
        <path d="M13 15a15 15 0 0 1 22 0" stroke="#f0b429" />
        <path d="M35 15a15 15 0 0 1 2 17" stroke="#4fae3a" />
      </g>
      <path d="M22 27L34 14l-8 16z" fill="#2b3a48" />
      <circle cx="24" cy="28" r="3.500" fill="#2b3a48" stroke="#fff" />
    </>
  ),
  media: (
    <>
      <defs>
        <radialGradient id="me-b" cx=".35" cy=".25" r=".9">
          <stop offset="0" stopColor="#ffd9a0" />
          <stop offset=".5" stopColor="#f58a1f" />
          <stop offset="1" stopColor="#b34a05" />
        </radialGradient>
        <Stops id="me-r" from="#9ed6f7" to="#1b5c99" />
      </defs>
      <rect x="3" y="6" width="38" height="36" rx="4" fill="url(#me-r)" stroke="#164a7a" />
      <path d="M4 9a3 3 0 0 1 3-2.500h30A3 3 0 0 1 40 9v9C27 17 17 24 4 22z" fill="#fff" fillOpacity=".35" />
      <circle cx="27" cy="27" r="17" fill="url(#me-b)" stroke="#fff" strokeWidth="1.600" />
      <path d="M22 18l14 9-14 9z" fill="#fff" stroke="#b34a05" strokeWidth=".6" strokeLinejoin="round" />
    </>
  ),
  pictures: (
    <>
      <defs>
        <Stops id="pi-s" from="#6fc3f5" to="#d9f1ff" />
        <Stops id="pi-h" from="#8fd04a" to="#2f7d22" />
      </defs>
      <rect x="9" y="5" width="34" height="27" fill="#fff" stroke="#8592a0" transform="rotate(7 26 18)" />
      <rect x="4" y="12" width="36" height="30" fill="#fff" stroke="#748290" />
      <rect x="7" y="15" width="30" height="22" fill="url(#pi-s)" />
      <circle cx="30" cy="20" r="3" fill="#fff3a6" />
      <path d="M7 32c6-9 11-8 16-3 4-4 9-4 14 1v7H7z" fill="url(#pi-h)" />
    </>
  ),
  sticky: (
    <>
      <defs>
        <Stops id="st-y" from="#fffbd0" to="#f8e16b" />
      </defs>
      <path d="M15 6h28v28H15z" fill="#a9dcf6" stroke="#5f9fc2" />
      <path d="M5 13h30v22l-8 8H5z" fill="url(#st-y)" stroke="#bda02a" />
      <path d="M35 35l-8 8v-8z" fill="#d9bd3c" stroke="#bda02a" strokeLinejoin="round" />
      <path d="M10 20h19M10 25h19M10 30h12" stroke="#a88f23" strokeWidth="1.500" />
    </>
  ),
  pdf: (
    <>
      <Paper id="pd-p" />
      <path d="M15 11h11M15 15h11M15 19h19" stroke="#a9b8c6" strokeWidth="1.500" />
      <rect x="5" y="25" width="30" height="13" rx="1.500" fill="#c9211e" stroke="#85100e" />
      <path d="M6 26h28v5C24 30 16 33 6 32z" fill="#fff" fillOpacity=".25" />
      <text x="20" y="35" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" fontFamily="Tahoma, sans-serif">PDF</text>
    </>
  ),
  mail: (
    <>
      <defs>
        <linearGradient id="ma-e" x1="0" y1="0" x2="0.55" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#eef4fa" /><stop offset="1" stopColor="#b9cde1" /></linearGradient>
        <Stops id="ma-f" from="#ffffff" to="#d3e1ef" />
        <Stops id="ma-s" from="#7cc4f5" to="#1a62b3" />
        <radialGradient id="ma-g"><stop offset="0.2" stopColor="#0d2a4a" stopOpacity="0.42" /><stop offset="1" stopColor="#0d2a4a" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="25" cy="41.500" rx="21" ry="3.600" fill="url(#ma-g)" />
      <g transform="rotate(-7 24 25)">
        <path d="M4.500 11.500h39a1.500 1.500 0 0 1 1.500 1.500v24.500a1.500 1.500 0 0 1-1.500 1.500h-39A1.500 1.500 0 0 1 3 37.500V13a1.500 1.500 0 0 1 1.500-1.500z" fill="url(#ma-e)" stroke="#5f7f9f" />
        <path d="M3.600 38.300L19.500 24.500h9L44.400 38.300" fill="url(#ma-f)" stroke="#9db4ca" strokeLinejoin="round" />
        <path d="M3.500 12.200L21.700 28.400a3.500 3.500 0 0 0 4.600 0L44.500 12.200z" fill="#5f7f9f" opacity="0.28" transform="translate(0 1.500)" />
        <path d="M3.500 12L21.700 27.200a3.500 3.500 0 0 0 4.600 0L44.500 12a1.500 1.500 0 0 0-1-.5h-39a1.500 1.500 0 0 0-1 .5z" fill="url(#ma-f)" stroke="#6f8eac" strokeLinejoin="round" />
        <path d="M5.500 12.500h37" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 36 33)">
        <path d="M28.500 25.500h15v15h-15z" fill="#fff" stroke="#54779a" strokeWidth="0.900" strokeDasharray="1.700 0.800" />
        <rect x="30.200" y="27.200" width="11.600" height="11.600" fill="url(#ma-s)" />
        <path d="M38.200 33a2.200 2.200 0 1 1-4.400 0 2.200 2.200 0 0 1 4.400 0v.9a1.200 1.200 0 0 0 2.300 0V33a4.500 4.500 0 1 0-2.100 3.800" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" />
        <path d="M30.200 27.200h11.600v4.300c-4.600.2-8 .9-11.600 2.600z" fill="#fff" opacity="0.28" />
      </g>
    </>
  ),
  bin: bin(false),
  binFull: bin(true),
  browser: (
    <>
      <defs>
        <Stops id="br-e" from="#9fe0ff" to="#1767b8" />
        <Stops id="br-r" from="#ffe27a" to="#e79a16" flat />
      </defs>
      <path d="M39 28H16.500c.6 4.200 3.600 6.800 8 6.800 3.200 0 5.600-1.200 7-3.600h7C36.200 37.600 31.200 41 24.300 41 15 41 8.500 34.500 8.500 25S15 9 24.200 9C33.300 9 39.200 15.200 39.200 24.800zM31.800 22c-.7-4-3.400-6.400-7.500-6.400-4 0-6.800 2.400-7.600 6.400z" fill="url(#br-e)" stroke="#0e4a8a" strokeLinejoin="round" />
      <path d="M11 21c1.500-6 6.500-10 13-10 5 0 9 2.200 11.500 6-7-2.500-15-1.500-24.500 4z" fill="#fff" fillOpacity=".45" />
      <path d="M7.500 40.500C3 38 6.500 28 16 19 26 9.500 38.500 4.500 42 8c2 2 .8 6.500-2.500 11.500 2-4.500 2.300-7.300.8-8.500C37 8.500 27 13 18.500 21.500 10 30 6 38 8.800 40c1.500 1.200 5 .2 9.200-2.200-4.500 3-8.500 4-10.500 2.700z" fill="url(#br-r)" stroke="#a86a08" strokeWidth=".6" />
    </>
  ),
  personalize: (
    <>
      <defs>
        <Stops id="pe-f" from="#eef3f7" to="#8f9daa" />
        <Stops id="pe-s" from="#b6ecff" to="#2b7cc4" />
      </defs>
      <rect x="3" y="5" width="38" height="28" rx="2.500" fill="url(#pe-f)" stroke="#4d5a66" />
      <rect x="6" y="8" width="32" height="22" fill="url(#pe-s)" stroke="#274a6b" />
      <path d="M6 24c8-8 14 2 22-5 4-4 7-4 10-3v14H6z" fill="#7cc242" />
      <path d="M15 33h14l2 6H13z" fill="#b5c1cb" stroke="#5f6d7a" />
      <path d="M44 14L31 33l-4-3 14-18z" fill="#f2c14b" stroke="#95680d" strokeLinejoin="round" />
      <path d="M31 33c0 7-5 10-11 10 4-3 2-9 7-13z" fill="#d93b7c" stroke="#8f1d4c" strokeLinejoin="round" />
    </>
  ),
  games: (
    <>
      <defs>
        <Stops id="ga-k" from="#fff0b0" to="#e2a52c" />
        <Stops id="ga-c" from="#fff" to="#dfe6ee" />
      </defs>
      <rect x="6" y="6" width="20" height="29" rx="2" fill="#2d7fd0" stroke="#174f8c" transform="rotate(-12 16 20)" />
      <rect x="13" y="5" width="20" height="29" rx="2" fill="url(#ga-c)" stroke="#748290" transform="rotate(5 23 20)" />
      <path d="M23 25c-5-4-7-6-7-9a3.600 3.600 0 0 1 7-1.500A3.600 3.600 0 0 1 30 16c0 3-2 5-7 9z" fill="#d8203a" transform="rotate(5 23 20)" />
      <path d="M28 44c0-3 2-4 3.500-5 2-3 2-6 1.500-8h5c-.5 2-.5 5 1.500 8 1.500 1 3.500 2 3.500 5z" fill="url(#ga-k)" stroke="#8f6410" strokeLinejoin="round" />
      <circle cx="35.500" cy="27" r="5" fill="url(#ga-k)" stroke="#8f6410" />
    </>
  ),
  error: (
    <>
      <defs>
        <radialGradient id="er-b" cx=".35" cy=".25" r=".9">
          <stop offset="0" stopColor="#ffb3a3" />
          <stop offset=".5" stopColor="#dd3322" />
          <stop offset="1" stopColor="#8d0d05" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#er-b)" stroke="#7a0b04" />
      <path d="M16 16l16 16M32 16L16 32" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  question: (
    <>
      <defs>
        <radialGradient id="qu-b" cx=".35" cy=".25" r=".9">
          <stop offset="0" stopColor="#d6efff" />
          <stop offset=".55" stopColor="#3b8fdc" />
          <stop offset="1" stopColor="#0c4590" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qu-b)" stroke="#0b3d7d" />
      <path d="M17 19c0-9 14-9 14-1 0 6-7 5-7 11" fill="none" stroke="#fff" strokeWidth="4.500" strokeLinecap="round" />
      <circle cx="24" cy="36" r="2.800" fill="#fff" />
    </>
  ),
  info: (
    <>
      <defs>
        <radialGradient id="in-b" cx=".35" cy=".25" r=".9">
          <stop offset="0" stopColor="#d6efff" />
          <stop offset=".55" stopColor="#3b8fdc" />
          <stop offset="1" stopColor="#0c4590" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#in-b)" stroke="#0b3d7d" />
      <circle cx="24" cy="14" r="3" fill="#fff" />
      <path d="M24 21v15" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
};

export function Icon({ name, size = 48, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      {art[name]}
    </svg>
  );
}

/** Four waving panes. Order matches `PANES`: red, green, blue, yellow. */
export function Flag({ size = 96, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 92 92" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="fl-r" cx=".75" cy=".8" r="1"><stop offset="0" stopColor="#ffb08a" /><stop offset=".55" stopColor="#ee4a1e" /><stop offset="1" stopColor="#b5230a" /></radialGradient>
        <radialGradient id="fl-g" cx=".25" cy=".8" r="1"><stop offset="0" stopColor="#dcf79a" /><stop offset=".55" stopColor="#82bd1c" /><stop offset="1" stopColor="#3f7d0b" /></radialGradient>
        <radialGradient id="fl-b" cx=".75" cy=".2" r="1"><stop offset="0" stopColor="#b5eeff" /><stop offset=".55" stopColor="#1f93de" /><stop offset="1" stopColor="#0b4fa0" /></radialGradient>
        <radialGradient id="fl-y" cx=".25" cy=".2" r="1"><stop offset="0" stopColor="#fff6b8" /><stop offset=".55" stopColor="#fcbf17" /><stop offset="1" stopColor="#d98404" /></radialGradient>
      </defs>
      <path d="M13 15C25 8 36 9 46 15L41.500 43C31 37 20 36.500 8.500 43z" fill="url(#fl-r)" />
      <path d="M50 17.500C61 24 73 24 86 17L81.500 45C69 51.500 57 51 45.500 45.500z" fill="url(#fl-g)" />
      <path d="M7.800 47C19 40.500 30.500 41 41 47L36.500 75C26 69 15 68.500 3 75z" fill="url(#fl-b)" />
      <path d="M45 49.500C56 55.500 68 55.500 81 49L76.500 77C64 83.500 52 83 40.500 77.500z" fill="url(#fl-y)" />
    </svg>
  );
}

/** The busy ring: a conic sweep with a bright head. */
export const Ring = ({ size = 32 }: { size?: number }) => <span className="ring" style={{ width: size, height: size }} aria-hidden="true" />;

export const SpeakerGlyph = ({ muted, volume }: { muted: boolean; volume: number }) => (
  <svg viewBox="0 0 18 16" width="18" height="16" fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" aria-hidden="true">
    <path d="M1.500 5.500h3L9 2v12l-4.500-3.500h-3z" fill="currentColor" strokeLinejoin="round" />
    {muted || volume === 0 ? (
      <path d="M12 5.500l4.500 5M16.500 5.500l-4.500 5" stroke="#ff8a75" strokeWidth="2" />
    ) : (
      <>
        <path d="M11.500 6a3 3 0 0 1 0 4" />
        {volume > 0.5 && <path d="M13.500 3.800a6 6 0 0 1 0 8.400" />}
      </>
    )}
  </svg>
);
