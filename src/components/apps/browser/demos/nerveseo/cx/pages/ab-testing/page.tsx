"use client";

import { useBrand, useData } from "../../data/common";
import { FlaskConical } from "lucide-react";
import Link from "../../shim/link";
import { BrandSwitcher } from "../../parts/brand-switcher";
import { NewAbTestButton } from "../../parts/ops/ab-new";
import { AbTestsTable } from "../../parts/ops/ab-table";
import { NoConnectionCallout } from "../../parts/ops/ab-ui";
import { Page, PageHeader } from "../../shell/page";
import { Badge } from "../../ui/badge";
import { Card } from "../../ui/card";
import { EmptyState } from "../../ui/feedback";
import { Metric, MetricStrip } from "../../ui/metric";
import { listTests } from "../../model/ops/ab";
import { connections, ORIGIN } from "../../data/publish";


export default function AbTestingPage() {
  const d = useData(), brand = useBrand();
  const crumbs = [{ label: "CX" }, { label: "A/B testing" }];

  const tests = listTests(d), conns = connections(d), settings = d.publish.settings;
  const q = `brand=${brand.id}`;
  const connected = conns.filter((c) => c.connected && c.publishApi);
  const channelOpts = conns.map((c) => ({ kind: c.kind, name: c.name, connected: c.connected, publishApi: c.publishApi }));
  const running = tests.filter((t) => t.status === "running");
  const decided = tests.filter((t) => t.winner === "a" || t.winner === "b");
  const clicks = tests.reduce((s, t) => s + (t.clicksA ?? 0) + (t.clicksB ?? 0), 0);
  const ready = running.filter((t) => t.significant).length;
  const newButton = <NewAbTestButton brandId={brand.id} channels={channelOpts} requireApproval={settings.requireApproval} origin={ORIGIN} />;

  return (
    <Page>
      <PageHeader
        breadcrumbs={crumbs}
        title="A/B testing"
        subject={brand.name}
        description="Publish two variants of a post at the same time through Publishing and compare real clicks on their tracked links. A winner is called only when both variants have enough clicks and the split is statistically significant."
        meta={
          <>
            <Badge tone="neutral">Real data · tracked-link clicks</Badge>
            <Badge tone={connected.length ? "good" : "neutral"}>{connected.length ? `${connected.length} publishing channel${connected.length > 1 ? "s" : ""} connected` : "No publishing API connected"}</Badge>
            {settings.requireApproval && <Badge tone="info">Approval required</Badge>}
          </>
        }
        actions={
          <>
            <BrandSwitcher brands={[brand]} current={brand.id} />
            {newButton}
          </>
        }
      />

      {!connected.length && <NoConnectionCallout conns={conns} brandId={brand.id} className="mb-4" />}

      {tests.length > 0 && (
        <Card className="mb-4">
          <MetricStrip>
            <Metric label="Tests" value={tests.length.toLocaleString("en-US")} />
            <Metric label="Running" value={running.length.toLocaleString("en-US")} sub={ready ? `${ready} with a significant leader` : undefined} />
            <Metric label="Winners declared" value={decided.length.toLocaleString("en-US")} sub={`${tests.filter((t) => t.status === "completed").length} completed`} />
            <Metric label="Tracked clicks" value={clicks.toLocaleString("en-US")} info="Human clicks on the variants' short links (bots excluded), counted until each test's end." />
          </MetricStrip>
        </Card>
      )}

      {tests.length ? (
        <Card className="p-3">
          <AbTestsTable brandId={brand.id} rows={tests} />
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon={<FlaskConical className="h-5 w-5" />}
            title="No A/B tests yet"
            description="Write two versions of a post (different hook, wording or call to action), pick the channels and the destination link. Both go out together, each with its own tracked short link, and the clicks show which one works better."
            action={newButton}
          />
        </Card>
      )}

      <p className="mt-4 text-[13px] text-text-3">
        Variants are regular posts in <Link href={`/cx/publishing?${q}`} className="text-link hover:underline">Publishing</Link> (titled “test name · A / B”), so approval, scheduling and the activity log work as usual. Clicks come from the publishing module&apos;s short links; engagement (likes, comments, shares) is shown only for networks whose insights API is connected.
      </p>
    </Page>
  );
}
