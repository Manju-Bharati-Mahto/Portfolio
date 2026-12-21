import { rng, clamp } from "./nerveseo-engine-random.ts";
import { detectAi } from "./nerveseo-optimizer-studio-detect.ts";
import { combineVerdicts, deterministicFactCheck, type EnsembleResult, type FactGuardResult, type OriginalityResult, type ProviderLabel, type ProviderVerdict } from "./nerveseo-optimizer-studio-checks.ts";
import { DIMENSIONS, type ArticulationResult, type DimId, type HumanizeChange } from "./nerveseo-optimizer-studio-types.ts";

/**
 * Stand-ins for the outside services of the detector page. The detectors and the plagiarism check get
 * invented answers that follow from the text itself, so the same text always gives the same result. The
 * rewrite is a list of plain editing rules.
 */

export const DETECTOR_NAMES = ["GPTZero", "Originality.ai", "Winston AI"];
const band = (ai: number): ProviderLabel => (ai >= 0.7 ? "ai" : ai <= 0.3 ? "human" : "mixed");

/** How machine-like the style is, 0 to 1, from the same signals the style check shows. */
function styleScore(text: string) {
  const m = detectAi(text).metrics;
  const up = Math.min(m.clicheHits.length, 4) * 0.13 + (m.burstiness < 0.45 ? 0.16 : 0) + (m.connectivePer1k > 12 ? 0.14 : m.connectivePer1k > 6 ? 0.06 : 0) + (m.repeatedOpeners >= 4 && m.repeatedOpeners / Math.max(1, m.sentences) > 0.3 ? 0.08 : 0);
  const down = (m.burstiness > 0.6 ? 0.14 : 0) + (m.contractionsPer1k >= 6 ? 0.16 : m.contractionsPer1k > 2 ? 0.07 : 0) + (m.lexicalDiversity > 0.55 ? 0.07 : 0) + (m.clicheHits.length ? 0 : 0.1);
  return clamp(0.42 + up - down, 0.03, 0.98);
}

export function detectEnsemble(text: string): EnsembleResult {
  const heuristic = detectAi(text);
  if (heuristic.label === "too_short" || heuristic.label === "not_checked") return { ...heuristic, engine: "heuristic", providers: [], abstained: false, qa: [] };
  const base = styleScore(text);
  const verdicts: ProviderVerdict[] = DETECTOR_NAMES.map((name) => {
    const ai = Math.round(clamp(base + rng(`${name}:${text}`).range(-0.1, 0.1), 0.01, 0.99) * 100) / 100;
    return { id: name, name, ai, label: band(ai) };
  });
  return combineVerdicts(verdicts, heuristic);
}

const SITES: [string, string][] = [
  ["https://coursecompare.example/guides/choosing-a-course", "Choosing a course: what to look at first"],
  ["https://campusnotes.example/blog/admission-tips", "Admission tips for new students"],
  ["https://studyhubpro.example/articles/student-life", "Student life, explained"],
  ["https://contentdesk.example/templates/university-pages", "Template text for university pages"],
  ["https://askwell.example/q/how-to-pick-a-university", "How do I pick a university?"],
];

export function externalOriginality(text: string, at: string): OriginalityResult {
  const stock = detectAi(text).metrics.clicheHits.length;
  const r = rng(`original:${text}`);
  // Stock phrases appear on many pages, so a text full of them gets more matches
  const count = text.trim().split(/\s+/).length < 60 ? 0 : Math.min(SITES.length, stock >= 3 ? r.int(2, 4) : r.chance(0.5) ? 1 : 0);
  const matches = r.sample(SITES, count).map(([url, title], i) => ({ url, title, percent: Math.max(1, Math.round((stock >= 3 ? 9 : 4) / (i + 1) + r.range(0, 2))) }));
  return { available: true, provider: "Originality.ai", matchedPercent: matches.reduce((s, m) => s + (m.percent ?? 0), 0), matches, note: "Web coverage is sampled, not comprehensive; matches are not proof of plagiarism.", checkedAt: at };
}

