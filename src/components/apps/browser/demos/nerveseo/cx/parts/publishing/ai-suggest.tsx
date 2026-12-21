"use client";

import { Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { suggestCaptionsAction } from "../../pages/publishing/actions";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { Field, Input } from "../../ui/input";
import { pubChannel } from "../../model/publishing/core";

export function AiSuggest({ brandId, text, channel, onUse, disabled }: { brandId: string; text: string; channel: string; onUse: (t: string) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [brief, setBrief] = useState("");
  const [items, setItems] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const suggest = () =>
    !pending &&
    start(async () => {
      const r = await suggestCaptionsAction(brandId, { text, channel, brief });
      if (!r.ok) return setError(r.error);
      setError(null);
      setItems(r.data);
    });
  return (
    <>
      <Button size="sm" disabled={disabled} onClick={() => setOpen(true)}>
        <Sparkles className="h-3.5 w-3.5" /> Suggest captions
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Caption ideas for ${pubChannel(channel)?.name ?? channel}`}
        description="The demo has no AI model. These are made from the sentences of your own draft; review before using."
        size="lg"
        error={error}
        onSubmit={suggest}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={pending}>
              <Sparkles className="h-3.5 w-3.5" /> {items ? "Suggest again" : "Suggest"}
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Field label="Brief (optional)" htmlFor="ai-brief">
            <Input id="ai-brief" autoFocus value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Audience, tone, call to action…" />
          </Field>
          {items?.map((t, i) => (
            <div key={i} className="rounded-md border border-border p-3 text-[14px]">
              <p className="whitespace-pre-wrap">{t}</p>
              <Button size="sm" className="mt-2" onClick={() => { onUse(t); setOpen(false); }}>
                Use this
              </Button>
            </div>
          ))}
        </div>
      </Dialog>
    </>
  );
}

