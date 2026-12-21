"use client";

import { Building2, Globe, KeyRound, Mail, MessageSquare, ShieldCheck, Trash2, Wrench } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { colorThemeStyle, DEFAULT_COLOR_THEME } from "@/lib/demos/nerveseo-color-theme";
import styles from "../seo/seo.module.css";
import { Wordmark } from "../seo/shell/wordmark";
import { Button } from "../seo/ui/button";

type Go = (path: string) => void;
const SITE = { product: "Nerve Signal", operator: "Riverside University", team: "Online Reputation Management (ORM) team", email: "orm@riverside.demo", address: ["Riverside University", "1 Campus Road", "Riverside 000000"], website: "riverside.demo", updated: "20 November 2026" };
const links = [["/about", "About"], ["/privacy", "Privacy Policy"], ["/contact", "Contact Us"]] as const;
const card = "rounded-lg border border-(--n-border) bg-(--n-surface) shadow-(--n-shadow-sm)";
const text = "text-(--n-link) hover:underline";

/** The three pages anyone can read without signing in. */
export const isSitePage = (path: string) => links.some(([to]) => to === path.split(/[?#]/)[0]);

export const SiteFooter = ({ go, current }: { go: Go; current?: string }) => (
  <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12.5px] text-(--n-text-3)">
    <nav aria-label="Site" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
      {links.map(([to, label]) => <button key={to} type="button" aria-current={current === to ? "page" : undefined} onClick={() => go(to)} className={cn("min-h-6 hover:text-(--n-text) hover:underline", current === to && "font-medium text-(--n-text)")}>{label}</button>)}
    </nav>
    <span>© {new Date().getFullYear()} {SITE.operator}</span>
  </footer>
);

const Intro = ({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) => (
  <div className="mb-8 border-b border-(--n-border) pb-7">
    <div className="text-[12px] font-semibold uppercase tracking-wider text-(--n-brand)">{eyebrow}</div>
    <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-tight text-(--n-text)">{title}</h1>
    <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-(--n-text-2)">{children}</p>
  </div>
);
const Prose = ({ children }: { children: ReactNode }) => (
  <div className="text-[14.5px] leading-relaxed text-(--n-text-2) [&_h2]:mb-3 [&_h2]:mt-9 [&_h2]:text-[19px] [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-(--n-text) [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-[15.5px] [&_h3]:font-semibold [&_h3]:text-(--n-text) [&_li]:mt-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-3 [&_strong]:font-semibold [&_strong]:text-(--n-text) [&_table]:mt-3 [&_table]:w-full [&_table]:text-[13.5px] [&_td]:border-b [&_td]:border-(--n-border) [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_th]:border-b [&_th]:border-(--n-border-strong) [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold [&_th]:text-(--n-text) [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
);
interface PageProps { go: Go; mail: (subject: string) => void }

const modules = [
  ["Search and AI visibility", "Rank tracking, keyword and content research, technical site audits with a live crawler, backlink analysis, and tracking of how Google's AI Overviews, ChatGPT, Gemini and Perplexity describe the university."],
  ["Social listening", "Public mentions from news, Reddit, YouTube, Bluesky, Mastodon, app stores and Google reviews, with sentiment, intent and trends for every platform. Mentions in Hindi, Gujarati and other Indian languages are translated before they are scored."],
  ["Unified inbox", "Comments, direct messages, mentions, reviews and emails from connected channels (such as Facebook, Instagram, LinkedIn and email) arrive in one place, so the team can reply quickly and consistently."],
  ["Insights and AI assistant", "Dashboards, reports and an AI analyst that answers questions from the platform's own data and the university's reference documents, always showing its sources."],
];
const About = ({ go, mail }: PageProps) => (
  <>
    <Intro eyebrow="About" title={`About ${SITE.product}`}>{SITE.product} is the platform {SITE.operator}&apos;s {SITE.team} uses to understand what people find when they search for the university, and to respond when people talk about it or to it online.</Intro>
    <Prose>
      <h2>Why it exists</h2>
      <p>Prospective students and parents now research a university across search engines, AI assistants, news sites, forums and social networks. Two questions matter most: what do they find when they look us up, and are we listening and answering when they talk to us? This platform brings both into one workspace.</p>
      <h2>What it does</h2>
      <div className="mt-4 grid gap-3 @2xl:grid-cols-2">{modules.map(([title, body]) => <div key={title} className={cn(card, "p-4")}><h3 className="!mt-0">{title}</h3><p className="!mt-1 text-[13.5px]">{body}</p></div>)}</div>
      <h2>How we work with data</h2>
      <ul>
        <li><strong>Real numbers only.</strong> Figures come from connected sources. When a source is not connected, the platform shows &ldquo;n/a&rdquo; or labels sample data clearly as demo data; it never presents invented numbers as real.</li>
        <li><strong>Public content and connected accounts.</strong> Listening covers publicly available posts. Messages and comments are only received from accounts that {SITE.operator} owns and has connected.</li>
        <li><strong>Security first.</strong> Access tokens and credentials are encrypted at rest, passwords are stored as salted hashes, and access is limited to authorised staff.</li>
      </ul>
      <p>Read the <button type="button" className={text} onClick={() => go("/privacy")}>Privacy Policy</button> for the details.</p>
      <h2>Who runs it</h2>
      <p>The platform is operated by the {SITE.team} of {SITE.operator} and is used by authorised university staff. Accounts are created by invitation or with an official university Google account.</p>
      <h2>Get in touch</h2>
      <p>Questions, access requests or feedback: see <button type="button" className={text} onClick={() => go("/contact")}>Contact Us</button> or email <button type="button" className={text} onClick={() => mail("Enquiry")}>{SITE.email}</button>.</p>
    </Prose>
  </>
);

const topics = [
  { icon: KeyRound, title: "Access and accounts", text: "Request an account, reset access or change your role. Include your name, department and the work you need access for." },
  { icon: ShieldCheck, title: "Privacy questions", text: "Ask what data we hold about you, or ask us to correct it. See the Privacy Policy for your rights." },
  { icon: Trash2, title: "Data deletion", text: "Ask us to delete messages, comments or mentions received from Facebook, Instagram, LinkedIn or other platforms. Include your public name or profile link." },
  { icon: Wrench, title: "Technical issues", text: "Report a problem with the platform. Include the page address, what you did and any error message (never send passwords or tokens)." },
  { icon: MessageSquare, title: "Feedback and ideas", text: "Suggest a feature, report wrong data or tell us what would make your work easier." },
];
const Contact = ({ go, mail }: PageProps) => (
  <>
    <Intro eyebrow="Contact" title="Contact Us">{SITE.product} is run by {SITE.operator}&apos;s {SITE.team}. Write to us about access, privacy, data deletion, problems or ideas.</Intro>
    <div className="grid gap-4 @3xl:grid-cols-[1.2fr_1fr]">
      <button type="button" onClick={() => mail("Enquiry")} className={cn(card, "group flex gap-4 p-5 text-left hover:border-(--n-brand)")}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-(--n-brand-soft) text-(--n-brand)"><Mail className="h-5 w-5" /></span>
        <span className="min-w-0">
          <span className="block text-[13px] font-medium text-(--n-text-3)">Email</span>
          <span className="block break-all text-[17px] font-semibold text-(--n-text) group-hover:text-(--n-link)">{SITE.email}</span>
          <span className="mt-1 block text-[13px] text-(--n-text-2)">The fastest way to reach the team. Please don&apos;t send passwords or access tokens by email.</span>
        </span>
      </button>
      <div className={cn(card, "flex gap-4 p-5")}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-(--n-surface-3) text-(--n-text-2)"><Building2 className="h-5 w-5" /></span>
        <address className="min-w-0 text-[14px] not-italic leading-relaxed text-(--n-text)"><span className="block text-[13px] font-medium text-(--n-text-3)">Postal address</span>{SITE.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
      </div>
    </div>
    <h2 className="mb-3 mt-10 text-[19px] font-semibold tracking-tight text-(--n-text)">What can we help with?</h2>
    <div className="grid gap-3 @2xl:grid-cols-2">
      {topics.map((t) => (
        <div key={t.title} className={cn(card, "flex flex-col p-4")}>
          <div className="flex items-center gap-2 text-[15px] font-semibold text-(--n-text)"><t.icon className="h-4 w-4 text-(--n-brand)" />{t.title}</div>
          <p className="mt-1.5 flex-1 text-[13.5px] leading-relaxed text-(--n-text-2)">{t.text}</p>
          <button type="button" onClick={() => mail(t.title)} className={cn(text, "mt-3 min-h-6 self-start text-left text-[13px] font-medium")}>Email about {t.title.toLowerCase()} →</button>
        </div>
      ))}
    </div>
    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-(--n-border) bg-(--n-surface-2) px-5 py-4 text-[13.5px] text-(--n-text-2)">
      <span className="flex items-center gap-2"><Globe className="h-4 w-4" />University website: {SITE.website}</span>
      <span>For admissions and general enquiries, please use the contacts on the university website.</span>
    </div>
    <p className="mt-4 text-[13px] text-(--n-text-3)">How we handle your information: <button type="button" className={text} onClick={() => go("/privacy")}>Privacy Policy</button> · About the platform: <button type="button" className={text} onClick={() => go("/about")}>About</button></p>
  </>
);

const Table = ({ head, rows }: { head: string[]; rows: string[][] }) => <div className="overflow-x-auto"><table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody></table></div>;
const policy = ({ go, mail }: PageProps): [string, ReactNode][] => [
  ["Who we are", <p key="a">{SITE.product} (&ldquo;the platform&rdquo;) is operated by {SITE.operator} (&ldquo;we&rdquo;, &ldquo;us&rdquo;). It is an internal tool used by authorised university staff for search visibility, social listening and responding to people who contact the university online. This policy covers the platform and its connected integrations. It does not cover the university&apos;s main website or other services, which have their own policies.</p>],
  ["Information we collect", <div key="b">
    <h3>Staff accounts</h3>
    <ul><li>Name, email address and a password (stored only as a salted hash, never in readable form).</li><li>If you use <strong>Sign in with Google</strong>, we receive your name, email address and confirmation that the email is verified. We do not receive your Google password or access to your Google account&apos;s content.</li><li>Settings and work you create in the platform, such as projects, topics, notes, replies, reports and documents uploaded to the knowledge vault.</li></ul>
    <h3>Messages and comments sent to the university&apos;s own accounts</h3>
    <p>When the university connects one of its own accounts, the platform receives what people send or post to that account, so staff can read and reply: direct messages, comments, mentions, ratings and emails, with the sender&apos;s public name.</p>
    <h3>Public content (social listening)</h3>
    <p>The platform collects publicly available posts and articles that mention the university or topics it follows. We do not collect private posts or content behind a login.</p>
    <h3>Website and analytics data</h3>
    <p>With read-only permission, the platform shows Google Search Console and Google Analytics reports for university websites. These reports are aggregated and do not identify individual visitors.</p>
  </div>],
  ["How we use information", <div key="c"><ul><li>To read, route and reply to messages, comments and reviews sent to the university&apos;s accounts.</li><li>To measure how the university is discussed online: volumes, sentiment, topics and trends, and to spot issues that need a response.</li><li>To improve the university&apos;s search and AI-assistant visibility and the quality of its public information.</li><li>To operate, secure and support the platform, including preventing misuse and enforcing access controls.</li></ul><p>We do not sell personal data, use it for advertising, or use it to make decisions about admissions or any individual&apos;s rights.</p></div>],
  ["AI processing", <div key="d"><p>Some features use AI models from external providers. They are used to:</p><ul><li>Translate Indian-language posts and score sentiment and intent.</li><li>Suggest replies to messages, which staff review before anything is sent.</li><li>Answer staff questions in the AI assistant, using public mentions, the university&apos;s own documents and <strong>aggregated</strong> support statistics.</li></ul><p>Only the text needed for the task is sent.</p></div>],
  ["Sharing and service providers", <p key="e">We share personal data only as needed to run the platform: with the hosting provider, the networks you interact with, the AI providers described above, and authorities when the law requires it. Search data providers receive search keywords and website addresses, not personal data.</p>],
  ["Storage and security", <div key="f"><ul><li>All traffic uses HTTPS.</li><li>Access tokens and other credentials are encrypted at rest.</li><li>Passwords and session tokens are stored only as hashes.</li><li>Sign-in attempts are rate-limited, and staff see only the brands and features their role allows.</li></ul></div>],
  ["How long we keep data", <Table key="g" head={["Data", "Kept"]} rows={[["Staff accounts and their work", "While the account is active; deleted on request or when access ends."], ["Sign-in sessions", "Up to 30 days, or until you sign out."], ["Messages, comments and tickets", "While needed to handle the conversation and keep a record of the university's responses."], ["Public mentions (listening)", "While needed for reporting and trend analysis; removed on a valid request."], ["Connected-account access tokens", "Until the channel is disconnected, then deleted."]]} />],
  ["Cookies and local storage", <div key="h"><Table head={["Purpose", "Duration"]} rows={[["Keeps you signed in (essential).", "30 days"], ["Protects Sign in with Google against forgery (essential).", "10 minutes"], ["Remembers light or dark mode.", "Until cleared"], ["Remembers your colour theme so the sign-in page uses it.", "1 year"]]} /><p>We do not use advertising, cross-site tracking or third-party analytics cookies.</p></div>],
  ["Your rights", <div key="i"><p>You can ask us to:</p><ul><li>Tell you what personal data we hold about you and how it is used.</li><li>Correct or update inaccurate data.</li><li>Delete your data, where we are not required to keep it.</li><li>Withdraw consent where processing relies on it, for example by disconnecting an account.</li></ul><p>Email <button type="button" className={text} onClick={() => mail("Privacy request")}>{SITE.email}</button>. We may ask you to confirm your identity before acting on a request.</p></div>],
  ["Data deletion requests", <ol key="j"><li>Email <button type="button" className={text} onClick={() => mail("Data deletion request")}>{SITE.email}</button> with the subject <strong>&ldquo;Data deletion request&rdquo;</strong>.</li><li>Include the platform and your public name or profile link, and optionally links to the messages or comments concerned.</li><li>We confirm receipt, delete the matching messages, comments, contact records and mentions, and tell you when it is done, normally within 30 days.</li></ol>],
  ["Children", <p key="k">The platform is for authorised university staff and is not directed at children. A parent or guardian can ask us to delete a message from someone under 18.</p>],
  ["Changes to this policy", <p key="l">We may update this policy as the platform or the law changes. The date at the top shows the latest version; significant changes are announced to staff users.</p>],
  ["Contact and grievances", <p key="m">For privacy questions, requests or complaints, contact the {SITE.team}: <button type="button" className={text} onClick={() => mail("Privacy question")}>{SITE.email}</button>. See also <button type="button" className={text} onClick={() => go("/contact")}>Contact Us</button>.</p>],
];
function Privacy(props: PageProps) {
  const box = useRef<HTMLDivElement>(null);
  const sections = policy(props);
  return (
    <>
      <Intro eyebrow="Legal" title="Privacy Policy">How {SITE.operator} collects, uses and protects personal data in {SITE.product}. Last updated {SITE.updated}.</Intro>
      <p role="note" className="mb-4 rounded-lg border border-(--n-border) bg-(--n-info-soft) px-4 py-3 text-[13.5px] text-(--n-text)">This page shows how the real app&apos;s policy looks, for an invented university. The demo itself sends nothing you type anywhere.</p>
      <nav aria-label="On this page" className={cn(card, "mb-2 p-4")}>
        <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-(--n-text-3)">On this page</div>
        <ol className="grid list-decimal gap-x-6 gap-y-1 pl-5 text-[13.5px] @2xl:grid-cols-2">{sections.map(([title], i) => <li key={title}><button type="button" className={cn(text, "min-h-6 text-left")} onClick={() => box.current?.querySelectorAll("h2")[i]?.scrollIntoView({ block: "start" })}>{title}</button></li>)}</ol>
      </nav>
      <div ref={box}><Prose>{sections.map(([title, body], i) => <section key={title}><h2>{i + 1}. {title}</h2>{body}</section>)}</Prose></div>
    </>
  );
}

const pages = { "/about": About, "/privacy": Privacy, "/contact": Contact };
/** About, Privacy Policy and Contact Us, with the header and footer the real app gives them. */
export default function Site({ path, go, home }: { path: string; go: Go; /** Where a signed-in visitor's "Open dashboard" leads */ home?: string }) {
  const at = path.split(/[?#]/)[0] as keyof typeof pages;
  const Page = pages[at];
  const scroller = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState("");
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [at]);
  const open = (to: string) => { setNote(""); go(to); };
  return (
    <div className={cn(styles.root, "relative flex min-h-0 flex-1 flex-col")} style={colorThemeStyle(DEFAULT_COLOR_THEME) as CSSProperties}>
      <div ref={scroller} className="@container flex min-h-0 flex-1 flex-col overflow-y-auto bg-(--n-bg)">
        <header className="border-b border-(--n-border) bg-(--n-surface)">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-5">
            <button type="button" aria-label="Nerve Signal home" onClick={() => open(home ?? "/login")}><Wordmark /></button>
            <Button variant={home ? "secondary" : "primary"} onClick={() => open(home ?? "/login")}>{home ? "Open dashboard" : "Sign in"}</Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10"><Page go={open} mail={(subject) => setNote(`The real app opens your mail app here, with the subject "${subject}". Nothing was sent.`)} /></main>
        <div className="border-t border-(--n-border) bg-(--n-surface) px-5 py-5"><SiteFooter go={open} current={at} /></div>
      </div>
      <div role="status" className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">{note && <p className="rounded-lg bg-(--n-text) px-4 py-3 text-[13.5px] text-(--n-surface) shadow-(--n-shadow-lg)">{note}</p>}</div>
    </div>
  );
}
