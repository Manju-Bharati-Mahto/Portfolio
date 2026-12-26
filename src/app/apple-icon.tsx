import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The home-screen icon on phones: my profile photo, square, because the phone rounds the corners itself.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const face = await readFile(join(process.cwd(), "public/me.jpg"), "base64");
  return new ImageResponse(<img src={`data:image/jpeg;base64,${face}`} width={180} height={180} alt="" />, size);
}
