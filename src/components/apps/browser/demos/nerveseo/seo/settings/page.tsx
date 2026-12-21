import { CircleCheck, CircleDashed, Palette, Plug, ShieldAlert, User, Wallet } from "lucide-react";
import { demos } from "@/config/demos";
import { monthlySpend } from "@/lib/demos/nerveseo-data";
import { dateLabel, money } from "@/lib/demos/nerveseo-format";
import { daysAgo } from "@/lib/demos/nerveseo-projects";
import { Link, type PageProps } from "../router";
import { Page, PageHeader } from "../shell/page";
import { useData } from "../store";
import { Badge } from "../ui/badge";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Callout } from "../ui/feedback";
import { Bar } from "../ui/progress";
import { TabsNav } from "../ui/tabs";
import { BudgetForm, DeleteAccount, PasswordForm, ProfileForm, SignOutOthers, ThemeSelector } from "./account-forms";
import { AccountSummary } from "./account-summary";
import { integrations } from "./integrations";

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "budget", label: "Budget", icon: Wallet },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "danger", label: "Danger zone", icon: ShieldAlert },
];
const CAP = 250;

export default function SettingsPage({ sp }: PageProps) {
  const data = useData();
  const tab = TABS.find((t) => t.id === sp.tab)?.id ?? "profile";
  const me = demos.nerveseo.accounts.find((a) => a.start === "/dashboard")!;
  const name = data.displayName ?? me.name;
  const spend = monthlySpend(data);
  const counts = { projects: data.projects.length, reports: data.reports.saved.length };
  const s = (n: number) => (n === 1 ? "" : "s");

  return (
    <Page>
      <PageHeader breadcrumbs={[{ label: "Settings" }]} title="Settings" description="Your profile, data providers, spending limits and preferences." />
      <TabsNav
        className="mb-5"
        items={TABS.map((t) => ({
          href: t.id === "profile" ? "/settings" : `/settings?tab=${t.id}`,
          label: (
            <span className="inline-flex items-center gap-1.5">
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </span>
          ),
        }))}
      />

      {tab === "profile" && (
        <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4">
            <Card>
              <CardHeader title="Profile" description="How you appear in Nerve Signal and on reports you create." />
              <CardBody><ProfileForm key={name} name={name} email={me.email} /></CardBody>
            </Card>
            <Card>
              <CardHeader title="Password" description="You'll need your current password to set a new one." />
              <CardBody><PasswordForm /></CardBody>
            </Card>
            <Card>
              <CardHeader title="Sessions" description="Browsers and devices signed in to your account." />
              <CardBody><SignOutOthers others={data.otherSessions} /></CardBody>
            </Card>
          </div>
          <AccountSummary name={name} email={me.email} since={dateLabel(daysAgo(212))} {...counts} />
        </div>
      )}

      {tab === "integrations" && <Integrations />}

      {tab === "budget" && (
        <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card>
            <CardHeader title="Monthly API budget" description="Paid provider calls (DataForSEO) stop when your budget for the month is used up." />
            <CardBody><BudgetForm budget={data.budget} cap={CAP} spend={spend} /></CardBody>
          </Card>
          <Card className="h-fit">
            <CardHeader title="This month" href="/activity?tab=usage" />
            <CardBody className="space-y-3 text-[14px]">
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[23px] font-semibold text-(--n-text)">{money(spend)}</span>
                  <span className="text-(--n-text-3)">of {money(data.budget)}</span>
                </div>
                <Bar value={spend} max={data.budget || 1} className="mt-2 h-2" color={spend / (data.budget || 1) > 0.9 ? "var(--n-critical)" : "var(--n-brand)"} />
              </div>
              <div className="flex justify-between gap-2 text-[13.5px] text-(--n-text-2)">
                <span>Per-user cap</span>
                <span className="font-medium text-(--n-text)">{money(CAP)}</span>
              </div>
              <p className="text-[13px] text-(--n-text-3)">Each call reserves its worst-case cost before it runs, so you can never overspend. Responses are cached to avoid paying twice for the same question.</p>
              <Link href="/activity?tab=usage" className="inline-block text-[13.5px] text-(--n-link) hover:underline">
                View usage details →
              </Link>
            </CardBody>
          </Card>
        </div>
      )}

      {tab === "appearance" && (
        <Card>
          <CardHeader title="Theme" description="Light or dark surfaces for the whole workspace." />
          <CardBody><ThemeSelector /></CardBody>
        </Card>
      )}

      {tab === "danger" && (
        <Card className="border-(--n-critical)/40">
          <CardHeader title="Delete account" description="Permanently remove your account and all of its data." />
          <CardBody className="space-y-4">
            <Callout tone="critical" title="This cannot be undone">
              Deleting your account removes {counts.projects} project{s(counts.projects)}, {counts.reports} report{s(counts.reports)}, and every audit, tracked keyword, alert, job and usage record that belongs to them.
            </Callout>
            <DeleteAccount email={me.email} />
          </CardBody>
        </Card>
      )}
    </Page>
  );
}

function Integrations() {
  return (
    <div className="space-y-3">
      {integrations().map((i) => {
        const good = i.status === "connected" || i.status === "enabled";
        return (
          <Card key={i.id}>
            <div className="flex flex-wrap items-start gap-3 px-4 py-3.5">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${good ? "bg-(--n-good-soft) text-(--n-good-ink)" : "bg-(--n-surface-3) text-(--n-text-3)"}`}>
                <Plug className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[15px] font-semibold text-(--n-text)">{i.name}</h2>
                  <Badge tone={good ? "good" : "warning"}>
                    {good ? <CircleCheck className="h-3 w-3" /> : <CircleDashed className="h-3 w-3" />}
                    {i.statusLabel}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[13.5px] text-(--n-text-2)">{i.description}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {i.powers.map((p) => (
                    <span key={p} className="rounded bg-(--n-surface-3) px-1.5 py-0.5 text-[12.5px] text-(--n-text-2)">{p}</span>
                  ))}
                </div>
                {i.note && <p className="mt-2 text-[13px] text-(--n-text-3)">{i.note}</p>}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
