"use client";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { Boxes, Check, ChevronLeft, ChevronRight, Layers3, Menu, Plus, X } from "lucide-react";
import type { DemoProps } from "../../kit";
import ConnectedOperations from "./ConnectedOperations";
import { capabilities, departments, modules, navigation, principles, records } from "./content";
import OperationsScene from "./OperationsScene";
import { Brand, clamp, PageContext, To, useJump, useScroll } from "./page";
import "./landing.css";

/** Nerve's public front page. `?at=platform` opens it at that part. */
export default function Landing({ path, go }: DemoProps) {
  const page = useRef<HTMLDivElement>(null);
  const reduced = !!useReducedMotion();
  return (
    <PageContext value={{ page, go }}>
      <div ref={page} className="nvop-page" tabIndex={-1}>
        <div className={`nvop${reduced ? " nvop-reduced" : ""}`} style={{ "--nerve-primary": "#654cff", "--bp-400": "#9a8cff", "--nv-wordmark": "#f4f3ee" } as CSSProperties}>
          <div className="nvop-stage">
            <Header />
            <main id="main-content">
              <Hero reduced={reduced} />
              <Sheet reduced={reduced} />
              <Principles />
              <Stories />
              <ConnectedOperations reduced={reduced} />
              <Modules />
              <Departments reduced={reduced} />
              <Access reduced={reduced} />
            </main>
            <Footer />
          </div>
          <Outro reduced={reduced} />
        </div>
        <Reveal at={new URLSearchParams(path.split("?")[1]).get("at")} />
      </div>
    </PageContext>
  );
}

/** Fades the marked parts in as they scroll up, and opens the page at the part asked for. */
function Reveal({ at }: { at: string | null }) {
  const jump = useJump();
  const here = useRef<HTMLSpanElement>(null);
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !at || !/^[a-z]+$/.test(at)) return;
    opened.current = true;
    jump(at);
  });
  useScroll((height, edge) => {
    here.current?.parentElement?.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
      const before = Number(el.style.getPropertyValue("--reveal-progress") || 0);
      const top = el.getBoundingClientRect().top - edge - (1 - before) * 20;
      el.style.setProperty("--reveal-progress", String(clamp((height * 0.9 - top) / (height * 0.25))));
    });
  });
  return <span ref={here} hidden />;
}

function Header() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  useEffect(() => { if (open) menu.current?.querySelector("a")?.focus({ preventScroll: true }); }, [open]);
  const escape = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !open) return;
    setOpen(false);
    button.current?.focus();
  };
  return (
    <header className="nvop-header" onKeyDown={escape}>
      <div className="nvop-wrap nvop-header-inner">
        <To to="#top" className="nvop-logo" aria-label="Nerve home"><Brand /></To>
        <nav ref={menu} id="nvop-menu" aria-label="Main navigation" className={open ? "is-open" : ""} onClick={() => setOpen(false)}>
          {navigation.map(([name, to]) => <To key={to} to={to}>{name}</To>)}<To to="/contact">Request access</To>
        </nav>
        <div className="nvop-header-actions">
          <To to="/signin" className="nvop-button nvop-button-light">Sign in</To>
          <button ref={button} type="button" className="nvop-menu-button" aria-expanded={open} aria-controls="nvop-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
    </header>
  );
}

