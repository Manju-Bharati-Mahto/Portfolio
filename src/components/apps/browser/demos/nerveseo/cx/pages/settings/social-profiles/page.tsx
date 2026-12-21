"use client";

import { useData } from "../../../data/common";
import { Page } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { PROFILE_KEYS, listSocialProfiles } from "../../../model/admin/social-profiles";
import { SettingsHeader, useSettingsPage } from "../admin-kit/page";
import { SocialClient } from "./social-client";

export default function SocialProfilesPage() {
  const d = useData(), ctx = useSettingsPage("More Social Profiles");
  const profiles = listSocialProfiles(d);
  return (
    <Page>
      <SettingsHeader ctx={ctx} description="Public profiles tracked without login, such as competitors and partner pages."
        meta={<><Badge tone="good">{profiles.filter((p) => p.fetchable && p.active).length} tracked</Badge>{profiles.some((p) => !p.fetchable) && <Badge tone="warning">{profiles.filter((p) => !p.fetchable).length} need an API</Badge>}</>} />
      <SocialClient brand={ctx.brand.id} profiles={profiles} canEdit keys={{ reddit: PROFILE_KEYS.reddit, youtube: PROFILE_KEYS.youtubeKey }} />
    </Page>
  );
}
