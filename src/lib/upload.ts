import { newId, slug } from "./content";

/** Lets the owner pick files, the way an <input type="file"> does. */
export function pickFiles(accept: string, multiple: boolean): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.addEventListener("change", () => resolve([...(input.files ?? [])]));
    input.addEventListener("cancel", () => resolve([]));
    input.click();
  });
}

const LIMIT = 3.9 * 1024 * 1024;

/**
 * A photo made ready to upload: turned the right way up, at most 2000 pixels on
 * its long side, and saved as a JPEG, so phone photos stay well under the 4 MB
 * an upload may be. GIFs are kept as they are, so they still move.
 */
export async function preparePhoto(file: File): Promise<{ blob: Blob; ext: "jpg" | "gif" }> {
  if (file.type === "image/gif") {
    if (file.size > LIMIT) throw new Error(`${file.name} is over 4 MB.`);
    return { blob: file, ext: "gif" };
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`${file.name} isn't a picture this browser can open.`);
  }
  for (const [side, quality] of [[2000, 0.85], [1600, 0.78], [1200, 0.7]] as const) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (blob && blob.size <= LIMIT) {
      bitmap.close();
      return { blob, ext: "jpg" };
    }
  }
  bitmap.close();
  throw new Error(`${file.name} is too large to upload.`);
}

/** A PDF, checked for size. */
export function preparePdf(file: File): { blob: Blob; ext: "pdf" } {
  if (file.size > LIMIT) throw new Error(`${file.name} is over 4 MB, the most one upload can be.`);
  return { blob: file, ext: "pdf" };
}

/** A file's name without its extension, e.g. "IMG_2041.jpeg" → "IMG_2041". */
export const baseName = (name: string) => name.replace(/\.[^.]+$/, "").slice(0, 120);

/** Where an upload is kept, e.g. media/hackathons/gdg/stage-3k2f9a.jpg */
export function mediaPathFor(folder: string[], name: string, ext: string): string {
  return `media/${folder.length ? folder.join("/") : "root"}/${newId(slug(baseName(name), "file"))}.${ext}`;
}
