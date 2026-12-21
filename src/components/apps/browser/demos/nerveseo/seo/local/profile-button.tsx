import { useId, useState } from "react";
import { MapPinned } from "lucide-react";
import type { BusinessProfile } from "@/lib/demos/nerveseo-local-profile-schema";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { ProfileForm } from "./profile-form";

/** The business profile in a dialog. Scans are centred on its location. */
export function ProfileButton({ projectId, initial, asLink }: { projectId: string; initial: BusinessProfile; asLink?: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<{ pending: boolean; error: string | null }>({ pending: false, error: null });
  const formId = useId();
  const close = () => {
    setOpen(false);
    setState({ pending: false, error: null });
  };
  return (
    <>
      {asLink ? (
        <button type="button" className="text-(--n-link) hover:underline" onClick={() => setOpen(true)}>
          Edit business profile
        </button>
      ) : (
        <Button variant="primary" onClick={() => setOpen(true)}>
          <MapPinned className="h-4 w-4" /> Set up business profile
        </Button>
      )}
      <Dialog
        open={open}
        onClose={close}
        title="Business profile"
        description="Your name, address, phone and main category, as customers see them."
        size="lg"
        dismissible={!state.pending}
        error={state.error}
        footer={
          <>
            <Button type="button" variant="ghost" onClick={close} disabled={state.pending}>
              Cancel
            </Button>
            <Button type="submit" form={formId} variant="primary" loading={state.pending}>
              Save profile
            </Button>
          </>
        }
      >
        <ProfileForm projectId={projectId} initial={initial} onDone={close} formId={formId} onStateChange={setState} />
      </Dialog>
    </>
  );
}
