export type LinkedInSpan =
  | { kind: "mention"; start: number; length: number; urn: string; name: string }
  | { kind: "hashtag"; start: number; length: number; tag: string };
export type LinkedInRich = { text: string; spans: LinkedInSpan[] };

const RESERVED = "|{}@[]()<>#\\*_~";

function readUntil(s: string, i: number, stop: string): [string, number] {
  let out = "";
  while (i < s.length && s[i] !== stop) {
    if (s[i] === "\\" && i + 1 < s.length) {
      out += s[i + 1];
      i += 2;
    } else out += s[i++];
  }
  return [out, i];
}

export function parseLittleText(src: string): LinkedInRich {
  const s = src ?? "";
  let text = "";
  const spans: LinkedInSpan[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];

    if (c === "\\" && i + 1 < s.length && (RESERVED.includes(s[i + 1]) || /[^\p{L}\p{N}\s]/u.test(s[i + 1]))) {
      text += s[i + 1];
      i += 2;
      continue;
    }

    if (c === "@" && s[i + 1] === "[") {
      const [name, close] = readUntil(s, i + 2, "]");
      if (s[close] === "]" && s[close + 1] === "(") {
        const [urn, end] = readUntil(s, close + 2, ")");
        if (s[end] === ")" && /^urn:li:/.test(urn)) {
          spans.push({ kind: "mention", start: text.length, length: name.length, urn, name });
          text += name;
          i = end + 1;
          continue;
        }
      }
    }

    if (c === "{" && s.startsWith("{hashtag|", i)) {
      const [sign, afterSign] = readUntil(s, i + 9, "|");
      if (s[afterSign] === "|" && (sign === "#" || sign === "＃")) {
        const [tag, end] = readUntil(s, afterSign + 1, "}");
        if (s[end] === "}" && tag) {
          spans.push({ kind: "hashtag", start: text.length, length: tag.length + 1, tag });
          text += `#${tag}`;
          i = end + 1;
          continue;
        }
      }
    }
    text += c;
    i++;
  }
  return { text, spans };
}

export function mentionHref(urn: string): string | null {
  const org = /^urn:li:(?:organization|company):(\d+)$/.exec(urn);
  return org ? `https://linkedin.example/company/${org[1]}/` : null;
}
export const hasLittleMarkup = (s: string | null | undefined) => !!s && (/@\[[^\]]+\]\(urn:li:/.test(s) || s.includes("{hashtag|"));
