import { headOf, topicFor } from "./nerveseo-engine-keywords.ts";
import { rng } from "./nerveseo-engine-random.ts";
import { cap, capFirst } from "./nerveseo-optimizer-checks-util.ts";

/**
 * Plain article text about any keyword. The ranking pages, the crawled pages and the drafts that Claude
 * "writes" in this demo are put together from these passages, so that every check has real text to read.
 * {k} is the keyword, {K} the keyword as a heading, {h} its head term.
 */
export interface Passage {
  heading: string;
  text: string[];
  list?: string[];
  ordered?: boolean;
  table?: string[][];
}

const STUDY: Passage[] = [
  { heading: "What is {K}?", text: ["{K} is the set of steps a candidate goes through before joining a programme.", "It starts with an application form and ends when the fee is paid and the documents are checked.", "Most universities publish the full timetable on one page, usually between January and March."] },
  { heading: "Eligibility criteria", text: ["Applicants normally need a recognised degree or school certificate in a related subject.", "Minimum marks differ by programme, and reserved categories often have a lower limit.", "Final year students may apply if they can show their results before classes begin."], list: ["A completed degree or school certificate", "The minimum marks set by the university", "A valid entrance exam score where one is asked for"] },
  { heading: "Entrance exams accepted", text: ["CAT, MAT, XAT and CMAT scores are the ones most business schools accept.", "JEE and CUET scores are common for undergraduate study.", "Some universities also run their own test, which is useful for applicants who missed the national dates."], table: [["Exam", "Level", "Usual month"], ["CAT", "Postgraduate", "November"], ["MAT", "Postgraduate", "Four times a year"], ["CUET", "Undergraduate", "May"]] },
  { heading: "Application steps", text: ["Each step has its own deadline, so it helps to keep one list.", "Applicants can save the form and return to it before they submit."], list: ["Register with an email address and phone number", "Fill in the academic history", "Upload the documents", "Pay the application fee", "Book a slot for the interview"], ordered: true },
  { heading: "Documents required", text: ["Universities ask for scans first and check the originals on the day of joining.", "A missing transfer certificate is the most common reason for a delay."], list: ["Mark sheets", "Transfer certificate", "Entrance exam scorecard", "Identity proof", "Passport photographs"] },
  { heading: "Fees and scholarships", text: ["The yearly fee covers tuition, the library and most lab work, while hostel and exam fees are separate.", "Merit scholarships are decided on entrance scores, and need-based support asks for income proof.", "An education loan can cover tuition, hostel and a laptop."] },
  { heading: "Selection process", text: ["Shortlisted candidates are invited to a group discussion and a personal interview.", "The panel looks at academic record, work experience and how clearly a candidate explains a decision.", "Results are sent by email within two to three weeks."] },
  { heading: "Important dates", text: ["Applications open in January and the last date is usually in June.", "The first merit list follows about two weeks after the interviews.", "Classes start in August."], table: [["Stage", "Month"], ["Applications open", "January"], ["Interviews", "April to May"], ["Classes begin", "August"]] },
  { heading: "Career scope after the programme", text: ["Graduates work in finance, marketing, operations, analytics and consulting.", "Placement offices share the list of recruiters and the roles offered each year.", "Accreditation by NAAC and approval by AICTE help when an employer checks a degree."] },
  { heading: "How to choose the right university", text: ["Compare the syllabus, the teaching staff and the placement report before the fee.", "Visit the campus if you can, and talk to a student in the second year.", "Check the approval status on the UGC website."] },
  { heading: "Common mistakes to avoid", text: ["Many applicants send the same statement of purpose to every university.", "Others forget that the exam registration closes months before the university form.", "Keep a copy of every receipt."] },
];
const PRODUCT: Passage[] = [
  { heading: "What is {K}?", text: ["{K} is a term people use when they compare options for the same job.", "The right choice depends on how often you use it and what you want to spend.", "This guide explains the differences in plain words."] },
  { heading: "Who needs {k}", text: ["Beginners look for something simple, while regular users want more control.", "Teams care about shared access and support.", "If you only need it once, renting or a free plan may be enough."] },
  { heading: "How to choose {k}", text: ["Start with the problem you want to solve and write down two or three needs.", "Check the size, the materials or the integrations against that list.", "Read the return policy before you pay."], list: ["Write down what you need", "Set a budget", "Compare three options", "Test before you commit"], ordered: true },
  { heading: "Types of {k}", text: ["Most options fall into entry level, mid range and professional.", "The middle group gives the best value for regular use."], table: [["Type", "Good for", "Price level"], ["Entry level", "Occasional use", "Low"], ["Mid range", "Weekly use", "Medium"], ["Professional", "Daily use", "High"]] },
  { heading: "Key features to compare", text: ["Build quality, ease of use and support matter more than a long feature list.", "Look for a warranty of at least one year.", "A trial period tells you more than a review."], list: ["Ease of use", "Build quality", "Support and warranty", "Total cost over two years"] },
  { heading: "What does {k} cost?", text: ["Prices start low for basic versions and rise with quality and service.", "Add delivery, accessories and upkeep to the price before you compare.", "Seasonal sales are common in January and November."] },
  { heading: "Pros and cons", text: ["The main benefit is the time it saves once it is set up.", "The main drawback is the learning curve in the first week.", "Read recent reviews from people with the same use in mind."] },
  { heading: "Care and maintenance", text: ["A short check each month prevents most problems.", "Follow the manual for cleaning or updates.", "Keep the receipt for warranty claims."] },
  { heading: "Common mistakes to avoid", text: ["Buying on price alone is the most common mistake.", "Others skip the measurements or the system requirements.", "Ask for advice if two options look the same."] },
  { heading: "Alternatives to consider", text: ["Second-hand, shared or simpler options can work just as well.", "Compare them on the same list of needs.", "Switching later is easier if your data or parts are standard."] },
];

