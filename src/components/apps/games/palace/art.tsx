import { useId } from "react";
import { BAKERY, PICTURE_KINDS, type Cake, type Face, type Station } from "@/lib/games/palace";
import { Art, Sprite } from "../Sprite";


const PICTURES = ["cherries","star","crown","flower","moon","heart","diamond","layer cake","key","smiley","balloons","bow"];
const extras = ["jester","peek","clock","batter","chef","clover","gumdrops","sparkle"] as const;
const SPECIAL: Record<Exclude<Face, number>, string> = { jester: "jester, matches anything", peek: "sneak peek", clock: "clock, adds time", batter: "batter, mixes the board", chef: "chef, collects every cupcake" };
const TONES = ["", ", in a second colour", ", in a third colour"];

/** Look-alikes are the same picture in other colours. */
export function TileArt({ face }: { face: Face | typeof extras[number] }) {
  if (face === "clover") return <span aria-hidden="true" className="pair-picture pair-clover" />;
  const index = typeof face === "number" ? face % PICTURE_KINDS : PICTURE_KINDS + extras.indexOf(face);
  const hue = typeof face === "number" ? Math.floor(face / PICTURE_KINDS) * 120 : 0;
  return <span aria-hidden="true" className="pair-picture" style={{
    backgroundPosition: `${index % 5 * 25}% ${Math.floor(index / 5) * 100 / 3}%`,
    filter: hue ? `hue-rotate(${hue}deg)` : undefined,
  }}/>;
}
export const faceName = (face: Face) => (typeof face === "number" ? PICTURES[face % PICTURE_KINDS] + TONES[Math.floor(face / PICTURE_KINDS)] : SPECIAL[face]);

/* ── Cakes ───────────────────────────────────────────────────────────────── */

/** How far each layer lifts the next one, in pixels on the sheet. */
const RISE = { batter: 41.6, filling: 10.9, icing: 9.9 };

/** A cake is a stack of renders, each moved up by the height of what is below it. */
export function CakeArt({ cake, className }: { cake: Cake; className?: string }) {
  const { pan, layers, icing, topping, finish } = cake;
  const parts: [string, number][] = [];
  if (pan !== null) {
    let lift = 0;
    parts.push(["plate", 0]);
    if (!layers.length) parts.push([`tin-${pan}`, 0]);
    layers.forEach((c, i) => {
      const kind = i % 2 ? "filling" : "batter";
      parts.push([`${kind}-${pan}-${c}`, lift]);
      lift += RISE[kind];
    });
    if (icing !== null) parts.push([`icing-${pan}-${icing}`, lift]);
    if (finish === 1) parts.push([`glaze-${pan}`, lift]);
    const iced = icing !== null || finish === 1;
    if (topping !== null) parts.push([`topping-${topping}`, lift + (iced ? RISE.icing : 0)]);
    if (finish === 0) parts.push([`sugar-${pan}`, lift - (iced ? 0 : RISE.icing)]);
  }
  return (
    <svg viewBox="0 -62 320 336" className={className} aria-hidden="true">
      {parts.map(([name, lift]) => <g key={`${name}@${lift}`} data-part={name}><Art sheet="cakes" name={name} y={-lift} width={320} height={320} /></g>)}
    </svg>
  );
}
/** What sits on each button in the bakery. */
export const UseArt = ({ station, n }: { station: Station; n: number }) => station === "finish" && n === 1 ?
  <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true"><path fill="#ff8512" stroke="#b24816" d="M23 2Q46 20 38 35C33 47 13 47 9 34Q5 26 15 15L17 24Q26 16 23 2Z"/><path fill="#ffef49" d="M25 20Q39 38 25 42Q11 39 25 20Z"/></svg>
  : <Sprite sheet="use" name={`${station}-${n}`} className="h-full w-full" />;
const has = (n: number | null) => n !== null;
export const describe = (c: Cake) =>
  [`${BAKERY.pan[c.pan!]} cake`, c.layers.map((l, i) => `${(i % 2 ? BAKERY.filling : BAKERY.batter)[l].toLowerCase()} ${i % 2 ? "filling" : "sponge"}`).join(", "), has(c.icing) ? `${BAKERY.icing[c.icing!].toLowerCase()} icing` : "no icing", has(c.topping) ? `${BAKERY.topping[c.topping!].toLowerCase()}` : "nothing on top", ...(has(c.finish) ? [BAKERY.finish[c.finish!].toLowerCase()] : [])].join("; ");

/* ── The palace guest ────────────────────────────────────────────────────── */

export const PAINT = ["#e0323f", "#a052e6", "#ffc928", "#2a86e0", "#3fae49"];
export type Feature = "hat" | "eyes" | "nose" | "mouth" | "clothes";

const crops = { hat: "12 1 176 117", eyes: "44 116 112 48", nose: "84 153 32 28", mouth: "65 177 70 28", clothes: "8 192 184 129" };
type Look = Partial<Record<Feature, number | null>>;

