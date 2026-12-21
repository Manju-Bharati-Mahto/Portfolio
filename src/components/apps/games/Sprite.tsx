import type { ReactNode } from "react";
import { SHEETS, type Sheet } from "./sheets";

/** A crop inside a picture, in the pixels of the sheet: x, y, width and height. */
export type Crop = readonly [number, number, number, number];

interface ArtProps {
  sheet: Sheet;
  name: string;
  x?: number;
  y?: number;
  width: number;
  height: number;
  crop?: Crop;
}
/** One rendered picture, for use inside another drawing. */
export function Art({ sheet, name, crop, ...box }: ArtProps) {
  const { w, h, cols, names } = SHEETS[sheet];
  const i = (names as readonly string[]).indexOf(name);
  const [x, y, cw, ch] = crop ?? [0, 0, w, h];
  return (
    <svg {...box} viewBox={`${(i % cols) * w + x} ${Math.floor(i / cols) * h + y} ${cw} ${ch}`} overflow="hidden">
      <image href={`/games/${sheet}.webp`} width={w * cols} height={h * Math.ceil(names.length / cols)} />
    </svg>
  );
}

/** One rendered picture on its own. */
export function Sprite({ sheet, name, crop, className, hue, children }: { sheet: Sheet; name: string; crop?: Crop; className?: string; hue?: number; children?: ReactNode }) {
  const [w, h] = crop ? [crop[2], crop[3]] : [SHEETS[sheet].w, SHEETS[sheet].h];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} style={hue ? { filter: `hue-rotate(${hue}deg)` } : undefined} aria-hidden="true" focusable="false">
      <Art sheet={sheet} name={name} crop={crop} width={w} height={h} />
      {children}
    </svg>
  );
}
