import { AlertTriangle, Plus, X } from "lucide-react";
import { useRouter } from "../router";
import { useState, useTransition } from "react";
import { deleteCampaignAction, setScheduleAction, updateCampaignAction } from "./actions";
import { DATABASES, tryRootDomain } from "@/lib/demos/nerveseo-format";
import { dateTimeLabel } from "@/lib/demos/nerveseo-format";
import { MAX_COMPETITORS, SOURCE_INFO, type DeviceMode } from "@/lib/demos/nerveseo-position-tracking-types";
import { DomainAvatar } from "../shared/badges";
import { Button } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { ConfirmDialog, useConfirm } from "../ui/confirm";
import { Callout } from "../ui/feedback";
import { Field, Input, Select } from "../ui/input";
import { Segmented } from "../ui/tabs";

type CampaignProps = { db: string; location: string; device: DeviceMode; competitors: string[] };

export function CampaignSettings({ projectId, domain, campaign }: { projectId: string; domain: string; campaign: CampaignProps }) {
  const router = useRouter();
  const [db, setDb] = useState(campaign.db);
  const [location, setLocation] = useState(campaign.location);
  const [device, setDevice] = useState<DeviceMode>(campaign.device);
  const [competitors, setCompetitors] = useState(campaign.competitors);
  const [add, setAdd] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "good" | "critical"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const { confirm, confirmDialog } = useConfirm();
  const targetingChanged = db !== campaign.db || location.trim() !== campaign.location;
  const dirty = targetingChanged || device !== campaign.device || competitors.join("|") !== campaign.competitors.join("|");

  const addCompetitor = () => {
    const next = [...competitors];
    for (const part of add.split(/[\s,]+/).filter(Boolean)) {
      const d = tryRootDomain(part);
      if (!d) return setAddError(`“${part}” is not a valid domain.`);
      if (d === domain) return setAddError("That is your own domain.");
      if (!next.includes(d)) next.push(d);
    }
    if (next.length > MAX_COMPETITORS) return setAddError(`Track at most ${MAX_COMPETITORS} competitors.`);
    setCompetitors(next);
    setAdd("");
    setAddError(null);
  };

  const save = async () => {
    if (targetingChanged && !(await confirm({ title: "Start a new ranking history?", description: "Changing the regional database or location starts a new ranking history. Existing history for this campaign will be deleted.", confirmLabel: "Save and reset history" }))) return;
    start(async () => {
      setMsg(null);
      const res = await updateCampaignAction(projectId, { db, location, device, competitors });
      if (!res.ok) return setMsg({ tone: "critical", text: res.error });
      setMsg({ tone: "good", text: res.data.jobId ? (res.data.reset ? "Saved. History was reset and a new check is running." : "Saved. Rankings are being recalculated.") : "Saved." });
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader title="Campaign" description="Where and how rankings are tracked" />
      <CardBody className="space-y-4">
        {msg && <Callout tone={msg.tone}>{msg.text}</Callout>}
        <div className="grid gap-3.5 @2xl:grid-cols-2">
          <Field label="Search engine" htmlFor="s-engine">
            <Select id="s-engine" value="google" disabled>
              <option value="google">Google</option>
            </Select>
          </Field>
          <Field label="Regional database" htmlFor="s-db">
            <Select id="s-db" value={db} onChange={(e) => setDb(e.target.value)}>
              {DATABASES.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.flag} {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Location (optional)" htmlFor="s-location" error={location.length > 120 ? "Use at most 120 characters." : undefined}>
            <Input id="s-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Country-level" />
          </Field>
          <div>
            <div className="mb-1 text-[13.5px] font-medium text-(--n-text-2)">Device</div>
            <Segmented
              size="md"
              options={[
                { value: "desktop", label: "Desktop" },
                { value: "mobile", label: "Mobile" },
                { value: "both", label: "Both" },
              ]}
              value={device}
              onChange={(v) => setDevice(v as DeviceMode)}
            />
          </div>
        </div>
        {targetingChanged && (
          <p className="flex items-center gap-1.5 text-[13.5px] text-(--n-warning-ink)">
            <AlertTriangle className="h-3.5 w-3.5" /> Saving resets the ranking history (a different market is a different dataset).
          </p>
        )}
        <div>
          <div className="mb-1.5 text-[13.5px] font-medium text-(--n-text-2)">
            Competitors <span className="font-normal text-(--n-text-3)">({competitors.length}/{MAX_COMPETITORS})</span>
          </div>
          <ul className="mb-2 flex flex-wrap gap-1.5">
            {competitors.length === 0 && <li className="text-[13.5px] text-(--n-text-3)">No competitors tracked.</li>}
            {competitors.map((c) => (
              <li key={c} className="inline-flex items-center gap-1.5 rounded-full border border-(--n-border) bg-(--n-surface-2) py-0.5 pr-1 pl-1.5 text-[13.5px]">
                <DomainAvatar domain={c} size={16} /> {c}
                <button type="button" onClick={() => setCompetitors(competitors.filter((x) => x !== c))} className="rounded-full p-0.5 text-(--n-text-3) hover:bg-(--n-surface-3) hover:text-(--n-text)" aria-label={`Remove ${c}`}>
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex max-w-md gap-2">
            <Input value={add} onChange={(e) => setAdd(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCompetitor())} placeholder="competitor.com" aria-label="Add competitor" disabled={competitors.length >= MAX_COMPETITORS} />
            <Button type="button" onClick={addCompetitor} disabled={!add.trim()}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
          {addError && <p className="mt-1 text-[13px] text-(--n-critical-ink)">{addError}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-(--n-border) pt-3">
          <Button variant="ghost" disabled={!dirty || pending} onClick={() => (setDb(campaign.db), setLocation(campaign.location), setDevice(campaign.device), setCompetitors(campaign.competitors), setMsg(null))}>
            Discard
          </Button>
          <Button variant="primary" disabled={!dirty || location.length > 120} loading={pending} onClick={save}>
            Save changes
          </Button>
        </div>
        {confirmDialog}
      </CardBody>
    </Card>
  );
}

export function ScheduleSettings({ projectId, schedule }: { projectId: string; schedule: { cadence: string; enabled: boolean; nextRunAt: string } | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const value = !schedule || !schedule.enabled ? "off" : schedule.cadence === "weekly" ? "weekly" : "daily";
  return (
    <Card>
      <CardHeader title="Automatic updates" description="When rankings are re-checked" />
      <CardBody className="space-y-2">
        <Segmented
          size="md"
          options={[
            { value: "daily", label: "Daily" },
            { value: "weekly", label: "Weekly" },
            { value: "off", label: "Off" },
          ]}
          value={value}
          onChange={(v) =>
            start(async () => {
              setError(null);
              const res = await setScheduleAction(projectId, v as "daily" | "weekly" | "off");
              if (!res.ok) setError(res.error);
              router.refresh();
            })
          }
        />
        <p className="text-[13.5px] text-(--n-text-3)">{pending ? "Saving…" : value === "off" ? "Rankings only update when you click “Update now”." : schedule ? `Next check ${dateTimeLabel(schedule.nextRunAt)}.` : ""}</p>
        {error && <p className="text-[13px] text-(--n-critical-ink)">{error}</p>}
      </CardBody>
    </Card>
  );
}

export function DataSourceSettings() {
  return (
    <Card>
      <CardHeader title="Data source" description={SOURCE_INFO.dataforseo.label} />
      <CardBody className="space-y-2 text-[14px] text-(--n-text-2)">
        <p>Live Google SERPs (top 100) from DataForSEO, one request per keyword and device per check. Search volume and CPC come from Google Ads data.</p>
      </CardBody>
    </Card>
  );
}

export function DangerZone({ projectId, domain }: { projectId: string; domain: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <Card className="border-(--n-critical)/30">
      <CardHeader title="Delete campaign" description="Removes all keywords, tags, ranking history and alert rules of this campaign. The project stays." />
      <CardBody>
        <Button variant="danger" loading={pending} onClick={() => setOpen(true)}>
          Delete campaign
        </Button>
        <ConfirmDialog
          open={open}
          onCancel={() => (setOpen(false), setError(null))}
          onConfirm={() =>
            start(async () => {
              setError(null);
              const res = await deleteCampaignAction(projectId);
              if (!res.ok) return setError(res.error);
              setOpen(false);
              router.replace(`/position-tracking?project=${projectId}`);
              router.refresh();
            })
          }
          title="Delete the Position Tracking campaign?"
          description="All keywords, tags, ranking history and alert rules of this campaign are deleted. The project stays."
          confirmLabel="Delete campaign"
          requireText={domain}
          busy={pending}
          error={error}
        />
      </CardBody>
    </Card>
  );
}
