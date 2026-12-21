"use client";
/** The video workflow's records. Every step goes through the rules in nerve-main-video. */
import {
  activityFeed, assignTo, editedEvent, editorLog, finishEvent, newEvent, stepVideo, workflowKpis, localDay, searchWorkflow as search,
  type Campaign, type DriveErrorCode, type DriveStatus, type EditorVisiblePage, type EventDetailsInput, type EventRecord, type FilterOptions, type LiveUrlPlatform,
  type Person, type SearchParams, type VideoAction, type VideoRecord, type VideoRole, type VideoStatus, type WorkflowUser,
} from "@/lib/demos/nerve-main-video";
import { campaignProgressForScope, portalView } from "@/lib/demos/nerve-main-outreach";
import { uid } from "../../../session";
import { saveFile } from "../host";
import { activeProfile, edit, main, say, useMain } from "../store";
import { videoRoleOf } from "../video/roles";

export * from "@/lib/demos/nerve-main-video";

export class VideoApiError extends Error {
  readonly code: DriveErrorCode | null;
  constructor(message: string, code: DriveErrorCode | null = null) { super(message); this.code = code; }
}
export const driveProblemOf = (err: unknown) => (err instanceof VideoApiError ? err.code : null);
export const loadFailureOf = (err: unknown, fallback: string) => ({ message: err instanceof Error ? err.message : fallback, code: driveProblemOf(err) });

const now = () => new Date().toISOString();
const me = (): Person => {
  const profile = activeProfile(useMain.getState())!;
  return { id: profile.id, name: profile.full_name, role: profile.role === "outreach_manager" ? "manager" : "admin" };
};
const people = () => main().users.map((u) => ({ id: u.id, name: u.full_name }));
/** The real workflow keeps its files in Drive, so nothing can be stored while it is disconnected. */
function needDrive() {
  if (!main().drive.connected) throw new VideoApiError("Google Drive is not connected, so the video workflow cannot store anything.", "drive_not_connected");
}

function findVideo(id: string) {
  const video = main().videos.find((v) => v.id === id);
  if (!video) throw new VideoApiError("That video was not found.");
  return video;
}
const putVideo = (video: VideoRecord) => { edit((d) => ({ ...d, videos: d.videos.map((v) => (v.id === video.id ? video : v)) })); return video; };
const step = async (id: string, action: VideoAction, note = "") => { needDrive(); return putVideo(stepVideo(findVideo(id), action, me(), now(), note)); };
export const listVideos = async (f: { status?: VideoStatus; client?: string } = {}) =>
  ({ videos: main().videos.filter((v) => (!f.status || v.status === f.status) && (!f.client || v.client === f.client)) });
export const getVideo = async (id: string) => ({ video: findVideo(id) });
export const reviewQueue = async () => ({ videos: main().videos.filter((v) => v.status === "under_review") });
export const publishingQueue = async () => ({ videos: main().videos.filter((v) => v.status === "approved" || v.status === "scheduled") });

export async function updateCaption(id: string, caption: string) {
  const v = findVideo(id);
  if (v.status !== "uploaded" && v.status !== "revision") throw new Error("The caption can only be changed before the video is submitted, or while it is being revised.");
  return putVideo({ ...v, caption, updatedAt: now(), activity: [{ id: uid(), userName: me().name, userRole: me().role, action: "video.caption_updated", timestamp: now(), notes: null }, ...v.activity] });
}
export const submitVideo = (id: string) => step(id, "submit");
export const approveVideo = (id: string, note = "") => step(id, "approve", note);
export const rejectVideo = (id: string, reason: string) => step(id, "reject", reason);
export const scheduleVideo = (id: string, when: string) => step(id, "schedule", when);
export async function publishVideo(id: string, liveUrls: Partial<Record<LiveUrlPlatform, string>> = {}, remark = "") {
  const video = await step(id, "publish", remark);
  return putVideo({ ...video, liveUrls: { ...video.liveUrls, ...liveUrls } });
}
export const setLiveUrls = async (id: string, liveUrls: Partial<Record<LiveUrlPlatform, string>>) => putVideo({ ...findVideo(id), liveUrls, updatedAt: now() });

