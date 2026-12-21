import { memo } from "./nerveseo-engine-random.ts";
import type { OptimizerData } from "./nerveseo-optimizer-data.ts";
import { auditDraft } from "./nerveseo-optimizer-agents-run.ts";
import { aiReview } from "./nerveseo-optimizer-ai.ts";
import { researchBrief } from "./nerveseo-optimizer-brief.ts";
import { runCrawl } from "./nerveseo-optimizer-crawl-live.ts";
import { applyFix } from "./nerveseo-optimizer-fixes.ts";
import { checkLinks, checkLive, researchInputOf, runResearch } from "./nerveseo-optimizer-research.ts";
import { BTECH_ARTICLE, HOSTEL_ARTICLE, MBA_ARTICLE, STUDIO_LAB_STORY, STUDIO_PARENT_LETTER } from "./nerveseo-optimizer-seed-texts.ts";
import { saveAnalysis } from "./nerveseo-optimizer-studio.ts";
import { addRevision, createDraft, emptyState, getBundle, getDraft, inputOf, type OptimizerState, reportFor, saveBrief, saveBundle, saveCrawl, setStatus, updateDraft, putRun } from "./nerveseo-optimizer-store.ts";
import type { DraftMeta } from "./nerveseo-optimizer-types.ts";

const SITE = "https://riversideuniversity.demo";
const ORG: DraftMeta["organization"] = { name: "Riverside University", url: `${SITE}/`, logo: `${SITE}/media/logo.png` };

/** The drafts, checks and crawls that are there when the demo opens. Built once, on the first optimizer page. */
const seedState = memo((today: string): OptimizerState => {
  const at = (days: number, hours = 0) => new Date(Date.parse(`${today}T08:40:00Z`) - days * 86_400_000 + hours * 3_600_000).toISOString();
  let s = emptyState();

  // A short page that still has gaps to fill in
  s = createDraft(s, { title: "Hostel Facilities", keyword: "hostel facilities", body: HOSTEL_ARTICLE, slug: "hostel_facilities", url: `${SITE}/campus-life/hostels/`, meta: { db: "IN", robots: "index, follow" } }, { id: "draft-hostel", revision: "rev-hostel-1", at: at(9) });

  // A finished article, improved step by step and published
  const btech = "draft-btech";
  s = createDraft(s, { title: "BTech CSE", keyword: "btech computer science eligibility", body: BTECH_ARTICLE.split("## Frequently asked questions")[0], slug: "btech-cse", meta: { db: "IN", robots: "index, follow" } }, { id: btech, revision: "rev-btech-1", at: at(24) });
  s = saveBundle(s, btech, { research: runResearch(researchInputOf(getDraft(s, btech)), new Date(at(23))) });
  s = addRevision(s, btech, "SERP research: 6 pages analyzed", "research", { id: "rev-btech-2", at: at(23) }).state;
  s = updateDraft(s, btech, { body: BTECH_ARTICLE, title: "BTech Computer Science Eligibility: Marks and Exams", metaDescription: "BTech computer science eligibility explained: subjects, minimum marks, accepted entrance exams and the documents to keep ready before you apply." }, at(21), { id: "rev-btech-3", note: "Edited the draft", kind: "edit" }).state;
  s = updateDraft(s, btech, { slug: "btech-computer-science-eligibility", url: `${SITE}/blog/btech-computer-science-eligibility/`, meta: { author: { name: "Dr. Kavita Menon", credentials: "Professor of Computer Science, 14 years in admissions panels", bio: "Kavita Menon teaches computer science at Riverside University and has sat on its admissions panel since 2012.", url: `${SITE}/schools/kavita-menon/` }, organization: ORG, canonical: `${SITE}/blog/btech-computer-science-eligibility/`, featuredImage: `${SITE}/media/cs-lab.webp`, cta: { text: "Start your application", url: `${SITE}/admissions/how-to-apply/` }, pageType: "guide", funnel: "consideration" } }, at(20), { id: "rev-btech-4", note: "Updated author and publisher", kind: "edit" }).state;
  for (let pass = 0; pass < 2; pass++) {
    let cur = inputOf(getDraft(s, btech));
    for (const o of reportFor(s, getDraft(s, btech), new Date(at(20))).findings.flatMap((f) => f.fixes ?? [])) if (o.safe && o.fix) cur = applyFix(cur, o.fix).draft;
    s = updateDraft(s, btech, cur, at(19)).state;
  }
  s = addRevision(s, btech, "Applied safe fixes", "fix", { id: "rev-btech-5", at: at(19) }).state;
  s = saveBundle(s, btech, { links: checkLinks(getDraft(s, btech), new Date(at(18))) });
  s = saveBundle(s, btech, { ai: aiReview(inputOf(getDraft(s, btech)), getBundle(s, btech).research, reportFor(s, getDraft(s, btech)), at(18)) });
  s = updateDraft(s, btech, { meta: { publishedAt: at(17).slice(0, 10), modifiedAt: at(17).slice(0, 10) } }, at(17)).state;
  s = setStatus(s, btech, "published", at(17));
  s = saveBundle(s, btech, { live: checkLive(getDraft(s, btech), new Date(at(16))) });
  s = addRevision(s, btech, "Published", "publish", { id: "rev-btech-6", at: at(17) }).state;

  // The draft that opens first: researched, half improved, with an agent audit
  const mba = "draft-mba";
  s = createDraft(s, { title: "MBA Admission", keyword: "mba admission process", body: MBA_ARTICLE.split("## Placements")[0], slug: "mba-admission", url: `${SITE}/blog/mba-admission/`, meta: { db: "IN", robots: "index, follow", organization: ORG } }, { id: mba, revision: "rev-mba-1", at: at(6) });
  s = saveBundle(s, mba, { research: runResearch(researchInputOf(getDraft(s, mba)), new Date(at(5))) });
  s = addRevision(s, mba, "SERP research: 6 pages analyzed", "research", { id: "rev-mba-2", at: at(5) }).state;
  s = updateDraft(s, mba, { body: MBA_ARTICLE, title: "MBA Admission Process 2026 at Riverside University", keywords: ["mba eligibility", "mba entrance exam"], metaDescription: "Find out how the MBA admission process works at Riverside University, with eligibility, entrance exams, fees and the steps to apply." }, at(3), { id: "rev-mba-3", note: "Edited the draft", kind: "edit" }).state;
  const draft = getDraft(s, mba);
  s = putRun(s, auditDraft(inputOf(draft), reportFor(s, draft, new Date(at(2))), getBundle(s, mba), { id: "run-mba-1", draftId: mba }, new Date(at(2))));

  s = saveBrief(s, { id: "brief-scholarship", keyword: "mba scholarships", db: "IN", brief: { ...researchBrief("mba scholarships", "IN", runResearch({ keyword: "mba scholarships", db: "IN" }, new Date(at(12)))), createdAt: at(12) }, draftId: null, createdAt: at(12) });
  s = saveCrawl(s, runCrawl("crawl-riverside-1", SITE, 25, new Date(at(4)), 96));

  s = saveAnalysis(s, { title: "Robotics lab story", text: STUDIO_LAB_STORY }, { id: "doc-lab", at: at(8) }).state;
  s = saveAnalysis(s, { title: "Letter to parents", text: STUDIO_PARENT_LETTER }, { id: "doc-letter", at: at(3) }).state;
  return s;
}, 2);

/** The optimizer's state: the samples until something is changed, then what the user made of them. */
export const optimizerState = (d: { optimizer: OptimizerData }): OptimizerState => d.optimizer.state ?? seedState(new Date().toISOString().slice(0, 10));
