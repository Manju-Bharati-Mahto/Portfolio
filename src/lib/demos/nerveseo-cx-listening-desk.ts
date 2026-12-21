/** Nerve Signal CX demo, knowledge: cutting articles into words and passages so they can be searched. */

const STOP = new Set("a an and are as at be by can do does for from has have how i in is it its my of on or our please that the this to we what when where which why will with you your".split(" "));
export const words = (s: string) => (s.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w));
/** Long documents are searched in parts of about 1,200 characters, cut between paragraphs where possible. */
export function passages(text: string, size = 1200): string[] {
  const out: string[] = [];
  let part = "";
  for (const p of text.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean)) {
    if (part && part.length + p.length > size) {
      out.push(part);
      part = "";
    }
    part = part ? `${part}\n\n${p}` : p;
    while (part.length > size * 1.5) {
      out.push(part.slice(0, size));
      part = part.slice(size);
    }
  }
  return part ? [...out, part] : out;
}