const fill = (s: string, keyword: string, head: string) => s.replaceAll("{K}", cap(keyword)).replaceAll("{k}", keyword).replaceAll("{h}", head);

/** Is the keyword about studying? Everything else is treated as something to choose or buy. */
export const isStudy = (keyword: string) => topicFor(keyword).id === "education" || /\b(b ?tech|m ?tech|bba|bca|mca|degree|course|university|college|admission|exam|eligibility|scholarship)s?\b/i.test(keyword);

/** Every passage for a keyword, in the order an article would use them. */
export function passagesFor(keyword: string): Passage[] {
  const topic = topicFor(keyword);
  const head = headOf(keyword, topic);
  const on = (s: string) => capFirst(fill(s, keyword, head));
  return (isStudy(keyword) ? STUDY : PRODUCT).map((p) => ({ ...p, heading: on(p.heading), text: p.text.map(on) }));
}

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) ?? []);
/** The passage that is nearest to a heading or a question, or null when none fits. */
export function passageAbout(keyword: string, text: string): Passage | null {
  const want = words(text);
  for (const w of words(keyword)) want.delete(w);
  let best: Passage | null = null;
  let top = 0;
  for (const p of passagesFor(keyword)) {
    const has = words(`${p.heading} ${p.text.join(" ")} ${(p.list ?? []).join(" ")}`);
    const inHeading = words(p.heading);
    const score = [...want].reduce((n, w) => n + (inHeading.has(w) ? 2 : has.has(w) ? 1 : 0), 0);
    if (score > top) [best, top] = [p, score];
  }
  return best;
}

export function markdownOf(p: Passage, level = 2): string {
  const out = [`${"#".repeat(level)} ${p.heading}`, "", p.text.join(" ")];
  if (p.list) out.push("", ...p.list.map((x, i) => (p.ordered ? `${i + 1}. ${x}` : `- ${x}`)));
  if (p.table) out.push("", `| ${p.table[0].join(" | ")} |`, `| ${p.table[0].map(() => "---").join(" | ")} |`, ...p.table.slice(1).map((r) => `| ${r.join(" | ")} |`));
  return out.join("\n");
}

/** A whole article. `seed` decides which passages it has, so two pages about one keyword differ. */
export function articleFor(keyword: string, seed: string, count = 6): Passage[] {
  const all = passagesFor(keyword);
  const r = rng(`article:${seed}`);
  const picked = new Set(r.sample(all.slice(1), Math.min(count, all.length - 1)));
  return all.filter((p, i) => i === 0 || picked.has(p));
}

/** An answer of 40 to 60 words, for FAQ blocks and opening paragraphs. */
export function answerTo(keyword: string, question: string): string {
  const p = passageAbout(keyword, question) ?? passagesFor(keyword)[0];
  const tail = p.list ? ` In short: ${p.list.slice(0, 3).map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(", ")}.` : " Check the current details on the official page before you decide.";
  return `${p.text.join(" ")}${tail}`;
}