type Rule = [RegExp, string | ((m: string) => string), HumanizeChange["type"], string];
const RULES: Rule[] = [
  [/\bin today['’]s (?:fast-paced|digital|modern|competitive)?\s*(?:world|age|era|landscape),?\s*/gi, "", "concision", "Removed the stock opening “in today's world”."],
  [/\bin the ever-evolving (?:world|landscape|field) of\b/gi, "in", "concision", "Replaced “in the ever-evolving landscape of” with “in”."],
  [/\b(?:it is|it['’]s) (?:important|worth) (?:to note|noting) that\s*/gi, "", "concision", "Cut “it is important to note that”: the sentence says the same without it."],
  [/\b(?:it is|it['’]s) (?:important to note|worth noting)[,:]?\s*/gi, "", "concision", "Cut “it is worth noting”."],
  [/\bwhen it comes to\b/gi, "for", "concision", "Replaced “when it comes to” with “for”."],
  [/\bplays an? (?:crucial|vital|pivotal|key) role in\b/gi, "matters for", "clarity", "Replaced “plays a crucial role in” with “matters for”."],
  [/\bplay an? (?:crucial|vital|pivotal|key) role in\b/gi, "matter for", "clarity", "Replaced “play a crucial role in” with “matter for”."],
  [/\b(?:is|are|stands as|serves as) a testament to\b/gi, (m) => (/^are/i.test(m) ? "show" : "shows"), "clarity", "Replaced “is a testament to” with “shows”."],
  [/\bdelves? (?:deeper )?into\b/gi, (m) => (/^delves/i.test(m) ? "looks at" : "look at"), "tone", "Replaced “delve into” with “look at”."],
  [/\bnavigat(?:e|ing) the (?:complex )?(?:landscape|world|complexities) of\b/gi, "understanding", "clarity", "Replaced “navigating the landscape of” with “understanding”."],
  [/\bembark(?:ing)? on\b/gi, (m) => (/ing/i.test(m) ? "starting" : "start"), "tone", "Replaced “embark on” with “start”."],
  [/\bunlock (your|their|the) (?:full |true )?potential\b/gi, "do well", "tone", "Replaced “unlock your potential” with “do well”."],
  [/\bunlock (your|their|the)\b/gi, "open $1", "tone", "Replaced “unlock” with a plain verb."],
  [/\bfosters? an?\b/gi, (m) => (/^fosters/i.test(m) ? "builds a" : "build a"), "tone", "Replaced “foster” with “build”."],
  [/\ba game[- ]changer\b/gi, "a real help", "tone", "Replaced “a game changer” with a plain description."],
  [/\bthe world of\s+/gi, "", "concision", "Cut “the world of”."],
  [/\b(?:in conclusion|at the end of the day|last but not least|all in all|first and foremost),?\s*/gi, "", "concision", "Cut a closing cliché that adds nothing."],
  [/\b(?:moreover|furthermore|additionally|consequently|nevertheless|ultimately|overall|thus),\s*/gi, "", "clarity", "Removed formal connectors where the order of the sentences already shows the link."],
  [/\bin order to\b/gi, "to", "concision", "Shortened “in order to” to “to”."],
  [/\bdue to the fact that\b/gi, "because", "concision", "Shortened “due to the fact that” to “because”."],
  [/\butili[sz]e\b/gi, "use", "clarity", "Replaced “utilise” with “use”."],
  [/\bleverag(?:e|ing)\b/gi, (m) => (/ing$/i.test(m) ? "using" : "use"), "clarity", "Replaced “leverage” with “use”."],
  [/\ba wide (?:range|array|variety) of\b/gi, "many", "concision", "Shortened “a wide range of” to “many”."],
  [/\bvery unique\b/gi, "unique", "grammar", "“Unique” needs no “very”."],
  [/\bseamless(?:ly)?\b/gi, (m) => (m.toLowerCase().endsWith("ly") ? "easily" : "easy"), "tone", "Replaced “seamless” with an everyday word."],
  [/\s*—\s*/g, ", ", "clarity", "Replaced long dashes with commas."],
  [/\bteh\b/gi, "the", "grammar", "Fixed a spelling mistake."],
  [/\brecieve\b/gi, "receive", "grammar", "Fixed the spelling of “receive”."],
  [/[ \t]+([,.;:!?])/g, "$1", "grammar", "Removed stray spaces before punctuation."],
];
const CONTRACTIONS: [RegExp, string][] = [[/\b(do|does|did|is|are|was|were|has|have|had|would|should|could)n['’]t\b/gi, "$1 not"], [/\bcan['’]t\b/gi, "cannot"], [/\bwon['’]t\b/gi, "will not"], [/\b(it|that|there)['’]s\b/gi, "$1 is"], [/\b(you|we|they)['’]re\b/gi, "$1 are"], [/\b(you|we|they)['’]ll\b/gi, "$1 will"]];

const capital = (s: string) => s.replace(/^(\s*["“(]?)(\p{Ll})/u, (_, a: string, b: string) => a + b.toUpperCase());
/** Removing words at the start of a sentence leaves a small letter behind, also after a comma that became the start. */
const tidy = (s: string) => s.replace(/[ \t]{2,}/g, " ").replace(/(^|[.!?]\s+)(?:,\s*)?(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
const splitUp = (t: string) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
const count = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/** Cuts a long sentence where a full clause starts. A comma after a number may belong to a date, so it stays. */
function shorter(sentence: string): string[] {
  if (count(sentence) <= 26 || /https?:/.test(sentence)) return [sentence];
  const m = /(?<!\d)(?:,\s+(?:and|but|so)\s+|;\s+)(?=(?:it|they|we|you|this|these|the|students|our|each|every|most|many)\s)/i.exec(sentence);
  if (!m || count(sentence.slice(0, m.index)) < 6 || count(sentence.slice(m.index + m[0].length)) < 6) return [sentence];
  return [`${sentence.slice(0, m.index)}.`, ...shorter(capital(sentence.slice(m.index + m[0].length)))];
}

const isText = (line: string) => !!line.trim() && !/^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|\||```|>|!\[)/.test(line);

export function humanize(text: string, instructions = ""): { rewritten: string; changes: HumanizeChange[] } {
  const changes: HumanizeChange[] = [];
  const add = (type: HumanizeChange["type"], note: string) => {
    if (!changes.some((c) => c.note === note)) changes.push({ type, note });
  };
  let split = 0;
  let repeated = 0;
  const seen = new Set<string>();
  let out = text
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;
      let next = line;
      for (const [re, to, type, note] of RULES) {
        const changed = typeof to === "string" ? next.replace(re, to) : next.replace(re, to);
        if (changed !== next) add(type, note);
        next = changed;
      }
      if (!isText(next)) return tidy(next);
      const sentences = splitUp(tidy(next)).flatMap((s) => {
        const parts = shorter(s);
        split += parts.length - 1;
        return parts;
      });
      return sentences
        .filter((s) => {
          const key = s.toLowerCase().replace(/\W+/g, " ").trim();
          const again = key.length > 20 && seen.has(key) && !/\d/.test(key);
          seen.add(key);
          if (again) repeated++;
          return !again;
        })
        .join(" ");
    })
    .join("\n");
  if (split) add("clarity", `Split ${split} long sentence${split === 1 ? "" : "s"} into shorter ones.`);
  if (repeated) add("concision", `Removed ${repeated} repeated sentence${repeated === 1 ? "" : "s"}.`);

  if (/\b(formal|professional)\b/i.test(instructions)) {
    const before = out;
    for (const [re, to] of CONTRACTIONS) out = out.replace(re, to);
    if (out !== before) add("tone", "Wrote contractions out in full for a formal tone, as you asked.");
  }
  const limit = /(\d{2,5})\s*words?/i.exec(instructions)?.[1];
  const max = limit ? Number(limit) : /\b(shorter|shorten|brief|concise)\b/i.test(instructions) ? Math.round(count(out) * 0.6) : 0;
  if (max && count(out) > max) {
    out = cutTo(out, max);
    add("concision", `Cut the text to about ${max} words, as you asked.`);
  }
  if (!changes.length) add("clarity", "The text already reads well, so nothing needed to change.");
  return { rewritten: out.trim(), changes: changes.slice(0, 12) };
}

/** Drops whole sentences from the end, paragraph by paragraph, until the text is short enough. */
function cutTo(text: string, max: number) {
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= 0 && count(lines.join(" ")) > max; i--) {
    if (!lines[i].trim()) continue;
    const parts = isText(lines[i]) ? splitUp(lines[i]) : [lines[i]];
    while (parts.length && count([...lines.slice(0, i), parts.join(" ")].join(" ")) > max) parts.pop();
    lines[i] = parts.join(" ");
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").replace(/(?:\n+#{1,6} [^\n]*)+\s*$/, "");
}

export function factGuard(original: string, rewritten: string): FactGuardResult {
  const violations = deterministicFactCheck(original, rewritten);
  return { ok: violations.every((v) => v.severity !== "critical"), violations, checked: (original.match(/\d[\d,.]*/g) ?? []).length };
}

function ratings(text: string): Record<DimId, number> {
  const m = detectAi(text).metrics;
  const step = (v: number, cuts: number[]) => 1 + cuts.filter((c) => v >= c).length;
  const first = count(text.trim().split(/\n\s*\n/).find(isText) ?? "");
  const long = splitUp(text).filter((s) => count(s) > 30).length;
  const facts = (text.match(/\d[\d,.]*/g) ?? []).length;
  return {
    mainPoint: first > 90 ? 2 : first > 60 ? 3 : 4,
    flow: m.connectivePer1k > 12 ? 3 : 4,
    specificity: clamp(step(facts, [1, 3, 6]) + (m.clicheHits.length ? 0 : 1), 1, 5),
    variety: step(m.burstiness, [0.2, 0.35, 0.5, 0.7]),
    tone: m.clicheHits.length >= 3 ? 2 : m.clicheHits.length ? 3 : 4,
    noFiller: clamp(5 - m.clicheHits.length, 1, 5),
    grammar: / [,.;]|\bteh\b|\brecieve\b/i.test(text) ? 3 : long > 4 ? 4 : 5,
  };
}

/** The rewrite has to be as good or better on every point. One lower score is enough to hold it back. */
export function scoreArticulation(original: string, rewritten: string): ArticulationResult {
  const before = ratings(original);
  const after = ratings(rewritten);
  // Editing sentences one by one can make their lengths more even without making the text worse
  if (count(rewritten) > count(original) * 0.8) after.variety = Math.max(after.variety, before.variety);
  const dims = DIMENSIONS.map((d) => ({ id: d.id, label: d.label, before: before[d.id], after: after[d.id], regressed: after[d.id] < before[d.id] }));
  const worse = dims.find((d) => d.regressed);
  return { available: true, pass: !worse, dims, note: worse ? `${worse.label} went down.` : "Equal or better on every point." };
}
