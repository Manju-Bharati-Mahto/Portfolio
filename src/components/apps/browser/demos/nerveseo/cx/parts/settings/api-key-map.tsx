import { ChevronRight, CircleCheck, CircleDashed, Database, KeyRound, Sparkles } from "lucide-react";
import Link from "../../shim/link";
import { Fragment } from "react";
import type { CredentialStatus } from "../../model/admin/credentials";
import { Badge } from "../../ui/badge";
import { ConfigureKey } from "./configure-key";
import { cn } from "@/lib/cn";

const code = "rounded border border-border bg-surface-2 px-1 py-px font-mono text-[12px] text-text break-all";

export function ApiKeyMap({ items, llm, brandId, className }: { items: CredentialStatus[]; llm: string | null; brandId: string; className?: string }) {
  const sections = [
    { id: "keys", title: "Server keys", items: items.filter((c) => c.storage === "env") },
    { id: "saved", title: "Saved in the app", items: items.filter((c) => c.storage === "db") },
  ];
  const keys = sections[0].items, on = keys.filter((c) => c.configured).length;
  const href = (h: string) => `${h}${h.includes("?") ? "&" : "?"}brand=${brandId}`;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13.5px] text-text-2">
        <span>
          <span className="font-semibold text-text">{on}</span> of {keys.length} server keys configured
        </span>
        <p className="flex min-w-0 items-start gap-1.5">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-3" />
          <span className="min-w-0">
            {llm ? (
              <>AI writing features use <span className="font-medium text-text">{llm}</span></>
            ) : (
              <>
                AI writing features need one of{" "}
                {["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "GEMINI_API_KEY"].map((v, i) => (
                  <Fragment key={v}>
                    {i > 0 && " or "}
                    <code className={cn(code, "break-normal whitespace-nowrap")}>{v}</code>
                  </Fragment>
                ))}
              </>
            )}
          </span>
        </p>
      </div>
      {sections.map((s) =>
        s.items.length ? (
          <section key={s.id} className="overflow-hidden rounded-md border border-border">
            <h3 className="border-b border-border bg-surface-2 px-3 py-1.5 text-[12.5px] font-semibold tracking-wide text-text-3 uppercase">{s.title}</h3>
            <ul className="divide-y divide-border">
              {s.items.map((c) => (
                <li key={c.id}>
                  <Row c={c} href={href} />
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
      <p className="flex items-start gap-1.5 text-[13px] text-text-3">
        <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Keys with a <span className="font-medium text-text">Configure</span> button can be set here and apply immediately. Other server variables are read from the environment; values are never shown.
      </p>
    </div>
  );
}

function Row({ c, href }: { c: CredentialStatus; href: (h: string) => string }) {
  const tone = c.configured == null ? "info" : c.configured ? "good" : c.unsetNote ? "neutral" : "warning";
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-3 transition-transform group-open:rotate-90" />
        {c.configured == null ? (
          <Database className="h-4 w-4 shrink-0 text-link" aria-hidden />
        ) : c.configured ? (
          <CircleCheck className="h-4 w-4 shrink-0 text-good-ink" aria-hidden />
        ) : (
          <CircleDashed className="h-4 w-4 shrink-0 text-text-3" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-text">{c.label}</span>
          <span className="block truncate text-[12.5px] text-text-3">
            {c.provider}
            {` · CX ${c.powers.length}`}
          </span>
        </span>
        <Badge tone={tone} className="max-w-[45%] truncate">
          <span className="truncate">{c.statusLabel}</span>
        </Badge>
      </summary>
      <div className="space-y-2 px-3 pb-3 pl-9 text-[13.5px] text-text-2">
        {c.env.length > 0 && (
          <p>
            <span className="text-text-3">{c.env.length > 1 ? "Set any one: " : "Set: "}</span>
            {c.env.map((g, i) => (
              <Fragment key={i}>
                {i > 0 && <span className="mx-1 text-text-3">or</span>}
                {g.map((v, j) => (
                  <Fragment key={v.name}>
                    {j > 0 && <span className="mx-0.5 text-text-3">+</span>}
                    <code className={code} title={v.set ? "Set" : "Not set"}>
                      {v.name}
                      {v.set && <span className="ml-1 text-good-ink">✓</span>}
                    </code>
                    {v.configurable && <ConfigureKey name={v.name} app={v.app} set={v.set} />}
                  </Fragment>
                ))}
              </Fragment>
            ))}
          </p>
        )}
        {c.optional.length > 0 && (
          <p>
            <span className="text-text-3">Optional: </span>
            {c.optional.map((v) => (
              <Fragment key={v.name}>
                <code className={cn(code, "mr-1 inline-block")}>
                  {v.name}
                  {v.set && <span className="ml-1 text-good-ink">✓</span>}
                </code>
                {v.configurable && <ConfigureKey name={v.name} app={v.app} set={v.set} />}
              </Fragment>
            ))}
          </p>
        )}
        {c.savedAt && (
          <p>
            <span className="text-text-3">Saved per brand in </span>
            <Link href={href(c.savedAt.href)} className="text-link hover:underline">
              CX · {c.savedAt.label}
            </Link>
          </p>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-8 shrink-0 text-[12px] font-semibold text-link">CX</span>
          {c.powers.map((p) => (
            <Link key={`${p.href}${p.feature}`} href={href(p.href)} className="rounded bg-surface-3 px-1.5 py-0.5 text-[12.5px] text-text-2 hover:text-link hover:underline">
              {p.feature}
            </Link>
          ))}
        </div>
      </div>
    </details>
  );
}
