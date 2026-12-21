"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { DemoProps } from "../../kit";
import css from "../main/nerve.module.css";
import { paint, useLook } from "../main/shell/theme";
import { departments } from "./content";
import { Brand, PageContext, To } from "./page";
import "./information.css";

interface Info {
  label: string;
  category: string;
  title: string;
  intro: string;
  summaryTitle: string;
  summary: string[];
  sections: { id: string; title: string; content: ReactNode }[];
}
export const informationPages: Record<"/privacy" | "/terms" | "/contact", Info> = {
  "/privacy": {
    label: "Privacy", category: "Workspace governance", title: "Privacy & data",
    intro: "How information supports day-to-day work in Nerve, Riverside University's operations management platform. This page summarises workspace practices; it is not a legal contract.",
    summaryTitle: "Information in your workspace", summary: ["Account and team information", "Work records and shared files", "Access managed by your administrator"],
    sections: [
      { id: "workspace-information", title: "What Nerve holds", content: <p>Nerve holds the information your team adds to manage its work: projects, daily reports, KRAs, inventory and requests, campaign and publishing records, and shared knowledge files. It also holds the account details needed to sign you in and apply your assigned role.</p> },
      { id: "access-visibility", title: "Access and visibility", content: <><p>Roles, department membership and granted capabilities determine which areas and records you can access. Your administrator manages these permissions.</p><p>Handle workspace information as organisational information. Use sharing, publishing and export tools only for their approved purpose and intended audience.</p></> },
      { id: "information-use", title: "How information is used", content: <><p>Workspace information supports project coordination, reviews and approvals, reporting, and questions answered from your team&apos;s documents.</p><p>It is used to run the workspace. It is not sold or shared outside the organisation for advertising.</p></> },
      { id: "retention-questions", title: "Retention and data questions", content: <p>Records are kept while they remain operationally useful and may be exported or removed by an administrator. Contact your department&apos;s Super Admin with questions about your information, record access or retention.</p> },
    ],
  },
  "/terms": {
    label: "Terms", category: "Workspace governance", title: "Terms of use",
    intro: "Guidelines for authorised work in Nerve. By signing in, you agree to use the platform responsibly and within the access granted to your account.",
    summaryTitle: "Responsible workspace use", summary: ["Use your assigned account", "Keep work records accurate", "Respect roles and sharing permissions"],
    sections: [
      { id: "authorised-use", title: "Authorised workspace use", content: <p>Nerve is for authorised Riverside University teams and users who have been granted access by a Super Admin. Work within your assigned departments, tabs, roles and capabilities. Do not attempt to access records or functions outside those permissions.</p> },
      { id: "account-responsibility", title: "Your account and activity", content: <p>Keep your credentials private and use your own account for workspace activity. Keep reports, updates and approvals accurate: actions are attributed to your account and form part of the operational record.</p> },
      { id: "shared-materials", title: "Records and shared materials", content: <p>Use Nerve for genuine operational work. Upload only material you are entitled to share, and follow your department&apos;s guidance when using the knowledge base, publishing tools and exports.</p> },
      { id: "platform-administration", title: "Availability and administration", content: <p>Nerve is maintained and may change as features evolve. An administrator may adjust or revoke access. Contact your Super Admin with questions about these terms or your workspace responsibilities.</p> },
    ],
  },
  "/contact": {
    label: "Request access", category: "Workspace access", title: "Request workspace access",
    intro: "Access to Nerve is managed internally. Your department administrator sets up your account, role and workspace permissions so you can use the tools relevant to your responsibilities.",
    summaryTitle: "Administrator-managed access", summary: ["Six connected departments", "Permissions matched to your responsibilities", "Sign in once your account is ready"],
    sections: [
      { id: "contact-department", title: "Contact your department", content: <><p>Start with your department&apos;s Super Admin or team lead. Share your name, work email and the responsibilities you need to manage in Nerve.</p><ul className="public-departments" aria-label="Nerve departments">{departments.map(({ name }) => <li key={name}>{name}</li>)}</ul></> },
      { id: "account-setup", title: "Confirm your role and permissions", content: <p>Your Super Admin creates your account and assigns your role and capabilities. Available tabs and actions depend on your department and responsibilities. Ask your administrator to confirm which workspace areas you need before you begin.</p> },
      { id: "sign-in", title: "Sign in to your workspace", content: <><p>Already have an account? Use your assigned email and password to sign in. In this demo, the sign-in page lists a ready-made login for each department.</p><To to="/signin" className="public-button public-access-cta">Sign in to Nerve <ArrowRight size={15} aria-hidden="true" /></To></> },
      { id: "workspace-support", title: "Get workspace support", content: <><p>If a tab or action is missing, contact your department administrator so they can check your role and capabilities.</p><p>For a technical issue, use your university&apos;s existing IT support channel. Your department administrator remains the contact for account setup.</p></> },
    ],
  },
};
const links = Object.entries(informationPages).map(([path, { label }]) => [path, label]);
const two = (n: number) => String(n).padStart(2, "0");

