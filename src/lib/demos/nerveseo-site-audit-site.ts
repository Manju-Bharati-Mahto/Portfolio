import { hash, memo, slugify, topicFor, unit } from "./nerveseo-engine.ts";

/** One address of an invented website, before anybody crawls it. */
export interface SiteNode {
  path: string;
  name: string;
  /** Path of the page that links here in the menu or the list it belongs to */
  parent: string | null;
  depth: number;
  kind: "home" | "hub" | "page" | "article";
  /** Set when the address does not simply answer with a page */
  answer?: { status: 301 | 302; to: string } | { status: 404 } | { status: 500 } | { blocked: true };
  hidden?: "noindex" | "orphan";
  lang?: string;
}
type Section = [slug: string, name: string, pages: string[]];

const SCHOOLS = ["Engineering", "Management", "Law", "Design", "Computer Applications", "Pharmacy", "Nursing", "Agriculture", "Arts", "Applied Sciences"];
const PROGRAMS = ["B.Tech Computer Science", "B.Tech Mechanical", "B.Tech Civil", "B.Tech Artificial Intelligence", "B.Tech Electronics", "MBA Finance", "MBA Marketing", "MBA Business Analytics", "MBA Human Resources", "BBA", "BBA LLB", "BA LLB", "LLM", "B.Des Product Design", "B.Des Communication Design", "BCA", "MCA", "B.Pharm", "M.Pharm", "B.Sc Nursing", "B.Sc Agriculture", "B.Sc Data Science", "BA Psychology", "BA Economics", "M.Tech Structural Engineering", "PhD"];
const ARTICLES = ["How to choose between BBA and BCA", "A first week on campus", "What recruiters ask in campus interviews", "Entrance exams explained", "Scholarships you can still apply for", "Five mistakes in a statement of purpose", "Living in a hostel: what to pack", "MBA or work first?", "How credits work", "Preparing for a design portfolio review", "Careers after a B.Sc in Agriculture", "Study groups that work", "Internships in the second year", "How to read a fee structure", "What an education loan covers", "From diploma to degree", "Student clubs worth joining", "Choosing electives", "Is an integrated degree right for you?", "Balancing sport and study", "What changes with the new credit system", "Getting ready for online proctored tests", "A guide for parents", "How our labs stay open late", "Writing your first research paper", "Questions to ask on an open day"];
const NEWS = ["Admissions open for 2026", "New robotics lab opens", "Students win national hackathon", "Solar roof powers the library", "Placement season begins", "Convocation 2025", "Partnership for clinical training", "Design week returns", "Research grant for water treatment", "Law students open free legal clinic", "New hostel block ready", "Sports day results", "Annual lecture series", "Incubator welcomes ten startups", "Library extends opening hours", "Exchange programme announced", "Inter-college debate", "Faculty award for teaching", "Nursing students at health camp", "Alumni meet 2025"];