// The shelf, player and revealed guest share the same shapes and colours.
function Doll({ look, only }: { look: Look; only?: Feature }) {
  const id = useId();
  const paint = (part: string) => `url(#${id}-${part})`;
  const colors = { skin: "#19d2cb", shirt: "#f8fbff", hat: "#89cd34", eyes: "#536783", nose: "#1376d4", mouth: "#fc7b94", clothes: "#768da8" };
  const show = (part: Feature) => !only || only === part;
  return <>
    <defs>
      {Object.entries(colors).map(([part, fallback]) => {
        const shade = look[part as Feature];
        const color = shade == null ? fallback : PAINT[shade];
        return <radialGradient key={part} id={id+"-"+part} cx=".36" cy=".25" r=".78">
          <stop stopColor="white" /><stop offset=".19" stopColor={color} />
          <stop offset=".62" stopColor={color} /><stop offset="1" stopColor={`color-mix(in srgb, ${color} 48%, #15092d)`} />
        </radialGradient>;
      })}
    </defs>
    {show("clothes") && <g>
      <ellipse cx="100" cy="307" rx="86" ry="10" fill="#38163c" opacity=".35" />
      <rect x="45" y="194" width="110" height="91" rx="42" fill={paint("shirt")} />
      {[0,1].map(n => <g key={n} transform={n ? "translate(200 0) scale(-1 1)" : undefined}>
        <ellipse cx="32" cy="242" rx="17" ry="20" fill={paint("skin")} />
        <path d="M18 232Q20 196 62 200L53 245Q31 250 18 232" fill={paint("shirt")} />
        <rect x="46" y="248" width="52" height="49" rx="18" fill={paint("clothes")} />
        <path d="M93 299Q99 270 62 267Q22 269 21 301Q25 321 88 309Z" fill={paint("clothes")} stroke="#283458" strokeWidth="2"/>
        <path d="M30 300Q52 309 87 301" fill="none" stroke="white" opacity=".5" strokeWidth="4"/>
      </g>)}
      <path d="M54 199H70V222H130V199H146V252Q99 280 54 252Z" fill={paint("clothes")}/>
      {[65,135].map(x => <circle key={x} cx={x} cy="227" r="5" fill="#ffe25c" stroke="#8c6021"/>)}
      <path d="M82 237H118V252Q100 264 82 252Z" fill="#ffffff35" stroke="#ffffff80"/>
    </g>}
    {!only && <path d="M24 163Q28 69 100 70Q171 69 176 163Q180 213 100 214Q20 213 24 163" fill={paint("skin")} stroke="#168d97" strokeWidth="2"/>}
    {show("eyes") && [75,125].map(x => <g key={x}>
      <ellipse cx={x} cy="141" rx="21" ry="19" fill="white"/>
      <ellipse cx={x} cy="141" rx="14" ry="17" fill={paint("eyes")}/>
      <ellipse cx={x} cy="141" rx="7" ry="11" fill="#211c3d"/>
      <circle cx={x+4} cy="136" r="4" fill="white"/>
      <path d={`M${x-22} 136q22 -38 44 0Z`} fill={paint("eyes")}/>
    </g>)}
    {show("nose") && <path d="M88 171Q100 139 112 171Q115 181 100 180Q85 181 88 171" fill={paint("nose")}/>}
    {show("mouth") && <g><path d="M69 183Q100 191 131 183Q100 224 69 183" fill="#39213c"/><path d="M85 187H115V192H85Z" fill="white"/><ellipse cx="100" cy="199" rx="12" ry="4" fill={paint("mouth")}/></g>}
    {show("hat") && look.hat != null && <g transform="rotate(-10 100 90)" fill={paint("hat")}>
      <ellipse cx="100" cy="93" rx="79" ry="20"/>
      <path d="M49 90L40 29C34 -2 166 -2 160 29L151 90Q100 109 49 90"/>
      <ellipse cx="100" cy="23" rx="59" ry="18" fill="#ffffff30"/>
      <path d="M47 71Q100 90 153 71L151 89Q100 109 49 89Z" fill="#19082855"/>
      <g fill="#ffffff9c">{[0,90,180,270].map(a=><ellipse key={a} cx="105" cy="48" rx="6" ry="9" transform={`rotate(${a} 105 56)`}/>)}</g>
    </g>}
  </>;
}

export const ItemArt = ({ feature, shade }: { feature: Feature; shade: number }) =>
  <svg viewBox={crops[feature]} className="h-full w-full" aria-hidden="true"><Doll only={feature} look={{[feature]:shade}} /></svg>;

export function Guest({ look, className }: { look: Look; className?: string }) {
  return <svg viewBox="0 -4 200 328" className={className} aria-hidden="true"><Doll look={look}/></svg>;
}