function Hero({ reduced }: { reduced: boolean }) {
  const hero = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(0);
  useScroll((_, edge) => {
    if (!hero.current || !pin.current || !track.current || !art.current) return;
    const header = hero.current.closest(".nvop-stage")?.querySelector(".nvop-header")?.getBoundingClientRect().height ?? 0;
    hero.current.style.setProperty("--nvop-hero-header-height", `${header}px`);
    const pinned = getComputedStyle(pin.current).position === "sticky";
    const source = (pinned ? hero : track).current!.getBoundingClientRect();
    const height = (pinned ? pin : art).current!.getBoundingClientRect().height;
    setFrame(reduced ? 1 : clamp((header - (source.top - edge)) / Math.max(1, source.height - height)));
  });
  return (
    <section ref={hero} id="top" className="nvop-hero nvop-dark" aria-labelledby="nvop-hero-title">
      <div ref={pin} className="nvop-hero-pin">
        <div className="nvop-wrap nvop-hero-grid">
          <div className="nvop-hero-copy">
            <span className="nvop-eyebrow">Riverside University / Connected operations</span>
            <h1 id="nvop-hero-title">Your teams.<br />Your work.<br /><span>One Nerve.</span></h1>
            <p>One workspace for the people behind the work. Bring projects, approvals, reporting and shared knowledge together, with tools shaped around your department.</p>
            <div className="nvop-actions"><To to="/signin" className="nvop-button nvop-button-light">Open workspace</To><To to="#platform" className="nvop-text-link">Explore the platform</To></div>
          </div>
          <div ref={track} className="nvop-hero-art-track">
            <div ref={art} className="nvop-hero-art nvop-diagram-frame" role="img" aria-label="Six Nerve departments connected through reports, projects, approvals and shared knowledge">
              <div className="nvop-diagram-heading"><span>Connected workspace</span><span className="nvop-diagram-meta">{departments.length} departments</span></div>
              <div className="nvop-scene-slot"><OperationsScene reduced={reduced} frameProgress={frame} /></div>
              <div className="nvop-diagram-footer"><span>Department workflows</span><span>Role-based access</span></div>
            </div>
          </div>
        </div>
        <div className="nvop-capabilities nvop-wrap">{capabilities.map(([verb, detail]) => <div key={verb}><strong>{verb}</strong><span>{detail}</span></div>)}</div>
      </div>
    </section>
  );
}

