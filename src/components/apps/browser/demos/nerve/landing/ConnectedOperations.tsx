"use client";
import { useContext, useRef, useState } from "react";
import { workflows } from "./content";
import OperationsScene from "./OperationsScene";
import { clamp, PageContext, To, useScroll } from "./page";

const last = workflows.length - 1;
/** Holds each step for a while, then eases to the next. */
const storyPosition = (timeline: number) => {
  const step = Math.min(last, Math.floor(timeline));
  const blend = clamp((timeline - step - 0.78) / 0.22);
  return step + (step < last ? blend * blend * (3 - 2 * blend) : 0);
};

/** One stage that stays in view while scrolling moves its drawing along. Small windows get tabs instead. */
export default function ConnectedOperations({ reduced }: { reduced: boolean }) {
  const { page } = useContext(PageContext);
  const opening = useRef<HTMLElement>(null);
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const visual = useRef<HTMLDivElement>(null);
  const closing = useRef<HTMLElement>(null);
  /** Where the page was when a tab was chosen, so the drawing starts from finished and not from empty */
  const chosenAt = useRef<number | null>(null);
  const [roomy, setRoomy] = useState(false);
  const [timeline, setTimeline] = useState(0);
  const [chosen, setChosen] = useState(0);
  const [chosenFrame, setChosenFrame] = useState(0);
  const [closingFrame, setClosingFrame] = useState(0);
  const [assembly, setAssembly] = useState(0);
  const story = roomy && !reduced;
  const position = story ? storyPosition(timeline) : chosen;
  const active = Math.round(position);
  const current = workflows[active];

  const headerHeight = () => page.current?.querySelector(".nvop-header")?.getBoundingClientRect().height ?? 0;
  useScroll((height, edge) => {
    const box = page.current;
    if (!box) return;
    const top = (el: Element | null) => (el ? el.getBoundingClientRect().top - edge : Infinity);
    const wide = box.clientWidth > 760 && height >= 640;
    if (wide !== roomy) { chosenAt.current = null; setRoomy(wide); }
    const header = headerHeight();
    section.current?.style.setProperty("--nvop-operations-header-height", `${header}px`);
    if (reduced || !section.current || !pin.current) return;
    setAssembly(clamp((height * 0.25 - top(opening.current)) / (height * 0.4)));
    setClosingFrame(clamp((height * 0.8 - top(closing.current)) / (height * 0.6)));
    if (story) {
      const range = section.current.offsetHeight - pin.current.offsetHeight;
      const next = range > 0 ? clamp((header - top(section.current)) / range) * workflows.length : 0;
      setTimeline(next);
      setChosen(Math.round(storyPosition(next)));
    } else {
      setChosenFrame(clamp(chosenAt.current === null ? (height * 0.8 - top(visual.current)) / (height * 0.6) : 1 + (box.scrollTop - chosenAt.current) / (height * 0.6)));
    }
  });

  const choose = (index: number) => {
    const box = page.current;
    if (!box || !section.current || !pin.current) return;
    setChosen(index);
    setChosenFrame(1);
    if (!story) { chosenAt.current = box.scrollTop; return; }
    const range = section.current.offsetHeight - pin.current.offsetHeight;
    const start = box.scrollTop + section.current.getBoundingClientRect().top - box.getBoundingClientRect().top - headerHeight();
    box.scrollTo({ top: start + (range * (index + 0.75)) / workflows.length, behavior: "smooth" });
  };

  return (
    <>
      <section ref={opening} className="nvop-operations-intro nvop-dark" aria-labelledby="nvop-operations-intro-title">
        <div className="nvop-wrap">
          <h2 id="nvop-operations-intro-title">Streamline your operations.</h2>
          <div className="nvop-operations-overview" role="img" aria-label="Nerve connects team workflows, shared knowledge and role-based access."><OperationsScene mode="overview" assemblyProgress={assembly} reduced={reduced} /></div>
          <div className="nvop-operations-intro-copy"><h3>Plan, coordinate and review<br />in one workspace.</h3><div><h4>Keep the context with the work.</h4><p>Bring projects, approvals, reports and shared knowledge together, with tools shaped around your department.</p></div></div>
        </div>
      </section>
      <section ref={section} id="workflows" className={`nvop-workflows nvop-dark${story ? " is-scroll-story" : ""}`} aria-labelledby="nvop-workflows-title">
        <div ref={pin} className="nvop-operations-pin">
          <div className="nvop-wrap">
            <div className="nvop-operations-heading nvop-centered"><span className="nvop-eyebrow">The work. The context. The next step.</span><h2 id="nvop-workflows-title">Keep your<br />operations connected.</h2></div>
            <div className="nvop-operations-panel">
              <nav className="nvop-workflow-rail" aria-label="Platform walkthrough">
                {workflows.map((item, index) => <button key={item.code} type="button" aria-current={active === index ? "step" : undefined} onClick={() => choose(index)}><span>{item.code}</span>{item.name}</button>)}
              </nav>
              <div className="nvop-workflow-copy-stage">
                <div className="nvop-workflow-copy-panels" aria-live={story ? "off" : "polite"}>
                  {workflows.map((item, index) => (
                    <article key={item.code} className={`nvop-workflow-copy${active === index ? " is-active" : ""}`} aria-hidden={active !== index}>
                      <span className="nvop-eyebrow">{item.code} / {item.name}</span><h3>{item.title}</h3><p>{item.copy}</p>
                      <div className="nvop-workflow-tags">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                    </article>
                  ))}
                </div>
                <To className="nvop-text-link" to="#modules">Explore the capabilities</To>
              </div>
              <div ref={visual} className="nvop-workflow-visual" role="img" aria-label={`${current.name}: ${current.tags.join(", ")}`}>
                <div className="nvop-scene-slot"><OperationsScene sequenceProgress={position} sequenceTimeline={story ? timeline : undefined} frameProgress={chosenFrame} reduced={reduced} /></div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section ref={closing} className="nvop-operations-upgrade nvop-dark" aria-labelledby="nvop-operations-upgrade-title">
        <div className="nvop-upgrade-lines" aria-hidden="true"><OperationsScene mode="upgrade" frameProgress={closingFrame} reduced={reduced} /></div>
        <div className="nvop-upgrade-copy"><h2 id="nvop-operations-upgrade-title">Upgrade your operations.</h2><p>Your teams. Your knowledge.<br />One connected workspace.</p><To className="nvop-button nvop-button-light" to="/signin">Open workspace</To></div>
      </section>
    </>
  );
}
