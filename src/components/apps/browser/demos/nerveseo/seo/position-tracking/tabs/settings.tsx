import { listRules, ruleProjects } from "@/lib/demos/nerveseo-position-tracking-alerts";
import type { Ctx } from "@/lib/demos/nerveseo-position-tracking-reports";
import { useData } from "../../store";
import { NewRuleButton } from "../../alerts/rule-dialog";
import { RulesTable } from "../../alerts/rules-table";
import { Grid } from "../../shell/page";
import { Card, CardHeader } from "../../ui/card";
import { CampaignSettings, DangerZone, DataSourceSettings, ScheduleSettings } from "../settings-panel";

export function SettingsTab({ ctx, schedule }: { ctx: Ctx; schedule: { cadence: string; enabled: boolean; nextRunAt: string } | null }) {
  const data = useData();
  const rules = listRules(data, ctx.project.id);
  const projects = ruleProjects(data, ctx.project.id);
  return (
    <>
      <Grid cols={2} className="mb-4 @4xl:grid-cols-[1.5fr_1fr]">
        <CampaignSettings projectId={ctx.project.id} domain={ctx.project.domain} campaign={{ db: ctx.campaign.db, location: ctx.campaign.location, device: ctx.campaign.device, competitors: ctx.campaign.competitors }} />
        <div className="space-y-4">
          <ScheduleSettings projectId={ctx.project.id} schedule={schedule} />
          <DataSourceSettings />
          <DangerZone projectId={ctx.project.id} domain={ctx.project.domain} />
        </div>
      </Grid>
      <Card id="alerts">
        <CardHeader
          title="Alert rules"
          description="Evaluated after every check against the previous day. Matches go to Alerts and the notification bell."
          actions={rules.length > 0 ? <NewRuleButton projects={projects} defaultProject={ctx.project.id} variant="secondary" /> : undefined}
        />
        <RulesTable rules={rules} projects={projects} showProject={false} emptyAction={<NewRuleButton projects={projects} defaultProject={ctx.project.id} label="Create your first rule" />} />
      </Card>
    </>
  );
}
