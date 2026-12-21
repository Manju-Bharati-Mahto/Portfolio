"use client";

import { useData } from "../../../data/common";
import { Page } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { SettingsHeader, useSettingsPage } from "../admin-kit/page";
import { PeopleClient } from "./people-client";

/** A line from a post that names the person, shown under their notes. */
const CONTEXT: Record<string, string[]> = {
  "urn:li:person:demo-1": ["Proud to see our alumni back on campus for the founders day panel."],
  "urn:li:person:demo-4": ["The placement cell opened its winter drive with forty recruiters."],
};

export default function LinkedInPeoplePage() {
  const d = useData(), ctx = useSettingsPage("LinkedIn People");
  const q = ctx.sp.q ?? "", all = d.settings.linkedin;
  const people = all.filter((p) => !q || [p.name, p.department, p.notes, ...p.tags].some((x) => x.toLowerCase().includes(q.toLowerCase())));
  const departments = [...new Set(all.map((p) => p.department).filter(Boolean))].sort();
  const withNotes = people.filter((p) => p.notes || p.tags.length || p.department).length;
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="People and pages tagged in LinkedIn posts about the university, and authors of posts and comments. Add what someone is known for (for example “Won a national hackathon” or “LeetCode 2400”): “Suggest people to tag” in a LinkedIn reply picks from these notes, and typing @ in a reply searches them."
        meta={<><Badge tone="info">{people.length} people</Badge>{withNotes > 0 && <Badge tone="good">{withNotes} with notes</Badge>}</>}
      />
      <PeopleClient brand={ctx.brand.id} canEdit q={q} people={people} context={CONTEXT} departments={departments} />
    </Page>
  );
}
