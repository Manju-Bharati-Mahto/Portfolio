import { getProject } from "@/lib/demos/nerveseo-data";
import { AppError } from "@/lib/demos/nerveseo-format";
import { connectGoogle, disconnectGoogle } from "@/lib/demos/nerveseo-local-data";
import type { ProjectGoogleLink } from "@/lib/demos/nerveseo-google-data";
import { act, edit, now } from "../store";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const linkGoogleAction = (projectId: string, link: ProjectGoogleLink) =>
  act(() => {
    getProject(now(), projectId);
    if (!link.gscSite && !link.ga4Property) throw new AppError("Choose a Search Console property, a GA4 property, or both.");
    edit((d) => ({ ...d, google: { ...d.google, [projectId]: link } }));
  });

/** The real app reads Google again. Here only the time of the last read changes. */
export async function refreshGoogleDataAction() {
  await wait(800);
  return act(() => edit((d) => ({ ...d, local: { ...d.local, google: { ...d.local.google, refreshedAt: new Date().toISOString() } } })));
}
export const disconnectGoogleAction = () => act(() => edit(disconnectGoogle));
/** The real app sends you to Google for permission first. */
export async function connectGoogleAction() {
  await wait(700);
  return act(() => edit(connectGoogle));
}
