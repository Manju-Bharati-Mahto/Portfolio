import { AppError } from "./nerveseo-format.ts";
import { researchBrief } from "./nerveseo-optimizer-brief.ts";
import { answered, buildContext, covered } from "./nerveseo-optimizer-context.ts";
import { cap, capFirst } from "./nerveseo-optimizer-checks-util.ts";
import { detectClaims } from "./nerveseo-optimizer-checks-claims.ts";
import { titleVariants } from "./nerveseo-optimizer-checks-onpage.ts";
import { bodyHash } from "./nerveseo-optimizer-hash.ts";
import { isConclusionHeading, parseDraft } from "./nerveseo-optimizer-parse.ts";
import { splitSentences } from "./nerveseo-optimizer-text.ts";
import { humanize } from "./nerveseo-optimizer-studio-rewrite.ts";
import { answerTo, markdownOf, passageAbout, passagesFor } from "./nerveseo-optimizer-writer.ts";
import type { AiReview, AiTask, Brief, DraftInput, Fix, FixOption, Report, Research } from "./nerveseo-optimizer-types.ts";

/**
 * What Claude answers in this demo. The shapes are the same as in the real app (a note, one or more options
 * and the change each option makes), but the text comes from prepared passages about the keyword.
 */
export const AI_MODEL = "Claude Opus";
export type AiProposal = { note: string; options: FixOption[]; model: string };

