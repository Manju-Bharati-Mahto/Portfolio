"use client";

import { KeyRound } from "lucide-react";
import { useRouter } from "../../shim/nav";
import { useState } from "react";
import { clearAppKeyAction, setAppKeyAction } from "../../pages/settings/integrations/actions";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { Field, Input } from "../../ui/input";

export function ConfigureKey({ name, app, set }: { name: string; app: boolean; set: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    const r = await setAppKeyAction(name, value);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setValue("");
    setOpen(false);
    router.refresh();
  };
  const clear = async () => {
    setBusy(true);
    setError(null);
    const r = await clearAppKeyAction(name);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setOpen(false);
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="ml-1 inline-flex items-center gap-1 rounded border border-border-strong px-1.5 py-px align-middle text-[12px] text-text-2 hover:bg-surface-3"
      >
        <KeyRound className="h-3 w-3" />
        {app ? "Update" : "Configure"}
      </button>
      {open && (
        <Dialog
          open
          onClose={() => setOpen(false)}
          title={`Configure ${name}`}
          description="Applied immediately. The demo only remembers that a value was saved, never the value itself."
          error={error}
          footerStart={app ? <Button variant="ghost" className="text-critical-ink" disabled={busy} onClick={clear}>Remove</Button> : undefined}
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" loading={busy} disabled={!value.trim()} onClick={save}>Save key</Button>
            </>
          }
        >
          <Field
            label={name}
            htmlFor="app-key-value"
            hint={app ? "A value is already saved in the app. Enter a new one to replace it." : set ? "Currently provided by the server environment. A value saved here overrides it." : "Paste the key or token the provider gave you."}
          >
            <Input id="app-key-value" type="password" autoComplete="off" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Paste the value" autoFocus />
          </Field>
        </Dialog>
      )}
    </>
  );
}