/** There is no video file in the demo, so the download is the caption file Nerve keeps beside each one. */
export function downloadCaption(v: VideoRecord) {
  saveFile(v.driveFileName.replace(/\.\w+$/, ".txt"), [v.title, v.editorTitle, "", v.caption, "", v.notes ?? "", `Pages: ${v.socialPageNames?.join(", ") || "none"}`].join("\n"));
  say("The demo has no video files, so this is the caption file that goes with it.");
}

/** Outreach campaigns, in the shape the event form offers them. */
export async function listCampaigns(): Promise<{ campaigns: Campaign[] }> {
  const { campaigns, posts, pages } = portalView(main(), "outreach");
  const today = localDay();
  return { campaigns: campaigns.map((c) => {
    const p = campaignProgressForScope(c, pages, posts, null);
    return {
      id: c.id, name: c.name, description: c.goal, startDate: c.startDate, endDate: c.endDate, socialPageIds: c.assignedPageIds, status: today < c.startDate ? "upcoming" : today > c.endDate ? "completed" : "running",
      requiredPosts: p.target, notes: "", createdAt: c.startDate, updatedAt: c.startDate, progress: { required: p.target, published: p.delivered, remaining: p.remaining },
    };
  }) };
}
export async function listSocialPages(): Promise<{ pages: EditorVisiblePage[] }> {
  const { pages, campaigns } = main();
  return { pages: pages.map((p) => ({
    id: p.id, handle: p.handle, platform: p.platform, connected: true, contact_person: p.contactPerson, page_link: p.pageLink, status: p.status,
    assigned_campaigns: campaigns.filter((c) => c.assignedPageIds.includes(p.id)).map((c) => c.name),
  })) };
}
export const updateSocialPage = async (id: string, patch: { page_link: string; contact_person: string; status: "active" | "inactive" }) =>
  edit((d) => ({ ...d, pages: d.pages.map((p) => (p.id === id ? { ...p, pageLink: patch.page_link, contactPerson: patch.contact_person, status: patch.status } : p)) }));

const putEvent = (event: EventRecord) => { edit((d) => ({ ...d, events: d.events.map((e) => (e.id === event.id ? event : e)) })); return event; };
function findEvent(id: string) {
  const event = main().events.find((e) => e.id === id);
  if (!event) throw new VideoApiError("That event was not found.");
  return event;
}
export const listEvents = async (f: { from?: string; to?: string } = {}) =>
  ({ events: main().events.filter((e) => (!f.from || e.date >= f.from) && (!f.to || e.date <= f.to)).sort((a, b) => a.date.localeCompare(b.date)) });
export const getEvent = async (id: string) => ({ event: findEvent(id) });
export async function eventCounts() {
  const k = workflowKpis([], main().events, []);
  return { counts: { total: k.totalEvents, upcoming: k.upcomingEvents, past: k.pastEvents, unassigned: k.unassignedEvents, completed: k.completedEvents } };
}
export async function createEvent(input: EventDetailsInput) {
  const event = newEvent(uid(), input, me(), now());
  edit((d) => ({ ...d, events: [...d.events, event] }));
  return event;
}
export const updateEvent = async (id: string, patch: Partial<EventDetailsInput>) => putEvent(editedEvent(findEvent(id), patch, me(), now()));
export async function assignEvent(id: string, editorId: string) {
  const editor = people().find((p) => p.id === editorId);
  if (!editor) throw new Error("That editor is not available for assignment.");
  return putEvent(assignTo(findEvent(id), editor, me(), now()));
}
export const completeEvent = async (id: string) => putEvent(finishEvent(findEvent(id), me(), now()));

