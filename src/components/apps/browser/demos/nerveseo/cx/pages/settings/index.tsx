"use client";

import type { ComponentType } from "react";
import { CX_SETTINGS_PANEL } from "../../shell/cx-nav";
import { SectionLayout, SectionPanel } from "../../shell/section-panel";
import { Redirect, usePathname } from "../../shim/nav";
import ActivityPage from "../activity/page";
import TopicsPage from "../listening/topics/page";
import NotificationsPage from "../notifications/page";
import PlanPage from "../plan/page";
import ProfilePage from "../profile/page";
import AdminPage from "./admin/page";
import AlertsPage from "./alerts/page";
import ApiPage from "./api/page";
import AppsPage from "./apps/page";
import AutomationPage from "./automation/page";
import ChannelsPage from "./channels/page";
import ClustersPage from "./clusters/page";
import FieldsPage from "./fields/page";
import GroupPage from "./group/page";
import IntegrationsPage from "./integrations/page";
import LinkedInPeoplePage from "./linkedin-people/page";
import QualityPage from "./quality/page";
import ReviewPage from "./quality/review/id-id/page";
import QueuePage from "./queue/page";
import RolesPage from "./roles/page";
import SocialProfilesPage from "./social-profiles/page";
import SurveysPage from "./surveys/page";
import SurveyPage from "./surveys/id-id/page";
import TeamPage from "./team/page";
import SettingsTopicsPage from "./topics/page";
import UsersPage from "./users/page";
import IpPage from "./users/ip/page";

const ALONE: Record<string, ComponentType> = { "/cx/activity": ActivityPage, "/cx/plan": PlanPage, "/cx/profile": ProfilePage, "/cx/notifications": NotificationsPage, "/cx/listening/topics": TopicsPage };
const PAGES: Record<string, ComponentType> = {
  group: GroupPage, channels: ChannelsPage, topics: SettingsTopicsPage, users: UsersPage, "users/ip": IpPage, quality: QualityPage, surveys: SurveysPage, clusters: ClustersPage, "social-profiles": SocialProfilesPage,
  "linkedin-people": LinkedInPeoplePage, integrations: IntegrationsPage, apps: AppsPage, admin: AdminPage, team: TeamPage, automation: AutomationPage, fields: FieldsPage, queue: QueuePage, roles: RolesPage, alerts: AlertsPage, api: ApiPage,
};

/** Every settings page beside the settings menu, plus the account pages that stand alone. */
export default function Settings() {
  const path = usePathname().replace(/\/+$/, ""), Alone = ALONE[path];
  if (Alone) return <Alone />;
  const rest = path.replace(/^\/cx\/settings\/?/, ""), [area, kind, id] = rest.split("/"), Page = PAGES[rest];
  if (rest === "profile-groups") return <Redirect to="/cx/settings/clusters" />;
  const page = Page ? <Page /> : area === "surveys" && kind ? <SurveyPage key={kind} id={kind} /> : area === "quality" && kind === "review" && id ? <ReviewPage key={id} id={id} /> : null;
  if (!page) return <Redirect to="/cx/settings/channels" />;
  return <SectionLayout panel={<SectionPanel {...CX_SETTINGS_PANEL} />}>{page}</SectionLayout>;
}
