import { ListPlus } from "lucide-react";
import { useRouter } from "../router";
import { useData } from "../store";
import { type FormEvent, useMemo, useState, useTransition } from "react";
import { addKeywordsAction, createListAction } from "../keyword-strategy/actions";
import { database } from "@/lib/demos/nerveseo-format";
import { compact } from "@/lib/demos/nerveseo-format";
import { listLists } from "@/lib/demos/nerveseo-keywords-lists";
import { cn } from "@/lib/cn";
import { Button, ButtonLink } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Callout } from "../ui/feedback";
import { Input } from "../ui/input";

type Result = { id: string; name: string; added: number; skipped: number };

interface AddToListProps {
  onClose: () => void;
  keywords: string[];
  db: string;
  defaultName?: string;
  from?: string;
  onAdded?: (r: Result) => void;
  navigate?: boolean;
}

/** The form starts fresh every time it opens, so it only exists while it is open. */
export const AddToListDialog = ({ open, ...props }: AddToListProps & { open: boolean }) => (open ? <AddToList {...props} /> : null);

function AddToList({ onClose, keywords, db, defaultName, from = "manual", onAdded, navigate }: AddToListProps) {
  const router = useRouter();
  const keywordsData = useData().keywords;
  const lists = useMemo(() => listLists(keywordsData), [keywordsData]);
  const [target, setTarget] = useState(lists[0]?.id ?? "new");
  const [name, setName] = useState(defaultName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setError(null);
    start(async () => {
      if (target === "new") {
        const res = await createListAction({ name, db, keywords, from });
        if (!res.ok) return setError(res.error);
        finish({ id: res.data.id, name, added: res.data.added, skipped: res.data.skipped });
      } else {
        const res = await addKeywordsAction(target, keywords, from);
        if (!res.ok) return setError(res.error);
        finish({ id: target, name: lists.find((l) => l.id === target)?.name ?? "list", added: res.data.added, skipped: res.data.skipped });
      }
    });
  };
  const finish = (r: Result) => {
    onAdded?.(r);
    if (navigate) router.push(`/keyword-strategy?list=${r.id}`);
    else setDone(r);
  };

  const chosen = lists.find((l) => l.id === target);
  return (
    <Dialog
      open
      onClose={onClose}
      title="Add to keyword list"
      description={`${keywords.length.toLocaleString()} keyword${keywords.length === 1 ? "" : "s"} · ${database(db).flag} ${database(db).name}`}
      dismissible={!pending}
      error={done ? null : error}
      footer={
        done ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <ButtonLink href={`/keyword-strategy?list=${done.id}`} variant="primary" onClick={onClose}>
              Open list
            </ButtonLink>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} type="button" disabled={pending}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="add-to-list-form" loading={pending} disabled={pending || !keywords.length || (target === "new" && !name.trim())}>
              Add {keywords.length > 1 ? `${keywords.length.toLocaleString()} keywords` : "keyword"}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <Callout tone="good" title={`Added to “${done.name}”`}>
          {done.added.toLocaleString()} new keyword{done.added === 1 ? "" : "s"} added{done.skipped ? `, ${done.skipped.toLocaleString()} already in the list` : ""}.
        </Callout>
      ) : (
        <form id="add-to-list-form" onSubmit={submit} className="space-y-3">
          <div className="rounded-md border border-(--n-border) bg-(--n-surface-2) px-3 py-2 text-[13.5px] text-(--n-text-2)">
            <span className="line-clamp-2">{keywords.slice(0, 12).join(", ")}{keywords.length > 12 ? ` and ${keywords.length - 12} more` : ""}</span>
          </div>
            <div className="space-y-1" role="radiogroup" aria-label="Keyword list">
              {lists.map((l) => (
                <label key={l.id} className={cn("flex items-center gap-2.5 rounded-md border px-3 py-2 text-[14px]", target === l.id ? "border-(--n-brand) bg-(--n-brand-soft)/50" : "border-(--n-border) hover:bg-(--n-surface-2)")}>
                  <input type="radio" name="list" value={l.id} checked={target === l.id} onChange={() => setTarget(l.id)} className="accent-[var(--n-brand)]" autoFocus={target === l.id} />
                  <span className="min-w-0 flex-1 truncate font-medium text-(--n-text)">{l.name}</span>
                  <span className="shrink-0 text-[13px] text-(--n-text-3)">
                    {database(l.db).flag} {l.keywords.toLocaleString()} kw · {compact(l.volume)} vol
                  </span>
                </label>
              ))}
              <label className={cn("flex items-center gap-2.5 rounded-md border px-3 py-2 text-[14px]", target === "new" ? "border-(--n-brand) bg-(--n-brand-soft)/50" : "border-(--n-border) hover:bg-(--n-surface-2)")}>
                <input type="radio" name="list" value="new" checked={target === "new"} onChange={() => setTarget("new")} className="accent-[var(--n-brand)]" autoFocus={target === "new"} />
                <span className="shrink-0 font-medium text-(--n-text)">New list</span>
                <Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setTarget("new");
                  }}
                  placeholder="List name"
                  aria-label="New list name"
                  maxLength={80}
                  className="h-7.5"
                />
              </label>
            </div>
          {chosen && chosen.db !== database(db).code && (
            <p className="text-[13px] text-(--n-text-3)">
              This list uses the {database(chosen.db).flag} {database(chosen.db).name} database; metrics will be fetched for that market.
            </p>
          )}
        </form>
      )}
    </Dialog>
  );
}

export function AddToListButton({
  keywords,
  db,
  defaultName,
  from,
  label = "Add to list",
  variant = "secondary",
  size = "md",
  className,
}: {
  keywords: string[];
  db: string;
  defaultName?: string;
  from?: string;
  label?: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)} disabled={!keywords.length} className={className}>
        <ListPlus className="h-4 w-4" /> {label}
      </Button>
      <AddToListDialog open={open} onClose={() => setOpen(false)} keywords={keywords} db={db} defaultName={defaultName} from={from} />
    </>
  );
}
