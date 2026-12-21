import { art } from "@/lib/demos/nerveseo-cx-publish-art";
import type { PubAsset, PubRole, PubSettings } from "@/lib/demos/nerveseo-cx-publish";
import { AppError, agentName, edit, get, logged, newId, nowIso, run, say } from "../../data/common";
import { listAssets, listMembers, shortUrl } from "../../data/publish";
import { labelOf, need, noted, postOf, put, savePost, transition, utmUrl, type Action, type PostInput } from "../../data/publish-rules";
import { channelProblems, parseBulkCsv, pubChannel, shortCode, type BulkRow, type ChannelResult, type PubChannel, type Utm } from "../../model/publishing/core";
import { cleanOptions, normTag, typeProblems } from "../../model/publishing/options";
import type { CxData } from "../../store";

/** What the publishing buttons do. The first argument of each is the brand, as in the real app. */
const setPublish = (patch: Partial<CxData["publish"]>) => edit((d) => ({ ...d, publish: { ...d.publish, ...patch } }));
const note = (action: string, detail: string, link: string | null = null) => edit((d) => logged(d, "Publishing", action, detail, link));
const REAL = "Nothing is really posted: the demo is not connected to any network.";

/* ── Posts ── */
export const savePostAction = (_brand: string, input: PostInput) =>
  run(() => {
    const r = savePost(get(), input, nowIso());
    edit(() => r.d);
    return r.id;
  });
const DONE: Record<Action, string> = { submit: "Submitted a post for approval", approve: "Approved a post", reject: "Requested changes to a post", schedule: "Scheduled a post", unschedule: "Unscheduled a post", publish_now: "Published a post", retry: "Retried a post" };
export const transitionAction = (_brand: string, id: string, action: Action, comment = "", at?: string) =>
  run(() => {
    edit(() => transition(get(), id, action, comment, at, nowIso()));
    const p = postOf(get(), id);
    note(DONE[action], labelOf(p), `/cx/publishing/${id}`);
    const others = p.approver_ids.filter((u) => u !== get().me);
    if (action === "publish_now" || action === "retry") say(p.status === "published" ? `Marked as published. ${REAL}` : "Some channels need you: see the status card.", p.status !== "published");
    else if (action === "schedule" || (action === "approve" && p.status === "scheduled")) say(`Scheduled. ${REAL}`);
    else if (action === "submit" && others.length) say(`${others.map((u) => agentName(get(), u)).join(" and ")} cannot answer in this demo. Leave yourself as the only approver to finish it.`);
  });
export const reschedulePostAction = (_brand: string, id: string, at: string) =>
  run(() => {
    need(get(), "author");
    const p = postOf(get(), id);
    if (p.status === "published") throw new AppError("Published posts cannot be moved.");
    if (p.status === "scheduled" && Date.parse(at) < Date.now() - 60_000) throw new AppError("Scheduled posts cannot move into the past.");
    edit((d) => put(d, { ...p, scheduled_at: at, updated_at: nowIso() }));
    note("Moved a post", labelOf(p), `/cx/publishing/${id}`);
  });
