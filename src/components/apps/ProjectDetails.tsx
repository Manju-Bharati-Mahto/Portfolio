import { portfolio } from "@/config/portfolio.data";
import { Icon } from "@/components/os/Icons";
import type { AppProps } from "@/config/apps.registry";
import { visit } from "@/lib/actions";
import { useWindowStore } from "@/store/useWindowStore";

export default function ProjectDetails({ windowId, param }: AppProps) {
  const p = portfolio.projects.find((x) => x.id === param);
  if (!p) return <p className="p-6">This project was moved or deleted.</p>;
  const rows = [["Year", p.year], ["My role", p.role], ["Built with", p.stack.join(", ")]];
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
        {p.image && <img src={p.image} alt={`Screenshot of ${p.name}`} className="mb-3.5 w-full border border-[#a9b4c0]" />}
        <dl className="grid grid-cols-[84px_1fr] gap-y-1.5">
          {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-[#555]">{k}:</dt><dd>{v}</dd></div>)}
        </dl>
        <hr className="my-3.5 border-hair" />
        <p className="max-w-[60ch] whitespace-pre-line text-[13px] leading-relaxed max-md:text-[15px]">{p.description}</p>
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-2 pt-3">
        <button className="btn btn-default" onClick={() => visit(`${p.name} live site`, p.liveUrl)}>Open live site</button>
        <button className="btn" onClick={() => visit(`${p.name} source code`, p.codeUrl)}>View code</button>
        <button className="btn" onClick={() => useWindowStore.getState().close(windowId)}>Close</button>
      </div>
    </div>
  );
}