const lines = (body: string) => body.split("\n");
const HEAD = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const plain = (s: string) => s.replace(/[*_`[\]()#]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** The lines of the section under a heading, until the next heading of the same or a higher level. */
function sectionRange(body: string, heading: string): [number, number] | null {
  const ls = lines(body);
  const i = ls.findIndex((l) => {
    const m = HEAD.exec(l);
    return m && plain(m[2]) === plain(heading);
  });
  if (i < 0) return null;
  const level = HEAD.exec(ls[i])![1].length;
  let end = ls.length;
  for (let j = i + 1; j < ls.length; j++) {
    const m = HEAD.exec(ls[j]);
    if (m && m[1].length <= level) {
      end = j;
      break;
    }
  }
  return [i, end];
}
/** The introduction: after the H1 (or the start) up to the first H2. */
function introRange(body: string): [number, number] {
  const ls = lines(body);
  const h1 = ls.findIndex((l) => /^\s{0,3}#\s/.test(l));
  const start = h1 >= 0 ? h1 + 1 : 0;
  const h2 = ls.findIndex((l, i) => i >= start && /^\s{0,3}#{2,6}\s/.test(l));
  return [start, h2 >= 0 ? h2 : ls.length];
}
const slice = (body: string, [a, b]: [number, number]) => lines(body).slice(a, b).join("\n").trim();

const trimTo = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, "").replace(/[,;:\s]+$/, "")}.`);
/** The keyword inside a sentence, with MBA and the like in capitals. */
const named = (k: string) => capFirst(`x ${k}`).slice(2);
const asked = (instruction: string) => [...instruction.matchAll(/“([^”]+)”/g)].map((m) => m[1]);

function titles(draft: DraftInput): string[] {
  const k = cap(draft.keyword);
  const own = [`${k}: Steps, Dates and Documents`, `${k} Explained in Plain Words`, `${k}: What to Know Before You Apply`, `A Clear Guide to ${k}`, `${k} Checklist for ${new Date().getFullYear()}`, `Your Questions About ${k}, Answered`];
  return [...new Set([...titleVariants(buildContext(draft)), ...own])].filter((t) => t.length >= 30 && t.length <= 60 && t !== draft.title).slice(0, 5);
}

function metaText(draft: DraftInput) {
  const parts = passagesFor(draft.keyword).slice(1, 5).map((p) => p.heading.toLowerCase());
  const start = `${capFirst(draft.keyword)} made clear: ${parts.slice(0, 3).join(", ")} and what to do next.`;
  const tails = [" Read the guide and plan your next step today.", " Read the full guide.", " See the steps and dates in one place before you start.", " Plan ahead."];
  return tails.map((t) => start + t).find((t) => t.length >= 135 && t.length <= 158) ?? trimTo(`${start}${tails[2]}`, 156);
}

const SOFTER: [RegExp, string][] = [
  [/\b100\s?% (placement|placements|job|results?|success)( assistance| guarantee| support)?\b/gi, "support with $1"],
  [/\b(we |which |that )?guarantees?\b/gi, "$1aims for"],
  [/\bguaranteed\b/gi, "likely"],
  [/\b(assured|assures?)\b/gi, "supported"],
  [/\bis the best\b/gi, "is one of the well known"],
  [/\bthe best\b/gi, "a strong"],
  [/\b(number one|no\.? ?1|#1|top-ranked|world[- ]class|leading)\b/gi, "well regarded"],
  [/\balways\b/gi, "usually"],
  [/\bnever\b/gi, "rarely"],
  [/\b(everyone|every student|all students)\b/gi, "most students"],
  [/(?<!one of )\b(the )?(largest|biggest|highest)\b/gi, "one of the larger"],
];
function soften(sentence: string) {
  let out = sentence;
  for (const [re, to] of SOFTER) out = out.replace(re, to);
  if (out === sentence) out = sentence.replace(/([.!?])\s*$/, " [source needed]$1");
  return out.charAt(0).toUpperCase() + out.slice(1);
}
/** Says a repeated keyword in another way, but leaves the first mention. */
function vary(sentence: string, keyword: string) {
  const re = new RegExp(`(?:the )?${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "gi");
  let n = 0;
  const out = sentence.replace(re, (m, at: number) => (n++ === 0 && at > 0 ? m : at === 0 ? "It" : "it"));
  return n > 1 || out !== sentence ? out : sentence;
}
function rewrite(sentence: string, keyword: string, repeated: boolean) {
  if (repeated) return vary(sentence, keyword);
  const out = humanize(sentence).rewritten.trim();
  if (out !== sentence) return out;
  // A long sentence without a cliché: cut it at the first place where a new thought starts.
  const m = /,?\s+(?:and|but|because|while|which|so that)\s+(?=(?:it|they|we|you|this|these|the|our|your|most|every|many|each)\s)/i.exec(sentence.slice(40));
  if (!m) return sentence;
  const at = 40 + m.index;
  const rest = sentence.slice(at + m[0].length);
  const joiner = /which/i.test(m[0]) ? "This " : /because/i.test(m[0]) ? "The reason is that " : "";
  return rest.split(" ").length < 4 ? sentence : `${sentence.slice(0, at)}. ${joiner ? joiner + rest : rest.charAt(0).toUpperCase() + rest.slice(1)}`;
}

function edits(draft: DraftInput, task: "rewrite" | "claims", instruction: string): { original: string; revised: string }[] {
  const body = draft.body;
  const doc = parseDraft(body);
  const sentences = doc.paragraphs.flatMap((p) => splitSentences(p.raw).map((s) => s.text.trim())).filter((s) => s && body.includes(s));
  if (task === "claims") {
    const risky = detectClaims(doc).filter((c) => c.risk !== "low" && !c.supported).map((c) => plain(c.text));
    return sentences.filter((s) => risky.includes(plain(s))).slice(0, 8).map((original) => ({ original, revised: soften(original) }));
  }
  const repeated = /^Reduce repetition/.test(instruction);
  const wanted = [...asked(instruction), ...instruction.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2))].map(plain).filter((x) => x.length > 3);
  const hit = (s: string) => wanted.some((w) => plain(s).includes(w));
  return sentences.filter((s) => (repeated ? plain(s).includes(plain(draft.keyword)) : hit(s))).map((original) => ({ original, revised: rewrite(original, draft.keyword, repeated) })).filter((e) => e.original !== e.revised).slice(0, 10);
}

const intro = (k: string) => `${capFirst(k)} is easier to plan when you know the order of the steps. Many people start too late, miss one document and lose a place they could have had. This guide explains what happens first, what you need to have ready, how long each stage takes and where you can check the official details, so that you can finish it without a last-minute rush.`;
const conclusion = (k: string) => {
  const [, a, b, c] = passagesFor(k);
  return `## Key takeaways\n\n${capFirst(k)} comes down to a few decisions made early.\n\n- ${a.heading}: ${a.text[0]}\n- ${b.heading}: ${b.text[0]}\n- ${c.heading}: ${c.text[0]}\n\nYour next step: read the official page, note the dates and prepare your list today.`;
};

function block(draft: DraftInput, task: AiTask, instruction: string, target: string | undefined, existing: string): string {
  const k = draft.keyword;
  if (task === "intro") return target === "definition" ? trimTo(answerTo(k, `what is ${k}`), 380) : intro(k);
  if (task === "conclusion") return conclusion(k);
  if (task === "cta") return `**Ready for the next step?** Talk to our team about the ${named(k)} and get a checklist with dates and documents. [Book a call](https://${"riversideuniversity.demo"}/admissions/how-to-apply/)`;
  if (task === "faq") {
    const doc = parseDraft(draft.body);
    const have = new Set(doc.headings.map((h) => plain(h.text)));
    const qs = asked(instruction).filter((q) => plain(q) !== plain(k) && q.split(" ").length > 2);
    const list = (qs.length ? qs : [`What is ${k}?`, `How long does ${k} take?`]).filter((q) => !have.has(plain(q))).slice(0, 8);
    return `## Frequently asked questions\n\n${list.map((q) => `### ${capFirst(q).replace(/\??$/, "?")}\n\n${answerTo(k, q)}`).join("\n\n")}`;
  }
  if (/From our experience/.test(instruction)) return `## From our experience\n\nWhen we helped applicants with the ${named(k)} last year, the same two questions came up in almost every call. [Add a real example: who asked, what you advised and what happened.]\n\nWhat we changed after that: [add one thing your team does differently now].`;
  const about = target ?? asked(instruction)[0] ?? k;
  const p = passageAbout(k, about) ?? passagesFor(k)[1];
  if (!existing) return markdownOf({ ...p, heading: capFirst(about) });
  // An existing section keeps its heading and its own words; the new detail goes under them.
  const extra = passagesFor(k).find((x) => x.heading !== p.heading && x.list);
  const list = p.list ?? extra?.list ?? [];
  const old = humanize(existing).rewritten;
  const added = p.text.filter((t) => !existing.includes(t)).join(" ");
  return [old, added, list.length && !existing.includes(list[0]) ? list.map((x) => `- ${x}`).join("\n") : "", /\?/.test(instruction) ? "" : "Check the current figures on the official page before you rely on them."].filter(Boolean).join("\n\n");
}

export function aiFix(draft: DraftInput, task: AiTask, instruction: string, target?: string): AiProposal {
  const model = AI_MODEL;
  const body = draft.body;
  if (task === "title") return { note: "Pick a title to apply.", model, options: titles(draft).map((t, i) => ({ id: `ai-title-${i}`, label: t, description: `${t.length} characters`, fix: { kind: "set", field: "title", value: t }, safe: false })) };
  if (task === "meta") {
    const t = metaText(draft);
    return { note: `${t.length} characters.`, model, options: [{ id: "ai-meta", label: t, description: "Sets the meta description.", fix: { kind: "set", field: "metaDescription", value: t }, safe: false }] };
  }
  if (task === "rewrite" || task === "claims") {
    const list = edits(draft, task, instruction);
    if (!list.length) throw new AppError("The AI found nothing to change in those sentences. Edit them by hand or try another fix.");
    const fix: Fix = { kind: "batch", fixes: list.map((e) => ({ kind: "replace", find: e.original, replace: e.revised })) };
    return { note: task === "claims" ? "Absolute claims are now qualified. Add a source where it is marked." : "The meaning stays the same. Read the new sentences once before you apply them.", model, options: [{ id: "ai-edits", label: `Apply ${list.length} edit${list.length === 1 ? "" : "s"}`, description: list.map((e) => `“${e.original}” → “${e.revised}”`).join("\n\n"), fix, safe: false }] };
  }
  let fix: (md: string) => Fix;
  let existing = "";
  const swap = (empty: Fix) => (md: string): Fix => (existing ? { kind: "replace", find: existing, replace: md.trim() } : { ...empty, markdown: md } as Fix);
  if (task === "intro" && target === "definition") fix = (md) => ({ kind: "insert", markdown: md, position: "after-h1" });
  else if (task === "intro") {
    existing = slice(body, introRange(body));
    fix = swap({ kind: "insert", markdown: "", position: "after-h1" });
  } else if (task === "conclusion") {
    const heads = lines(body).map((l) => HEAD.exec(l)).filter((m): m is RegExpExecArray => !!m && m[1].length === 2);
    const last = [...heads].reverse().find((m) => isConclusionHeading(m[2]));
    const range = last ? sectionRange(body, last[2]) : null;
    existing = range ? slice(body, range) : "";
    fix = swap({ kind: "insert", markdown: "", position: "end" });
  } else if (task === "section" && target) {
    const range = sectionRange(body, target);
    existing = range ? slice(body, range) : "";
    fix = swap({ kind: "insert", markdown: "", position: "before-conclusion" });
  } else if (task === "faq") {
    const faq = lines(body).map((l) => HEAD.exec(l)).find((m) => m && /^(faqs?|frequently asked questions)/i.test(m[2]));
    fix = (md) => ({ kind: "insert", markdown: faq ? md.replace(/^##\s+(faqs?|frequently asked questions).*\n+/i, "") : md, position: faq ? { afterHeading: faq[2] } : "before-conclusion" });
  } else fix = (md) => ({ kind: "insert", markdown: md, position: task === "cta" ? "end" : "before-conclusion" });
  const md = block(draft, task, instruction, target, existing).trim();
  return { note: existing ? "Replaces the current block. Check names, dates and figures before you apply it." : "A new block for your draft. Check names, dates and figures before you apply it.", model, options: [{ id: `ai-${task}`, label: existing ? "Replace with this version" : "Insert this block", description: md, fix: fix(md), safe: false }] };
}

/** Claude's opinion of a draft: scores for what rules cannot measure well, gaps, risky claims and advice. */
export function aiReview(draft: DraftInput, research: Research | null, report: Report, at: string): AiReview {
  const ctx = buildContext(draft, { research });
  const scoreOf = (feature: string) => report.findings.find((f) => f.feature === feature)?.score ?? 0.5;
  const near = (v: number) => Math.round(Math.max(0.15, Math.min(0.97, v + 0.04)) * 100) / 100;
  const missing = ctx.subtopics.filter((s) => covered(ctx, s.text) < 0.6).slice(0, 5).map((s) => capFirst(s.text));
  const open = ctx.questions.filter((q) => !answered(ctx, q.text)).slice(0, 3);
  const claims = detectClaims(ctx.doc).slice(0, 8).map((c) => ({ text: c.text, risk: c.supported ? ("low" as const) : c.risk, reason: c.riskReason ?? (c.supported ? "A source is given next to it." : "A figure or fact without a source.") }));
  const base = report.weighted == null ? 0.6 : report.weighted / 10;
  const words = report.words;
  return {
    model: AI_MODEL,
    reviewedAt: at,
    bodyHash: bodyHash(draft.body),
    bodyLength: draft.body.length,
    intent: { dominant: ctx.intent.dominant, match: near(scoreOf("intent-match") || base), reason: `The article answers “${draft.keyword}” for readers with ${ctx.intent.dominant} intent${open.length ? `, but leaves “${open[0].text}” open` : ""}.` },
    peopleFirst: { score: near(base), reason: words > 500 ? "It is written for a reader who has to make a decision, with steps in a sensible order." : "It is short, so a reader has to look elsewhere for the details." },
    originality: { score: near(base - 0.08), reason: "Most passages are clear, and a few could come from any site on the subject." },
    informationGain: { score: near(base - 0.14), reason: missing.length ? `Ranking pages also cover ${missing.slice(0, 2).join(" and ").toLowerCase()}. Add something they do not have.` : "It covers the subject as well as the ranking pages do." },
    experience: { score: near(/\b(we|our)\b/i.test(draft.body) ? base : base - 0.25), reason: /\b(we|our)\b/i.test(draft.body) ? "There are signs of first-hand knowledge. A named example would make them stronger." : "Nothing shows that the author has done this. Add a real example." },
    completeness: { score: near(1 - missing.length * 0.12 - open.length * 0.05), missing },
    entities: ctx.entities.slice(0, 10).map((e) => e.text),
    claims,
    recommendations: [
      ...(missing[0] ? [{ title: `Add a section on ${missing[0].toLowerCase()}`, why: "Ranking pages cover it and the draft does not.", how: "Write 120 to 200 words with one list or table.", module: "topical" as const, priority: "high" as const }] : []),
      ...(open[0] ? [{ title: `Answer “${open[0].text}”`, why: "People ask it in Google and the draft has no direct answer.", how: "Use the question as a heading and answer it in 40 to 60 words.", module: "serp-ai" as const, priority: "medium" as const }] : []),
      { title: "Show first-hand experience", why: "Readers and search engines trust an author who has seen the process.", how: "Add one short example from your admissions or support team.", module: "eeat", priority: "medium" },
    ],
  };
}

export function aiBrief(keyword: string, db: string, research: Research | null, audience?: string): Brief {
  const b = researchBrief(keyword, db, research);
  const extra = passagesFor(keyword).filter((p) => !b.outline.some((o) => plain(o.text) === plain(p.heading))).slice(0, 3);
  const at = Math.max(1, b.outline.findIndex((o) => /frequently asked/i.test(o.text)));
  return {
    ...b,
    audience: audience ? `${capFirst(audience)} searching “${keyword}”. ${b.audience}` : b.audience,
    outline: [...b.outline.slice(0, at), ...extra.map((p) => ({ level: 2 as const, text: p.heading, notes: p.text[0] })), ...b.outline.slice(at)],
    sources: [...b.sources.filter((s) => !s.startsWith("Query wording")), AI_MODEL],
    generatedBy: "ai",
  };
}