/** Workflow people are the outreach team itself, so a new user shows up here at once. */
export async function listWorkflowUsers(): Promise<{ users: WorkflowUser[] }> {
  const { users, disabled, videos, events } = main();
  const feed = activityFeed(videos, events);
  return { users: users.filter((u) => u.team === "outreach" && videoRoleOf(u.role)).map((u) => ({
    id: u.id, name: u.full_name, email: u.email, role: videoRoleOf(u.role) ?? "editor", active: !disabled.includes(u.id), createdAt: u.created_at, lastActivityAt: feed.find((a) => a.userName === u.full_name)?.timestamp ?? null,
  })) };
}
const byRole = async (role: VideoRole) => (await listWorkflowUsers()).users.filter((u) => u.role === role && u.active);
export const listEditors = async () => ({ editors: await byRole("editor") });
export const listPublishers = async () => ({ publishers: await byRole("publisher") });

export async function getKpis() {
  const { campaigns } = await listCampaigns();
  const n = (status: Campaign["status"]) => campaigns.filter((c) => c.status === status).length;
  return {
    ...workflowKpis(main().videos, main().events, people()), campaignsTotal: campaigns.length, campaignsRunning: n("running"), campaignsUpcoming: n("upcoming"), campaignsCompleted: n("completed"),
    totalSocialPages: main().pages.length, totalUsers: (await listWorkflowUsers()).users.length,
  };
}
export const getEditorLog = async (f: { month?: string; client?: string } = {}) => editorLog(main().videos, people(), f.month, f.client);
export async function getFilterOptions(): Promise<FilterOptions> {
  const { videos, events, pages } = main();
  return {
    clients: [...new Set([...videos.map((v) => v.client), ...events.map((e) => e.client ?? "")])].filter(Boolean).sort(), platforms: ["instagram", "facebook", "both"], editors: await byRole("editor"), publishers: await byRole("publisher"),
    pages: pages.filter((p) => videos.some((v) => v.socialPageIds?.includes(p.id))).map((p) => ({ id: p.id, name: p.handle })), contentTypes: ["Video", ...new Set(events.map((e) => e.contentType ?? "").filter(Boolean))],
  };
}
export const searchWorkflow = async (f: SearchParams = {}) => search(main().videos, main().events, people(), f);
export const listActivity = async (f: Parameters<typeof activityFeed>[2]) => ({ entries: activityFeed(main().videos, main().events, f) });
export async function listActivityActors() {
  const seen = new Map(activityFeed(main().videos, main().events).map((a) => [a.userName, { id: a.userName, name: a.userName, role: a.userRole }]));
  return { actors: [...seen.values()].sort((a, b) => a.name.localeCompare(b.name)) };
}

const putDrive = async (patch: Partial<DriveStatus>) => { edit((d) => ({ ...d, drive: { ...d.drive, ...patch } })); return main().drive; };
export const getDriveStatus = async () => main().drive;
export const setDriveAccount = (email: string) => putDrive({ expected_email: email.trim().toLowerCase() });
export async function connectDrive() {
  const d = main().drive;
  return putDrive({ connected: true, source: "app", healthy: true, account_email: d.expected_email, connected_at: now(), connected_by_name: me().name, folder: d.folder ?? { id: "demo-folder", name: d.default_folder_name, url: "https://drive.demo/folder" } });
}
export async function chooseDriveFolder(folder: string) {
  if (!/^https?:\/\/\S+|^[\w-]{6,}$/.test(folder.trim())) throw new Error("Paste the link of a Drive folder.");
  return putDrive({ folder: { id: uid(), name: `Folder ${folder.trim().split("/").filter(Boolean).pop()?.slice(0, 18)}`, url: folder.trim() } });
}
export const disconnectDrive = () => putDrive({ connected: false, source: "none", account_email: null, connected_at: null, connected_by_name: null, folder: null });
export const syncAllToDrive = async () => ({ synced: main().videos.length, failed: [] as { title: string; error: string }[] });
