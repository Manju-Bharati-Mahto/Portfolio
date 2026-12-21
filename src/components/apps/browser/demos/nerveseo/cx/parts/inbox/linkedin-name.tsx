"use client";

import Link from "../../shim/link";
import { Pencil } from "lucide-react";
import { useRouter } from "../../shim/nav";
import { useState } from "react";
import { nameLinkedInPersonAction } from "../../pages/inbox/actions";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { Field, Input } from "../../ui/input";

export function LinkedInNameFix({ brand, urn, postUrl }: { brand: string; urn: string; postUrl?: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setBusy(true); setError(null);
    const r = await nameLinkedInPersonAction(brand, urn, name, link);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setOpen(false);
    router.refresh();
  };
  return (
    <>
      <button type="button" onClick={() => { setError(null); setOpen(true); }} className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-link hover:underline">
        <Pencil className="h-3 w-3" /> Add their name from LinkedIn
      </button>
      {open && (
        <Dialog open onClose={() => setOpen(false)} title="Name this LinkedIn member" error={error} onSubmit={save}
          description="LinkedIn doesn't send the author's name for posts that mention your page. Open the post, copy their name, and every ticket from this person updates."
          footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" variant="primary" loading={busy} disabled={name.trim().length < 2}>Save name</Button></>}>
          <div className="space-y-3">
            {postUrl && <Link href={postUrl} className="text-[13.5px] text-link hover:underline">Open the post on LinkedIn →</Link>}
            <Link href={`/cx/settings/linkedin-people?brand=${brand}`} className="block text-[13.5px] text-link hover:underline">Name everyone in LinkedIn people →</Link>
            <Field label="Name" htmlFor="li-name"><Input id="li-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="As shown on LinkedIn" /></Field>
            <Field label="Profile link (optional)" htmlFor="li-link" hint="Shows their username under the name and lets the team check it's the right person.">
              <Input id="li-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.linkedin.com/in/…" />
            </Field>
          </div>
        </Dialog>
      )}
    </>
  );
}
