import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The browser-tab icon: my photo, cropped to my face and made round. Rendered once, at build time.
export const size = { width: 96, height: 96 };
export const contentType = "image/png";

export default async function Icon() {
  const face = await readFile(join(process.cwd(), "src/assets/face.jpg"), "base64");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex" }}>
        <img src={`data:image/jpeg;base64,${face}`} width={96} height={96} alt="" style={{ borderRadius: "50%" }} />
      </div>
    ),
    size,
  );
}