export const markManualAction = (_brand: string, id: string, kind: string, url: string) =>
  run(() => {
    const p = postOf(get(), id), now = nowIso(), link = url.trim();
    if (link && !/^https?:\/\//.test(link)) throw new AppError("Enter the post URL (https://…).");
    const results: Record<string, ChannelResult> = { ...p.results, [kind]: { status: "manual", url: link || undefined, at: now } };
    const done = p.channels.every((k) => ["published", "manual"].includes(results[k]?.status ?? ""));
    edit((d) => put(d, noted({ ...p, results, ...(done ? { status: "published" as const, published_at: p.published_at ?? now } : {}) }, agentName(d, d.me)!, "publish", `Marked ${pubChannel(kind)?.name ?? kind} as published manually${link ? `: ${link}` : ""}`, now)));
  });
export const deletePostAction = (_brand: string, id: string) =>
  run(() => {
    need(get(), "author");
    const p = postOf(get(), id);
    setPublish({ posts: get().publish.posts.filter((x) => x.id !== id), links: get().publish.links.filter((l) => l.post_id !== id) });
    note("Deleted a post", labelOf(p));
  });
export const duplicatePostAction = (_brand: string, id: string) =>
  run(() => {
    const p = postOf(get(), id);
    const r = savePost(get(), { title: p.title ? `${p.title} (copy)` : "", body: p.body, variants: p.variants, channels: p.channels, media: p.media, firstComment: p.first_comment, linkUrl: p.link_url ?? "", utm: p.utm, campaignId: p.campaign_id, scheduledAt: null, postType: p.post_type, options: p.options, approverIds: p.approver_ids, contentTags: p.content_tags }, nowIso());
    edit(() => r.d);
    return r.id;
  });
export const commentAction = (_brand: string, id: string, body: string) =>
  run(() => {
    if (!body.trim()) throw new AppError("Write a comment.");
    edit((d) => put(d, noted(postOf(d, id), agentName(d, d.me)!, "comment", body.trim(), nowIso())));
  });
export const deletePublishedAction = (_brand: string, id: string, kind: string) =>
  run(() => {
    need(get(), "author");
    const p = postOf(get(), id), now = nowIso();
    edit((d) => put(d, noted({ ...p, results: { ...p.results, [kind]: { status: "deleted", at: now } } }, agentName(d, d.me)!, "deleted", `Deleted from ${pubChannel(kind)?.name ?? kind}`, now)));
  });

/* ── Bulk upload ── */
export type BulkPreviewRow = { line: number; at: string; channels: string[]; text: string; postType: string; error: string | null };
const mediaKind = (mime: string) => (mime.startsWith("video/") ? "video" : mime.startsWith("image/") ? "image" : "document") as "image" | "video" | "document";
/** The checks of the composer for one row: an error, or the files and options it refers to. */
function checkRow(r: BulkRow) {
  const assets = listAssets(get()), find = (f: string) => assets.find((a) => a.filename.toLowerCase() === f.toLowerCase());
  const missing = r.media.filter((f) => !find(f));
  if (missing.length) return { error: `Media not in the asset library: ${missing.join(", ")}.` };
  const found = r.media.map((f) => find(f)!);
  const options = cleanOptions(r.pollOptions.length ? { common: { poll_options: r.pollOptions } } : {}, r.channels, r.postType);
  const text = r.text.replace(/\{link\}/g, r.link ? shortUrl("xxxxxxx") : "");
  for (const k of r.channels) {
    const p = [...channelProblems(text, k, found.length), ...typeProblems(r.postType, k, options, found.map((a) => ({ kind: mediaKind(a.mime) })))];
    if (p.length) return { error: `${pubChannel(k)?.name ?? k}: ${p[0]}` };
  }
  return { media: found.map((a) => a.id), options };
}
export const bulkUploadAction = (_brand: string, csv: string, tzOffset: number, dryRun = false) =>
  run(() => {
    need(get(), "author");
    if (csv.length > 1_000_000) throw new AppError("The CSV is larger than 1 MB.");
    const { rows, errors } = parseBulkCsv(csv, tzOffset);
    if (rows.length > 500) throw new AppError("Upload at most 500 posts at a time.");
    const bad = rows.flatMap((r) => { const c = checkRow(r); return "error" in c ? [{ line: r.line, error: c.error! }] : []; });
    const all = [...errors, ...bad].sort((a, b) => a.line - b.line), pendingApproval = get().publish.settings.requireApproval;
    const preview: BulkPreviewRow[] = [
      ...rows.map((r) => ({ line: r.line, at: r.at, channels: r.channels as string[], text: r.text.slice(0, 140), postType: r.postType, error: bad.find((e) => e.line === r.line)?.error ?? null })),
      ...errors.map((e) => ({ line: e.line, at: "", channels: [], text: "", postType: "", error: e.error })),
    ].sort((a, b) => a.line - b.line);
    const valid = rows.length - bad.length;
    if (dryRun) return { created: 0, pendingApproval: false, errors: all, preview, valid };
    let d = get();
    for (const r of rows) {
      const c = checkRow(r);
      if ("error" in c) continue;
      let campaignId = r.campaign ? d.publish.campaigns.find((x) => x.name.toLowerCase() === r.campaign!.toLowerCase())?.id ?? null : null;
      if (r.campaign && !campaignId) {
        campaignId = newId();
        d = { ...d, publish: { ...d.publish, campaigns: [...d.publish.campaigns, { id: campaignId, name: r.campaign, color: (d.publish.campaigns.length % 8) + 1, starts_on: null, ends_on: null, notes: "" }] } };
      }
      const saved = savePost(d, { title: "", body: r.link && !r.text.includes("{link}") ? `${r.text} {link}` : r.text, variants: {}, channels: r.channels, media: c.media, options: c.options, firstComment: r.firstComment, linkUrl: r.link ?? "", utm: {}, campaignId, scheduledAt: r.at, postType: r.postType, contentTags: r.tags }, nowIso());
      d = put(saved.d, { ...postOf(saved.d, saved.id), status: pendingApproval ? "pending" : "scheduled" });
    }
    edit(() => d);
    note("Bulk scheduled posts", `${valid} posts`);
    return { created: valid, pendingApproval, errors: all, preview, valid };
  });

/* ── Writing help: sentences put together here, not by a model ── */
const sentence = (s: string) => { const t = s.trim().replace(/\s+/g, " "); return t ? t[0].toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? "" : ".") : ""; };
const fit = (text: string, channel: string) => { const max = (pubChannel(channel)?.limit ?? 2200) - 30; return [...text].length > max ? `${[...text].slice(0, max - 1).join("").trimEnd()}…` : text; };
const wait = () => new Promise((r) => setTimeout(r, 500));
export const composeFromPromptAction = (_brand: string, input: { prompt: string; channel: string; postType: string }) =>
  run(async () => {
    if (!input.prompt.trim()) throw new AppError("Describe the post you want.");
    await wait();
    const [about, ...extra] = input.prompt.split(/[;\n]/).map((s) => s.trim()).filter(Boolean);
    const topic = about.replace(/^(please\s+)?(write|announce|create|make|share|tell)\s+(a\s+|an\s+)?(post\s+)?(about\s+)?/i, "");
    say("Written on your device from your own words. The demo has no AI model, so read it before you use it.");
    if (input.postType === "poll") return { text: fit(`${sentence(topic).replace(/\.$/, "")}: what do you think?`, input.channel), pollOptions: ["Yes", "No", "Tell me more"] };
    const tone = extra.some((x) => /friendly|warm|fun/i.test(x)) ? "We would love to see you there." : "Here is what you need to know.";
    const link = /link|guide|register|book|apply/i.test(input.prompt) ? "\n\nMore here: {link}" : "";
    return { text: fit(`${sentence(topic)} ${tone}${link}\n\n#${topic.split(/\s+/).filter((w) => /^[a-z]{5,}$/i.test(w))[0] ?? "Riverside"}`, input.channel), pollOptions: [] };
  });
