import { useEffect } from "react";
import { portfolio } from "@/config/portfolio.data";
import { Icon } from "@/components/os/Icons";
import type { AppProps } from "@/config/apps.registry";
import { demoUrl } from "@/config/demos";
import { browse, visit } from "@/lib/actions";
import { useBrief } from "@/store/useBrief";
import { useWindowStore } from "@/store/useWindowStore";
import { mediaUrl, useContent } from "@/store/useContent";

export default function ProjectDetails({ windowId, param }: AppProps) {
  // Draws again with new content, without rebuilding the window, so the brief below isn't shown twice.
  useContent((s) => s.rev);
  const p = portfolio.projects.find((x) => x.id === param);
  // However the window was opened (folder, Start menu search, a link), the brief comes with it.
  useEffect(() => {
    if (param) useBrief.getState().show(param);
  }, [param]);
  if (!p) return <p className="p-6">This project was moved or deleted.</p>;
  const skills = portfolio.skills.flatMap((g) => g.items.filter((s) => s.projects.includes(p.id)).map((s) => s.name));
  const rows = [["Year", p.year], ["My role", p.role], ["Built with", p.stack.join(", ")], ["Skills used", skills.join(", ")]].filter(([, v]) => v);
  const links = [p.demo ? { label: "Try the demo", url: demoUrl(p.demo) } : { label: "Open live site", url: p.liveUrl }, ...(p.links ?? []), { label: "View code", url: p.codeUrl }].filter((l) => l.url);
  return (
    <div className="flex h-full flex-col bg-[#f0f0f0] p-3">
      <div className="-mb-px w-max rounded-t-[3px] border border-b-0 border-[#919b9c] bg-white px-3 py-1">General</div>
      <div className="scroll min-h-0 flex-1 select-text border border-[#919b9c] bg-white p-4">
        <div className="flex items-center gap-4">
          <Icon name="project" size={44} className="shrink-0" />
          <div className="min-w-0">
            <h3 className="text-[16px] leading-tight text-heading">{p.name}</h3>
            <p className="mt-1">{p.tagline}</p>
          </div>
        </div>
        <hr className="my-3.5 border-hair" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.image && <img src={mediaUrl(p.image)} alt={`Screenshot of ${p.name}`} className="mb-3.5 w-full border border-[#a9b4c0]" />}
        <dl className="grid grid-cols-[84px_1fr] gap-y-1.5">
          {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-[#555]">{k}:</dt><dd>{v}</dd></div>)}
        </dl>
        <hr className="my-3.5 border-hair" />
        <p className="max-w-[60ch] whitespace-pre-line text-[13px] leading-relaxed max-md:text-[15px]">{p.description}</p>
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-2 pt-3">
        {links.map((l, i) => <button key={l.label} className={`btn ${i ? "" : "btn-default"}`} onClick={() => browse(l.url)}>{l.label}</button>)}
        {p.liveUrl && <button className="btn" title={p.demo ? "Opens the real site. The demo login won't work there." : "Opens the site in your own browser"} onClick={() => visit(p.name, p.liveUrl)}>{p.demo ? "Open the real site on my device" : "Open on my device"}</button>}
        <button className="btn" onClick={() => useWindowStore.getState().close(windowId)}>Close</button>
      </div>
    </div>
  );
}
