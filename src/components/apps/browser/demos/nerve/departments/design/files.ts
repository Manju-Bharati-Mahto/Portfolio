import { say } from "../../main/store";

/** Checks a picked picture and keeps it in this page's memory. Nothing is uploaded. Says why if it can't be used. */
export function pickedImage(file: File | undefined, megabytes = 10): string | null {
  if (!file) return null;
  if (/hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) { say("HEIC photos can't be shown here. Save it as JPG first.", true); return null; }
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) { say("Only JPG, PNG, WEBP or GIF images are allowed.", true); return null; }
  if (file.size > megabytes * 1024 * 1024) { say(`That image is larger than ${megabytes} MB.`, true); return null; }
  return URL.createObjectURL(file);
}