export const suggestCaptionsAction = (_brand: string, input: { text: string; channel: string; brief: string }) =>
  run(async () => {
    await wait();
    const draft = input.text.replaceAll("{link}", "").replace(/#\S+/g, "").trim(), tags = (input.text.match(/#\S+/g) ?? []).join(" "), link = input.text.includes("{link}") ? " {link}" : "";
    if (!draft && !input.brief.trim()) throw new AppError("Write a draft or a brief first.");
    const lines = (draft || input.brief).split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean), first = sentence(lines[0]), rest = lines.slice(1).join(" ");
    return [`${first}${link}${tags ? `\n\n${tags}` : ""}`, `Have you heard? ${first}${rest ? ` ${rest}` : ""}${link}`, `${rest || first}\n\n${input.brief.trim() ? sentence(input.brief) : "Save this post for later."}${link}${tags ? `\n${tags}` : ""}`].map((t) => fit(t, input.channel));
  });

/* ── Assets: files stay in this tab ── */
export function addAssets(files: { filename: string; mime: string; size: number; url: string }[], tags: string[], origin: PubAsset["origin"] = null) {
  const now = nowIso(), ids = files.map(() => newId());
  const clean = [...new Set(tags.map(normTag).filter(Boolean))];
  edit((d) => ({ ...d, publish: { ...d.publish, assets: [...files.map((f, i): PubAsset => ({ id: ids[i], ...f, tags: clean, created_at: now, approval: "none", approval_note: "", approval_by: null, approval_at: null, uploaded_by: d.me, origin })), ...d.publish.assets] } }));
  return ids;
}
const KINDS = /^(image\/(jpeg|png|gif|webp)|video\/(mp4|quicktime|webm)|application\/pdf)$/;
export const addFilesAction = (_brand: string, files: File[], tags: string[]) =>
  run(() => {
    need(get(), "author");
    const { assets, settings } = get().publish, errors: string[] = [], good: File[] = [];
    let used = assets.reduce((s, a) => s + a.size, 0);
    for (const f of files) {
      if (!KINDS.test(f.type)) errors.push(`${f.name}: this file type is not supported.`);
      else if (f.size > 100 * 1_048_576) errors.push(`${f.name}: larger than 100 MB.`);
      else if (used + f.size > settings.quotaMb * 1_048_576) errors.push(`${f.name}: the storage quota is full.`);
      else { used += f.size; good.push(f); }
    }
    const ids = addAssets(good.map((f) => ({ filename: f.name, mime: f.type, size: f.size, url: URL.createObjectURL(f) })), tags);
    if (good.length) say(`${good.length === 1 ? "The file stays" : "The files stay"} in this browser tab. Nothing is uploaded.`);
    return { ids, errors };
  });