function Sheet({ reduced }: { reduced: boolean }) {
  const sheet = useRef<HTMLElement>(null);
  useScroll((height, edge) => {
    if (!sheet.current) return;
    const r = sheet.current.getBoundingClientRect();
    sheet.current.style.setProperty("--sheet-progress", String(reduced ? 1 : clamp((height * 0.25 - (r.top - edge)) / Math.max(1, r.height - height * 0.7))));
  });
  return (
    <section ref={sheet} className="nvop-sheet-scroll nvop-dark" aria-labelledby="nvop-sheet-title">
      <div className="nvop-sheet-pin"><div className="nvop-wrap">
        <div className="nvop-sheet-heading"><h2 id="nvop-sheet-title">The work comes into focus.</h2><span className="nvop-eyebrow">An illustrative workspace preview</span></div>
        <div className="nvop-sheet-perspective"><div className="nvop-sheet">
          <div className="nvop-sheet-toolbar"><span><Layers3 size={18} /> Nerve / Work overview</span><span>Illustrative example · No live data</span></div>
          <div className="nvop-sheet-tabs"><strong>All departments</strong><span>Projects</span><span>Requests</span><span>Reports</span><span className="nvop-sheet-view">Table view</span></div>
          <div className="nvop-table-scroll" tabIndex={0} role="region" aria-label="Illustrative Nerve records">
            <table>
              <thead><tr>{["Reference", "Work item", "Department", "Workflow", "Status"].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
              <tbody>{records.map((row, i) => <tr key={row[0]}>{row.map((value, column) => <td key={column} className={column > 1 ? "nvop-sheet-detail" : ""}>{column === 4 ? <span className={`nvop-status nvop-status-${i % 3}`}>{value}</span> : value}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <div className="nvop-sheet-bottom"><span>{records.length} illustrative records</span><span>Different workflows. A connected view.</span></div>
        </div></div>
      </div></div>
    </section>
  );
}

const Principles = () => (
  <section id="platform" className="nvop-editorial nvop-light" aria-labelledby="nvop-platform-title">
    <div className="nvop-wrap">
      <span className="nvop-eyebrow" data-reveal>Built around the work</span>
      <h2 id="nvop-platform-title" className="nvop-editorial-title" data-reveal>Different tools. Scattered context.<br />There’s a more connected way.</h2>
      <div className="nvop-principles">
        {principles.map((item) => <article key={item.lead} data-reveal><div><item.icon size={24} strokeWidth={1.3} /><h3>{item.title}</h3></div><div><h4>{item.lead}</h4><p>{item.copy}</p></div></article>)}
      </div>
    </div>
  </section>
);

function Stories() {
  const [at, setAt] = useState(0);
  const story = departments[at];
  const move = (by: number) => setAt((at + by + departments.length) % departments.length);
  return (
    <section className="nvop-stories nvop-light" aria-labelledby="nvop-stories-title">
      <div className="nvop-wrap">
        <div className="nvop-centered"><span className="nvop-eyebrow">Built for the teams behind Riverside</span><h2 id="nvop-stories-title">One workspace.<br /><span className="nvop-changing-word">{story.name}</span>, connected.</h2><p>Different responsibilities. A shared place to move them forward.</p></div>
        <div className="nvop-department-strip" role="group" aria-label="Nerve departments">{departments.map((item, i) => <button key={item.name} type="button" aria-pressed={at === i} onClick={() => setAt(i)}>{item.name}</button>)}</div>
        <div className="nvop-story" key={at}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already small, and sized by its box */}
          <div className="nvop-story-image"><img src={`/demos/nerve/${story.image}.jpg`} alt="" loading="lazy" /><span>Illustrative creative-team imagery</span></div>
          <div className="nvop-story-copy">
            <span className="nvop-eyebrow">Workflow spotlight / {story.name}</span><h3>{story.title}</h3><p>{story.copy}</p>
            <div className="nvop-story-tags">{story.blocks.map((block) => <span key={block}>{block}</span>)}</div>
            <To className="nvop-text-link" to="#departments">Explore your department</To>
          </div>
        </div>
        <div className="nvop-story-controls"><button type="button" aria-label="Previous department preview" onClick={() => move(-1)}><ChevronLeft size={20} /></button><span aria-live="polite">{story.name} / {at + 1} of {departments.length}</span><button type="button" aria-label="Next department preview" onClick={() => move(1)}><ChevronRight size={20} /></button></div>
        <div className="nvop-product-counts"><div><strong>{departments.length}</strong><span>departments, connected</span></div><div><strong>{modules.length}</strong><span>workspace capabilities</span></div><div><strong>1</strong><span>place to bring it together</span></div></div>
      </div>
    </section>
  );
}

const Modules = () => (
  <section id="modules" className="nvop-modules nvop-light" aria-labelledby="nvop-modules-title">
    <div className="nvop-wrap">
      <span className="nvop-eyebrow" data-reveal>Tools for the everyday</span>
      <div className="nvop-section-split"><h2 id="nvop-modules-title" data-reveal>The capabilities<br />behind the work.</h2><p data-reveal>Explore the tools available across Nerve.<br />Your role determines what appears in your workspace.</p></div>
      <div className="nvop-module-grid">{modules.map((item) => <details key={item.name} className="nvop-module"><summary><item.icon size={30} strokeWidth={1.15} /><span>{item.name}</span><Plus className="nvop-module-plus" size={16} /></summary><p>{item.copy}</p></details>)}</div>
    </div>
  </section>
);

function Departments({ reduced }: { reduced: boolean }) {
  const [at, setAt] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const shown = departments[at];
  const keys = (e: KeyboardEvent) => {
    const last = departments.length - 1;
    const next = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at ? at - 1 : last, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setAt(next);
    tabs.current?.querySelectorAll("button")[next].focus();
  };
  return (
    <section id="departments" className="nvop-departments nvop-light" aria-labelledby="nvop-departments-title">
      <div className="nvop-wrap">
        <div className="nvop-centered" data-reveal><span className="nvop-eyebrow">Six departments. One connected platform.</span><h2 id="nvop-departments-title">Built for your team.<br />Shaped around your work.</h2><p>Keep the workflows that make your department yours.<br />Bring the context together in Nerve.</p></div>
        <div ref={tabs} role="tablist" aria-label="Choose your department" className="nvop-department-tabs" onKeyDown={keys}>
          {departments.map((item, i) => <button key={item.name} type="button" id={`nvop-department-${i}`} role="tab" aria-selected={at === i} aria-controls="nvop-department-panel" tabIndex={at === i ? 0 : -1} onClick={() => setAt(i)}>{item.name}</button>)}
        </div>
        <div id="nvop-department-panel" role="tabpanel" aria-labelledby={`nvop-department-${at}`} className="nvop-department-panel">
          <div className="nvop-department-info">
            <span className="nvop-eyebrow">Nerve / {shown.name}</span><h3>{shown.title}</h3><p>{shown.copy}</p>
            <ul>{shown.blocks.map((block) => <li key={block}><Check size={15} />{block}</li>)}</ul>
            <To to="/signin" className="nvop-button nvop-button-dark">Open workspace</To>
          </div>
          <div className="nvop-department-art" role="img" aria-label={`${shown.name} workflow: ${shown.blocks.join(", ")}`}><div className="nvop-scene-slot"><OperationsScene key={at} mode="department" reduced={reduced} variant={at} labels={shown.blocks} /></div></div>
        </div>
      </div>
    </section>
  );
}

function Access({ reduced }: { reduced: boolean }) {
  const access = useRef<HTMLElement>(null);
  useScroll((height, edge) => {
    if (access.current) access.current.style.setProperty("--access-progress", String(reduced ? 1 : clamp((height * 0.8 - (access.current.getBoundingClientRect().top - edge)) / (height * 0.6))));
  });
  return (
    <section ref={access} className="nvop-access nvop-light" aria-labelledby="nvop-access-title">
      <div className="nvop-access-wire nvop-access-wire-left" aria-hidden="true"><Boxes strokeWidth={0.4} /></div>
      <div className="nvop-access-wire nvop-access-wire-right" aria-hidden="true"><Layers3 strokeWidth={0.4} /></div>
      <div className="nvop-centered" data-reveal>
        <span className="nvop-eyebrow">Your next step, connected</span><h2 id="nvop-access-title">Bring your work<br />to Nerve.</h2>
        <p>Already part of the team? Your workspace is ready.<br />Need access? Start with your department administrator.</p>
        <div className="nvop-actions"><To className="nvop-button nvop-button-dark" to="/signin">Sign in to Nerve</To><To to="/contact" className="nvop-text-link">Request access</To></div>
      </div>
    </section>
  );
}

const Footer = () => (
  <footer className="nvop-footer nvop-dark">
    <div className="nvop-wrap nvop-footer-grid">
      <div><To to="#top" className="nvop-logo" aria-label="Nerve home"><Brand /></To><p>Your people. Your processes.<br />Your work, connected.</p></div>
      <div><span className="nvop-eyebrow">Platform</span>{navigation.map(([name, to]) => <To key={to} to={to}>{name}</To>)}<To to="#workflows">How it connects</To></div>
      <div><span className="nvop-eyebrow">Departments</span>{departments.map((item) => <To key={item.name} to="#departments">{item.name}</To>)}</div>
      <div><span className="nvop-eyebrow">Your workspace</span><To to="/signin">Sign in</To><To to="/contact">Request access</To><To to="/privacy">Privacy</To><To to="/terms">Terms</To></div>
    </div>
    <div className="nvop-wrap nvop-footer-bottom"><span>© {new Date().getFullYear()} Riverside University · Nerve</span><To to="#top">Back to top</To></div>
  </footer>
);

function Outro({ reduced }: { reduced: boolean }) {
  const outro = useRef<HTMLElement>(null);
  useScroll((height, edge) => {
    if (!outro.current) return;
    const r = outro.current.getBoundingClientRect();
    const progress = reduced ? 1 : clamp((height * 0.35 - (r.top - edge)) / Math.max(1, r.height - height * 0.65));
    const reveal = clamp((progress - 0.03) / 0.32);
    outro.current.style.setProperty("--outro-progress", String(progress));
    outro.current.style.setProperty("--outro-reveal", String(reveal * reveal * (3 - 2 * reveal)));
  });
  return (
    <section ref={outro} className="nvop-outro nvop-dark" aria-label="Nerve: your work, connected">
      <div className="nvop-outro-pin">
        <div className="nvop-outro-meta"><span>NERVE</span><span>YOUR WORK, CONNECTED.<br />RIVERSIDE UNIVERSITY</span><To to="#top">Back to top</To></div>
        <div className="nvop-outro-backdrop" aria-hidden="true"><svg viewBox="0 0 180 180" fill="none"><path d="M24 109 88 25h45l-64 84Z" /><path d="M44 154 108 70h45l-64 84Z" /></svg></div>
        <div className="nvop-outro-mark"><Brand /></div>
        <span className="nvop-outro-caption">THE WORK CONNECTS HERE.</span>
      </div>
    </section>
  );
}
