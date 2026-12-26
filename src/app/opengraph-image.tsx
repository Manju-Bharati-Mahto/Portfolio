import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { portfolio } from "@/config/portfolio.data";

// The card people see when the link is shared. Rendered once, at build time.
export const alt = `${portfolio.name}, ${portfolio.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (weight: number) => readFile(join(process.cwd(), `node_modules/@fontsource/selawik/files/selawik-latin-${weight}-normal.woff`));

export default async function Image() {
  const [light, regular, flag] = await Promise.all([font(300), font(400), readFile(join(process.cwd(), "src/assets/flag.svg"), "base64")]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 96px", color: "#fff", fontFamily: "Selawik", backgroundImage: "linear-gradient(120deg, #07306b, #1763ab 45%, #4fb4e2)" }}>
        <img src={`data:image/svg+xml;base64,${flag}`} width={150} height={150} alt="" />
        <div style={{ display: "flex", marginTop: 44, fontSize: 84, fontWeight: 300, lineHeight: 1.1 }}>{portfolio.name}</div>
        <div style={{ display: "flex", marginTop: 18, fontSize: 38, color: "#e2f3ff" }}>{portfolio.role}</div>
      </div>
    ),
    { ...size, fonts: [{ name: "Selawik", data: light, weight: 300 }, { name: "Selawik", data: regular, weight: 400 }] },
  );
}