const university = (): Section[] => [
  ["programs", "Programs", [...PROGRAMS]],
  ["admissions", "Admissions", ["How to apply", "Eligibility", "Fee structure", "Scholarships", "Important dates", "Entrance exam", "Documents", "Education loan", "Refund policy", "Admission FAQ"]],
  ["schools", "Schools", SCHOOLS.map((s) => `School of ${s}`)],
  ["campus-life", "Campus life", ["Hostels", "Library", "Sports", "Student clubs", "Transport", "Dining", "Health centre", "Campus safety", "Virtual tour"]],
  ["placements", "Placements", ["Recruiters", "Placement statistics", "Internships", "Career services", "Success stories"]],
  ["research", "Research", ["Research centres", "Labs", "Publications", "Funded projects", "Patents", "PhD admission"]],
  ["about", "About", ["Vision and mission", "Leadership", "Accreditation", "Awards", "Careers", "Contact", "Privacy policy", "Terms of use"]],
  ["events", "Events", ["Open day", "Tech fest", "Cultural fest", "Research conference", "Alumni meet", "Career fair", "Design show"]],
];
const courses = (): Section[] => [
  ["courses", "Courses", ["Data analytics", "Digital marketing", "Python programming", "UI and UX design", "Project management", "Financial accounting", "Cloud basics", "Cyber security", "Business English", "Machine learning", "Product management", "Excel for business"]],
  ["degrees", "Online degrees", ["Online MBA", "Online BBA", "Online BCA", "Online MCA", "Online MA English"]],
  ["admissions", "Admissions", ["How it works", "Fees and instalments", "Eligibility", "Scholarships", "FAQ"]],
  ["student-support", "Student support", ["Live classes", "Mentors", "Exams", "Certificates"]],
  ["about", "About", ["Accreditation", "Careers", "Contact", "Privacy policy", "Refund policy"]],
];
const business = (heads: string[]): Section[] => [
  ["features", "Features", ["Overview", "Templates", "Automation", "Reports", "Integrations", "Mobile app", "Security", "Permissions"]],
  ["solutions", "Solutions", heads.slice(0, 10).map(title)],
  ["pricing", "Pricing", ["Compare plans", "Nonprofits", "Billing FAQ"]],
  ["customers", "Customers", ["Case study: retail", "Case study: agencies", "Case study: education", "Case study: logistics"]],
  ["help", "Help centre", ["Getting started", "Import data", "Invite your team", "Notifications", "Export", "Troubleshooting", "Keyboard shortcuts"]],
  ["about", "About", ["Our story", "Careers", "Press", "Contact", "Privacy policy", "Terms of use"]],
];
function title(s: string) {
  return s.replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

/** Every address of a site in the order a crawler finds them: menu first, then one click deeper each time. */
export const siteNodes = memo((domain: string): SiteNode[] => {
  const topic = topicFor(domain);
  const uni = /universit|college/.test(domain);
  const sections = uni ? university() : topic.id === "education" ? courses() : business(topic.heads);
  const out: SiteNode[] = [{ path: "/", name: "Home", parent: null, depth: 0, kind: "home" }];
  const add = (n: SiteNode) => out.push(n);
  for (const [slug, name] of sections) add({ path: `/${slug}/`, name, parent: "/", depth: 1, kind: "hub" });
  add({ path: "/blog/", name: "Blog", parent: "/", depth: 1, kind: "hub" });
  add({ path: "/news/", name: "News", parent: "/", depth: 1, kind: "hub" });

  for (const [slug, , pages] of sections) for (const p of pages) add({ path: `/${slug}/${slugify(p)}/`, name: p, parent: `/${slug}/`, depth: 2, kind: "page" });
  if (uni) {
    add({ path: "/international/", name: "International students", parent: "/", depth: 1, kind: "page", lang: "en" });
    add({ path: "/international/hi/", name: "अंतरराष्ट्रीय छात्र", parent: "/international/", depth: 2, kind: "page", lang: "hi" });
    add({ path: "/international/fr/", name: "Étudiants internationaux", parent: "/international/", depth: 2, kind: "page", lang: "fr" });
    add({ path: "/international/ar/", name: "الطلاب الدوليون", parent: "/international/", depth: 2, kind: "page", lang: "ar" });
  }

  // Old addresses, dead links and pages a crawler may not read. Every site has some.
  const [first, second] = sections;
  const child = (s: Section, i: number) => `/${s[0]}/${slugify(s[2][i % s[2].length])}/`;
  add({ path: `/${first[0]}-list/`, name: first[1], parent: "/", depth: 1, kind: "page", answer: { status: 301, to: `/${first[0]}/` } });
  add({ path: `/${second[0]}_old/`, name: second[1], parent: `/${second[0]}/`, depth: 2, kind: "page", answer: { status: 301, to: `/${second[0]}-2024/` } });
  add({ path: `/${second[0]}-2024/`, name: second[1], parent: `/${second[0]}/`, depth: 2, kind: "page", answer: { status: 301, to: `/${second[0]}/` } });
  add({ path: "/offer/", name: "Current offer", parent: "/news/", depth: 2, kind: "page", answer: { status: 302, to: child(second, 0) } });
  add({ path: "/search/", name: "Search", parent: "/", depth: 1, kind: "page", answer: { blocked: true } });
  add({ path: "/account/login/", name: "Log in", parent: "/", depth: 1, kind: "page", answer: { blocked: true } });
  add({ path: "/thank-you/", name: "Thank you", parent: child(second, 0), depth: 3, kind: "page", hidden: "noindex" });
  add({ path: `/${first[0]}/brochure-2024/`, name: "Brochure 2024", parent: child(first, 1), depth: 3, kind: "page", answer: { status: 404 } });
  add({ path: "/events/open-day-2024/", name: "Open day 2024", parent: "/news/", depth: 2, kind: "page", answer: { status: 404 } });

  if (uni) for (const p of PROGRAMS.slice(0, 14)) for (const [s, n] of [["fees", "fees"], ["syllabus", "syllabus"]]) add({ path: `/programs/${slugify(p)}/${s}/`, name: `${p} ${n}`, parent: `/programs/${slugify(p)}/`, depth: 3, kind: "page" });
  add({ path: `/${first[0]}/campaign-landing/`, name: `${first[1]} campaign`, parent: null, depth: 1, kind: "page", hidden: "orphan" });
  add({ path: "/news/?category=all&sort=date&page=2", name: "All news", parent: "/news/", depth: 2, kind: "page" });

  const heads = uni || topic.id === "education" ? ARTICLES : topic.heads.flatMap((h) => [`${title(h)}: where to start`, `${title(h)} checklist`, `Common ${h} mistakes`]);
  const news = uni || topic.id === "education" ? NEWS : ["New release", "Product roadmap", "We are hiring", "Community update", "Security audit completed", "Now in five languages"];
  for (let i = 0; i < Math.max(heads.length, news.length); i++) {
    if (heads[i]) add({ path: `/blog/${slugify(heads[i])}/`, name: heads[i], parent: i < 12 ? "/blog/" : `/blog/${slugify(heads[i - 12])}/`, depth: i < 12 ? 2 : 3, kind: "article" });
    if (news[i]) add({ path: `/news/${slugify(news[i])}/`, name: news[i], parent: i < 12 ? "/news/" : `/news/${slugify(news[i - 12])}/`, depth: i < 12 ? 2 : 4, kind: "article" });
  }
  // A long archive, so that a big page limit has something to read.
  const pool = [...heads, ...sections.flatMap((s) => s[2])];
  for (let i = 0; out.length < 620; i++) {
    const about = pool[(i * 7 + 3) % pool.length];
    const name = `${["Notes on", "Update:", "Questions about", "Looking back at", "A closer look at"][i % 5]} ${about.charAt(0).toLowerCase() + about.slice(1)}${i >= pool.length ? ` (part ${Math.floor(i / pool.length) + 1})` : ""}`;
    add({ path: `/blog/archive/${slugify(name)}/`, name, parent: "/blog/", depth: 3 + (i % 2), kind: "article" });
  }
  return out;
});

/** How many addresses a site has at its nth crawl. It grows by two each time, like a site with a news page. */
export function siteSize(domain: string, seq: number) {
  const known: Record<string, number> = { "riversideuniversity.demo": 162, "riversideonline.demo": 60 };
  return (known[domain] ?? 40 + (hash(`size:${domain}`) % 90)) + seq * 2;
}

/**
 * Is this fault on this page during crawl `seq`? A fault stays for many crawls, is fixed at some point and can
 * come back later, so that two crawls in a row differ a little and not completely.
 */
export function hasFault(domain: string, path: string, fault: string, share: number, seq: number) {
  const key = `${domain}${path}|${fault}`;
  // The site gets a little better over its first crawls.
  const trend = 1 + Math.max(0, 9 - seq) * 0.045;
  if (unit(key) >= share * trend) return false;
  return (seq + (hash(`${key}:turn`) % 60)) % 60 < 48;
}