export default function Information({ page: at, go }: DemoProps & { page: keyof typeof informationPages }) {
  const page = useRef<HTMLDivElement>(null);
  const { primary, resolved } = useLook();
  const { category, title, intro, summaryTitle, summary, sections } = informationPages[at];
  useEffect(() => { page.current?.scrollTo(0, 0); }, [at]);
  return (
    <PageContext value={{ page, go }}>
      <div ref={page} data-mode={resolved} style={paint(primary, resolved === "dark")} className={`${css.root} nerve-public-page`}>
        <div className="nerve-public">
          <header className="public-header">
            <div className="public-wrap public-header-inner">
              <To to="/" className="public-logo" aria-label="Nerve home"><Brand /></To>
              <nav className="public-nav" aria-label="Public navigation">
                <To to="/?at=platform">Platform</To>
                {links.map(([path, label]) => <To key={path} to={path} aria-current={path === at ? "page" : undefined}>{label}</To>)}
              </nav>
              <To to="/signin" className="public-button public-signin">Sign in <ArrowRight size={15} aria-hidden="true" /></To>
            </div>
          </header>
          <main className="public-wrap public-main">
            <div className="public-hero">
              <div className="public-intro"><p className="public-eyebrow">Nerve / {category}</p><h1>{title}</h1><p className="public-lead">{intro}</p></div>
              <aside className="public-summary" aria-label="At a glance"><span className="public-label">At a glance</span><h2>{summaryTitle}</h2><ul>{summary.map((item) => <li key={item}><Check size={16} aria-hidden="true" /><span>{item}</span></li>)}</ul></aside>
            </div>
            <div className="public-layout">
              <aside className="public-sidebar">
                <nav aria-label="On this page"><p className="public-label">On this page</p><ol>{sections.map((s, i) => <li key={s.id}><To to={`#${s.id}`}><span aria-hidden="true">{two(i + 1)}</span>{s.title}</To></li>)}</ol></nav>
                <div className="public-help"><h2>Questions about your workspace?</h2><p>Your department administrator can help with access, permissions and work records.</p><To to="/contact">Access & support <ArrowRight size={14} aria-hidden="true" /></To></div>
              </aside>
              <div className="public-sections">
                {sections.map((s, i) => <section id={s.id} className="public-section" key={s.id} aria-labelledby={`${s.id}-title`}><div className="public-section-heading"><span aria-hidden="true">{two(i + 1)}</span><h2 id={`${s.id}-title`}>{s.title}</h2></div><div className="public-prose">{s.content}</div></section>)}
              </div>
            </div>
          </main>
          <footer className="public-footer"><div className="public-wrap public-footer-inner"><div><p>© {new Date().getFullYear()} Riverside University · Nerve</p><span>Operations management for connected teams.</span></div><nav aria-label="Footer navigation">{links.map(([path, label]) => <To key={path} to={path}>{label}</To>)}</nav><To to="/" className="public-home"><ArrowLeft size={14} aria-hidden="true" /> Back to platform</To></div></footer>
        </div>
      </div>
    </PageContext>
  );
}
