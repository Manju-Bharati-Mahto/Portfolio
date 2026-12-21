/** Saving the artwork as SVG or PNG, and turning a chosen picture into a small logo. All in this browser. */
import { MAX_LOGO_CHARS } from "@/lib/demos/nerve-dept-content-qrstyle";
import { saveFile } from "../../../main/host";

const fileName = (title: string) => title.replace(/[^\w.-]+/g, "_") || "qr-code";
export const downloadSvg = (svg: string, title: string) => saveFile(`${fileName(title)}.svg`, svg, "image/svg+xml");
export const svgSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

async function load(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
/** A caption makes the artwork taller than it is wide, so the shape is kept. */
export async function downloadPng(svg: string, title: string, width = 1200) {
  const img = await load(svgSrc(svg));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round(width * (img.naturalHeight / img.naturalWidth || 1));
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser could not draw the PNG. Download the SVG instead.");
  pen.fillStyle = "#ffffff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(img, 0, 0, canvas.width, canvas.height);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `${fileName(title)}.png`;
  a.click();
}

/** Shrinks the picture until it fits inside the code's artwork. */
export async function logoFrom(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|svg\+xml|gif)$/.test(file.type)) throw new Error("Choose a PNG, JPG, WebP or SVG image.");
  if (file.size > 8 * 1024 * 1024) throw new Error("That image is over 8 MB. Choose a smaller one.");
  const url = URL.createObjectURL(file);
  try {
    const img = await load(url).catch(() => { throw new Error("Could not read that image."); });
    for (const max of [256, 192, 128, 96]) {
      const w = img.naturalWidth || max, h = img.naturalHeight || max, k = Math.min(1, max / Math.max(w, h));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(w * k));
      canvas.height = Math.max(1, Math.round(h * k));
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/png");
      if (data.length <= MAX_LOGO_CHARS) return data;
    }
    throw new Error("That image is too detailed to embed. Try a simpler logo.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
