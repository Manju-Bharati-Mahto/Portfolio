import { Download, FilePlus2, Sparkles, Wand2 } from "lucide-react";
import { Link } from "../../router";
import { useRouter } from "../../router";
import { useState } from "react";
import { draftFromBriefAction, generateBriefAction } from "../actions";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Checkbox, Field, Input, Select, Textarea } from "../../ui/input";
import { DATABASES } from "@/lib/demos/nerveseo-format";
import { displayUrl, downloadBlob, timeAgo } from "@/lib/demos/nerveseo-format";
import { briefDocumentMarkdown, featureName } from "@/lib/demos/nerveseo-optimizer-brief-export";
import { FORMAT_LABEL, INTENT_LABEL } from "@/lib/demos/nerveseo-optimizer-intent";
import type { BriefRow } from "@/lib/demos/nerveseo-optimizer-store";
import type { Brief } from "@/lib/demos/nerveseo-optimizer-types";
import { flashScore } from "../score-flash";

const downloadBrief = (brief: Brief) =>
  downloadBlob(`content-brief-${brief.keyword.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 60).toLowerCase() || "brief"}.md`, new Blob([briefDocumentMarkdown(brief)], { type: "text/markdown;charset=utf-8" }));

function PagesAnalysed({ brief }: { brief: Brief }) {
  const pages = brief.competitors ?? [];
  if (!pages.length) return null;
  return (
    <div>
      <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-(--n-text-3) uppercase">Pages analysed ({pages.length})</h3>
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[520px] text-[13.5px]">
          <thead className="text-left text-(--n-text-3)">
            <tr className="border-b border-(--n-border)">
              <th className="py-1.5 pr-2 font-medium">#</th>
              <th className="py-1.5 pr-2 font-medium">Page</th>
              <th className="py-1.5 pr-2 text-right font-medium">Words</th>
              <th className="py-1.5 font-medium">Format</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((c) => (
              <tr key={c.url} className="border-b border-(--n-border) last:border-0">
                <td className="py-1.5 pr-2 text-(--n-text-3)">{c.position ?? "–"}</td>
                <td className="max-w-[360px] py-1.5 pr-2">
                  <Link href={c.url} target="_blank" rel="noreferrer noopener" className="block truncate text-(--n-link) hover:underline">
                    {c.title || displayUrl(c.url)}
                  </Link>
                  <span className="block truncate text-(--n-text-3)">{c.domain}</span>
                </td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{c.words.toLocaleString("en-US")}</td>
                <td className="py-1.5">{c.format ? FORMAT_LABEL[c.format] : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BriefView({ id, brief, draftId }: { id: string; brief: Brief; draftId: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="brand">{INTENT_LABEL[brief.intent]}</Badge>
        <Badge tone="neutral">{FORMAT_LABEL[brief.format]}</Badge>
        <Badge tone="neutral">{brief.funnel} stage</Badge>
        {brief.wordRange && (
          <Badge tone="neutral">
            {brief.wordRange[0].toLocaleString()}–{brief.wordRange[1].toLocaleString()} words
          </Badge>
        )}
        <Badge tone={brief.generatedBy === "ai" ? "info" : "neutral"}>{brief.generatedBy === "ai" ? "Written by AI" : "From research"}</Badge>
      </div>
      <p className="text-[14px] text-(--n-text-2)">{brief.audience}</p>
      <div className="grid gap-4 @4xl:grid-cols-2">
        <div>
          <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-(--n-text-3) uppercase">Outline</h3>
          <ul className="space-y-1">
            {brief.outline.map((o, i) => (
              <li key={i} className={o.level === 3 ? "ml-5 text-[13.5px]" : "text-[14px]"}>
                <span className="font-medium text-(--n-text)">
                  {o.level === 2 ? "H2" : "H3"} · {o.text}
                </span>
                {o.notes && <span className="block text-[13px] text-(--n-text-3)">{o.notes}</span>}
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3 text-[14px]">
          <div>
            <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-(--n-text-3) uppercase">Title ideas</h3>
            <ul className="list-disc space-y-0.5 pl-5 text-(--n-text)">
              {brief.titleIdeas.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-(--n-text-3) uppercase">Meta description</h3>
            <p className="text-(--n-text-2)">{brief.metaDescription}</p>
          </div>
          {brief.questions.length > 0 && (
            <div>
              <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-(--n-text-3) uppercase">Questions to answer</h3>
              <ul className="list-disc space-y-0.5 pl-5 text-(--n-text-2)">
                {brief.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          )}
          {brief.entities.length > 0 && (
            <div>
              <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-(--n-text-3) uppercase">Entities</h3>
              <div className="flex flex-wrap gap-1">
                {brief.entities.map((e) => (
                  <Badge key={e}>{e}</Badge>
                ))}
              </div>
            </div>
          )}
          {brief.coverage.length > 0 && (
            <div>
              <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-(--n-text-3) uppercase">Concepts to cover</h3>
              <div className="flex flex-wrap gap-1">
                {brief.coverage.map((e) => (
                  <Badge key={e} tone="info">
                    {e}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {brief.serpFeatures && brief.serpFeatures.length > 0 && (
            <div>
              <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-(--n-text-3) uppercase">SERP features</h3>
              <div className="flex flex-wrap gap-1">
                {brief.serpFeatures.map((f) => (
                  <Badge key={f}>{featureName(f)}</Badge>
                ))}
              </div>
            </div>
          )}
          <p className="text-[13px] text-(--n-text-3)">Sources: {brief.sources.join(", ")}</p>
        </div>
      </div>
      <PagesAnalysed brief={brief} />
      <div className="flex flex-wrap items-center gap-2">
      <Button onClick={() => downloadBrief(brief)}>
        <Download className="h-4 w-4" /> Download Markdown
      </Button>
      {draftId ? (
        <Link href={`/optimizer?doc=${draftId}`} className="text-[14px] text-(--n-link) hover:underline">
          Open the draft created from this brief →
        </Link>
      ) : (
        <Button
          variant="primary"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            const r = await draftFromBriefAction(id);
            setBusy(false);
            if (!r.ok) return flashScore({ title: "Draft not created", detail: r.error, error: true });
            router.push(`/optimizer?doc=${r.data.id}`);
          }}
        >
          {!busy && <FilePlus2 className="h-4 w-4" />} Create a draft from this brief
        </Button>
      )}
      </div>
    </div>
  );
}

export function BriefGenerator({
  briefs,
  aiOn,
  serpOn,
  defaultKeyword,
  defaultDb,
  query,
}: {
  briefs: BriefRow[];
  aiOn: boolean;
  serpOn: boolean;
  defaultKeyword?: string;
  defaultDb?: string;
  query?: { q?: string; db?: string };
}) {
  const router = useRouter();
  const known = (code?: string) => (code && DATABASES.some((d) => d.code === code.toUpperCase()) ? code.toUpperCase() : undefined);
  const initialDb = known(query?.db) ?? known(defaultDb) ?? "IN";
  const initialKeyword = query?.q?.trim() || defaultKeyword || "";
  const [f, setF] = useState({ keyword: initialKeyword, db: initialDb, competitors: "", audience: "", useAi: aiOn });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const asked = query?.q?.trim().toLowerCase();
  const [open, setOpen] = useState<string | null>(asked ? (briefs.find((b) => b.keyword.toLowerCase() === asked && b.db === initialDb)?.id ?? null) : (briefs[0]?.id ?? null));
  const current = briefs.find((b) => b.id === open);
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Generate a content brief" description={`${serpOn ? "Uses the live Google top 10 (DataForSEO)" : "Uses the competitor URLs you add"}, People Also Ask and Google Autocomplete${aiOn ? ", then Claude writes the brief" : ""}.`} />
        <CardBody className="space-y-3">
          <div className="grid gap-3 @3xl:grid-cols-[1fr_110px]">
            <Field label="Keyword or topic">
              <Input value={f.keyword} onChange={(e) => setF({ ...f, keyword: e.target.value })} placeholder="e.g. bba vs bcom which is better" />
            </Field>
            <Field label="Market">
              <Select value={f.db} onChange={(e) => setF({ ...f, db: e.target.value })}>
                {DATABASES.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid gap-3 @3xl:grid-cols-2">
            <Field label="Competitor URLs (optional)" hint="One per line">
              <Textarea rows={2} value={f.competitors} onChange={(e) => setF({ ...f, competitors: e.target.value })} />
            </Field>
            <Field label="Audience (optional)">
              <Input value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })} placeholder="Class 12 students and parents in Maharashtra" />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-[14px] text-(--n-text)" title={aiOn ? "" : "Add an AI key (Anthropic, OpenAI, Gemini or Sarvam) on the server"}>
            <Checkbox checked={f.useAi} disabled={!aiOn} onChange={(e) => setF({ ...f, useAi: e.target.checked })} />
            Write the brief with AI {aiOn ? "" : "(not configured – the brief is built from research)"}
          </label>
          <Button
            variant="primary"
            loading={busy}
            disabled={!f.keyword.trim()}
            onClick={async () => {
              setBusy(true);
              setError(null);
              const r = await generateBriefAction({ keyword: f.keyword, db: f.db, competitors: f.competitors.split(/\s+/).filter(Boolean), audience: f.audience || undefined, useAi: f.useAi && aiOn });
              setBusy(false);
              if (!r.ok) return setError(r.error);
              setOpen(r.data.id);
              router.refresh();
            }}
          >
            {!busy && (f.useAi && aiOn ? <Sparkles className="h-4 w-4" /> : <Wand2 className="h-4 w-4" />)} Generate brief
          </Button>
          {error && <p className="text-[14px] text-(--n-critical-ink)">{error}</p>}
        </CardBody>
      </Card>
      {current && (
        <Card>
          <CardHeader title={`Brief: ${current.keyword}`} description={`${current.db} · ${timeAgo(current.createdAt)}`} />
          <CardBody>
            <BriefView id={current.id} brief={current.brief} draftId={current.draftId} />
          </CardBody>
        </Card>
      )}
      {briefs.length > 1 && (
        <Card>
          <CardHeader title="Recent briefs" />
          <CardBody>
            <ul className="divide-y divide-(--n-border)">
              {briefs.map((b) => (
                <li key={b.id}>
                  <button type="button" onClick={() => setOpen(b.id)} className="flex w-full items-center justify-between gap-2 py-2 text-left text-[14px] hover:text-(--n-link)">
                    <span className="truncate">{b.keyword}</span>
                    <span className="shrink-0 text-[13px] text-(--n-text-3)">
                      {b.brief.generatedBy === "ai" ? "Claude" : "research"} · {timeAgo(b.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
