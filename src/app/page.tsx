import { OSRoot } from "@/components/os/OSRoot";
import { portfolio as p } from "@/config/portfolio.data";

/** Server shell. The markup inside OSRoot is what search engines and no-JS visitors get. */
export default function Page() {
  return (
    <main>
      <OSRoot>
        <div className="fixed inset-0 grid place-items-center bg-black text-center text-white">
          <div>
            <h1 className="text-[19px] font-light">{p.name}</h1>
            <p className="mt-1.5 text-[13px] text-white/70">{p.role}</p>
          </div>
        </div>
      </OSRoot>
      <noscript>
        <div style={{ position: "fixed", inset: 0, overflow: "auto", padding: 32, background: "#fff", zIndex: 999 }}>
          <h2>{p.name}</h2>
          <p style={{ whiteSpace: "pre-wrap" }}>{p.about}</p>
          <h2>Projects</h2>
          <ul>{p.projects.map((x) => <li key={x.id}>{x.name}: {x.tagline}</li>)}</ul>
          <h2>Contact</h2>
          <ul>{p.socials.filter((s) => s.url).map((s) => <li key={s.id}><a href={s.url}>{s.label}</a></li>)}</ul>
        </div>
      </noscript>
    </main>
  );
}