export const generateImageAction = (_brand: string, input: { prompt: string; size: string }) =>
  run(async () => {
    if (!input.prompt.trim()) throw new AppError("Describe the image.");
    await wait();
    const [w, h] = input.size.split("x").map(Number), name = normTag(input.prompt).replace(/[^a-z0-9-]/g, "");
    const url = art(`${input.prompt}${newId()}`, "", w, h);
    say("A simple drawing made on your device. The demo has no image model.");
    return addAssets([{ filename: `ai-${name || "image"}.png`, mime: "image/png", size: url.length * 40, url }], ["ai-generated"], "ai")[0];
  });
const patchAsset = (id: string, patch: Partial<PubAsset>) => {
  if (!get().publish.assets.some((a) => a.id === id)) throw new AppError("Asset not found.");
  setPublish({ assets: get().publish.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
};
export const setAssetTagsAction = (_brand: string, id: string, tags: string[]) => run(() => patchAsset(id, { tags: [...new Set(tags.map(normTag).filter(Boolean))] }));
export const requestAssetApprovalAction = (_brand: string, id: string, approverId: string | null, text: string) =>
  run(() => {
    if (approverId && !listMembers(get()).some((m) => m.user_id === approverId && m.roles.includes("approver"))) throw new AppError("That person is not an approver on this brand.");
    patchAsset(id, { approval: "pending", approval_note: text.slice(0, 1000), approval_by: null, approval_at: nowIso() });
  });
export const decideAssetAction = (_brand: string, id: string, decision: "approved" | "rejected", text: string) =>
  run(() => {
    need(get(), "approve");
    if (decision === "rejected" && !text.trim()) throw new AppError("Tell the uploader what to change.");
    patchAsset(id, { approval: decision, approval_note: text.slice(0, 1000), approval_by: agentName(get(), get().me), approval_at: nowIso() });
  });
export const deleteAssetAction = (_brand: string, id: string) =>
  run(() => {
    need(get(), "author");
    const { assets, posts } = get().publish, gone = assets.find((a) => a.id === id);
    if (gone?.url.startsWith("blob:")) URL.revokeObjectURL(gone.url);
    setPublish({ assets: assets.filter((a) => a.id !== id), posts: posts.map((p) => (p.media.includes(id) ? { ...p, media: p.media.filter((m) => m !== id) } : p)) });
  });

/* ── Links and campaigns ── */
export const createLinkAction = (_brand: string, input: { url: string; utm: Utm; label: string; campaignId: string | null }) =>
  run(() => {
    need(get(), "author");
    const link = { id: newId(), code: shortCode(), target_url: utmUrl(input.url, input.utm), label: input.label.trim(), channel: input.utm.source?.trim() || null, post_id: null, campaign_id: input.campaignId, created_at: nowIso() };
    setPublish({ links: [link, ...get().publish.links] });
    note("Created a short link", link.label || link.target_url, "/cx/publishing?tab=links");
    return { ...link, short: shortUrl(link.code) };
  });
export const deleteLinkAction = (_brand: string, id: string) => run(() => setPublish({ links: get().publish.links.filter((l) => l.id !== id) }));
export const saveCampaignAction = (_brand: string, input: { id?: string; name: string; color: number; starts_on: string | null; ends_on: string | null; notes: string }) =>
  run(() => {
    need(get(), "author");
    const name = input.name.trim().slice(0, 120);
    if (!name) throw new AppError("Name the campaign.");
    if (input.starts_on && input.ends_on && input.ends_on < input.starts_on) throw new AppError("The end date is before the start date.");
    const list = get().publish.campaigns, id = input.id ?? newId(), row = { ...input, id, name };
    setPublish({ campaigns: input.id ? list.map((c) => (c.id === id ? row : c)) : [...list, row] });
    return id;
  });
export const deleteCampaignAction = (_brand: string, id: string) =>
  run(() => {
    const { campaigns, posts, links } = get().publish;
    setPublish({ campaigns: campaigns.filter((c) => c.id !== id), posts: posts.map((p) => (p.campaign_id === id ? { ...p, campaign_id: null } : p)), links: links.map((l) => (l.campaign_id === id ? { ...l, campaign_id: null } : l)) });
  });

/* ── Channels and roles ── */
const setAccount = (kind: string, account: string | null) => setPublish({ accounts: { ...get().publish.accounts, [kind as PubChannel]: account } });
export const saveAccountAction = (_brand: string, kind: string, externalId: string) =>
  run(() => {
    need(get(), "owner");
    setAccount(kind, externalId.trim());
    say("Saved in the demo. No account was contacted.");
  });
export const removeAccountAction = (_brand: string, kind: string) => run(() => { need(get(), "owner"); setAccount(kind, null); });
export const savePubSettingsAction = (_brand: string, patch: Partial<PubSettings>) =>
  run(() => {
    need(get(), "owner");
    if (patch.quotaMb !== undefined && !(patch.quotaMb >= 10 && patch.quotaMb <= 1_000_000)) throw new AppError("The quota must be at least 10 MB.");
    setPublish({ settings: { ...get().publish.settings, ...patch } });
  });
export const saveContentTagsAction = (_brand: string, tags: string[]) => savePubSettingsAction(_brand, { contentTags: [...new Set(tags.map(normTag).filter(Boolean))].sort() });
export const addMemberAction = (_brand: string, email: string, role: PubRole) =>
  run(() => {
    need(get(), "owner");
    const a = get().agents.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!a) throw new AppError("No account with that email. Add the person in Settings, Team first.");
    if (!get().publish.roles.some((r) => r.user_id === a.id && r.role === role)) setPublish({ roles: [...get().publish.roles, { user_id: a.id, role }] });
  });
export const removeMemberAction = (_brand: string, userId: string, role: string) => run(() => setPublish({ roles: get().publish.roles.filter((r) => !(r.user_id === userId && r.role === role)) }));
export const setRequireApprovalAction = (brand: string, on: boolean) => savePubSettingsAction(brand, { requireApproval: on });
