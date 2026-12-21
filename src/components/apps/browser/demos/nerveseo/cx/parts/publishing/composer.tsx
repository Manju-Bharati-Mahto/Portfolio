"use client";

import { useSynced } from "../../shim/synced";
import { Crop, ImagePlus, Send, X as XIcon } from "lucide-react";
import { useRouter } from "../../shim/nav";
import { useMemo, useState, useTransition } from "react";
import { say } from "../../data/common";
import type { PostInput } from "../../data/publish-rules";
import { savePostAction, transitionAction } from "../../pages/publishing/actions";
import { Button } from "../../ui/button";
import { useConfirm } from "../../ui/confirm";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Callout } from "../../ui/feedback";
import { Field, Input, Select, Textarea } from "../../ui/input";
import { Segmented } from "../../ui/tabs";
import { channelProblems, countChars, pubChannel, renderText, type ChannelResult, type PostStatus, type Utm } from "../../model/publishing/core";
import { canDecide, manualSteps, typeProblems, type PostOptions } from "../../model/publishing/options";
import type { HashtagSuggestion } from "../../model/publishing/suggest";
import { cn } from "@/lib/cn";
import { AiCompose } from "./ai-compose";
import { AiSuggest } from "./ai-suggest";
import { AssetThumb, kindOf } from "./asset-thumb";
import { Activity } from "./composer-activity";
import { ApprovalCard } from "./composer-approval";
import { TypeChannels } from "./composer-channels";
import { LinkCard } from "./composer-link";
import { ResultRow } from "./composer-result";
import { ImageEditor } from "./image-editor";
import { MediaPicker, type PickAsset } from "./media-picker";
import { PhonePreview } from "./phone-preview";
import { LocalTime } from "./posts-table";
import { StatusBadge } from "./shared";
import { ApproverPicker, BestTimes, HashtagChips, NetworkOptions, TagPicker, type DecisionItem } from "./wp4-fields";

export type ComposerPost = {
  id: string;
  status: PostStatus;
  title: string;
  body: string;
  variants: Record<string, string>;
  channels: string[];
  media: string[];
  first_comment: string;
  link_url: string | null;
  utm: Utm;
  links: Record<string, string>;
  campaign_id: string | null;
  scheduled_at: string | null;
  published_at: string | null;
  results: Record<string, ChannelResult>;
  author: string | null;
  post_type: string;
  options: PostOptions;
  approver_ids: string[];
  content_tags: string[];
};
export type ComposerProps = {
  brandId: string;
  brandName: string;
  domain: string;
  origin: string;
  post: ComposerPost | null;
  channels: { kind: string; connected: boolean; reason: string | null; publishApi: boolean }[];
  assets: PickAsset[];
  campaigns: { id: string; name: string }[];
  approvers: { user_id: string; name: string }[];
  canAuthor: boolean;
  canApprove: boolean;
  requireApproval: boolean;
  comments: { id: string; author_name: string; kind: string; body: string; created_at: string }[];
  initialDate: string | null;
  userId: string;
  decisions: DecisionItem[];
  requireAssetApproval: boolean;
  tags: { defined: string[]; canCreate: boolean; locked: boolean };
  bestTime: { clicks: Record<string, number[]>; mentions: number[] };
  hashtags: HashtagSuggestion[];
  deletable: string[];
};

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function Composer(props: ComposerProps) {
  const { brandId, post } = props;
  const router = useRouter();
  const [pending, start] = useTransition();
  const { confirm, confirmDialog } = useConfirm();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [title, setTitle] = useState(post?.title ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [variants, setVariants] = useState<Record<string, string>>(post?.variants ?? {});
  const [channels, setChannels] = useState<string[]>(post?.channels ?? props.channels.filter((c) => c.connected).map((c) => c.kind));
  const [media, setMedia] = useState<string[]>(post?.media ?? []);
  const [firstComment, setFirstComment] = useState(post?.first_comment ?? "");
  const [linkUrl, setLinkUrl] = useState(post?.link_url ?? "");
  const [utm, setUtm] = useState<Utm>({ medium: "social", ...(post?.utm ?? {}) });
  const [campaignId, setCampaignId] = useState(post?.campaign_id ?? "");
  const [approverIds, setApproverIds] = useState<string[]>(post?.approver_ids ?? []);
  const [postType, setPostType] = useState<string>(post?.post_type ?? "text");
  const [options, setOptions] = useState<PostOptions>(post?.options ?? {});
  const [contentTags, setContentTags] = useState<string[]>(post?.content_tags ?? []);
  const [editing, setEditing] = useState<{ id: string; filename: string; mime: string } | null>(null);
  const [when, setWhen] = useSynced(post?.scheduled_at ? toLocalInput(post.scheduled_at) : props.initialDate ? `${props.initialDate}T09:00` : "");
  const [tab, setTab] = useState<string>("base");
  const [preview, setPreview] = useState<string>(post?.channels[0] ?? "facebook");
  const [pickOpen, setPickOpen] = useState(false);

  const status = post?.status ?? "draft";
  const editable = props.canAuthor && status !== "published";
  const sampleShort = (k: string) => (linkUrl.trim() ? `${props.origin}/l/${post?.links[k] ?? "xxxxxxx"}` : null);
  const textFor = (k: string) => renderText(body, variants, k, sampleShort);
  const mediaCount = media.length;
  const mediaKinds = media.map((id) => ({ kind: kindOf(props.assets.find((a) => a.id === id)?.mime ?? "image/") }));
  const problems = useMemo(
    () => Object.fromEntries(channels.map((k) => [k, [...channelProblems(textFor(k), k, mediaCount).filter((x) => !(postType !== "text" && /needs an image/.test(x) && mediaCount)), ...typeProblems(postType, k, options, mediaKinds)]])),
    [channels, body, variants, mediaCount, linkUrl, postType, options, media], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const manual = manualSteps(postType, channels, options);
  const hasProblems = Object.values(problems).some((p) => p.length);
  const input = (): PostInput => ({
    id: post?.id,
    title,
    body,
    variants,
    channels,
    media,
    firstComment,
    linkUrl,
    utm,
    campaignId: campaignId || null,
    scheduledAt: when ? new Date(when).toISOString() : null,
    postType,
    options,
    approverIds,
    contentTags,
  });

  const save = (then?: (id: string) => Promise<{ ok: boolean; error?: string }>, message?: string) =>
    start(async () => {
      setNotice(null);
      const r = await savePostAction(brandId, input());
      if (!r.ok) return setError(r.error);
      const t = await then?.(r.data);
      const failed = t && !t.ok ? (t.error ?? "Failed.") : null;
      setError(failed);
      if (!failed) setNotice(message ?? "Draft saved.");
      // A new post gets its own address, and with it a fresh page, so the message has to outlive this one
      if (post) return;
      if (failed) say(failed, true);
      else if (!then) say("Draft saved.");
      router.replace(`/cx/publishing/${r.data}?brand=${brandId}`);
    });
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, message: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.error ?? "Failed.");
      setError(null);
      setNotice(message);
    });

  const toggle = (k: string) => setChannels((cs) => (cs.includes(k) ? cs.filter((c) => c !== k) : [...cs, k]));
  const canSchedule = !props.requireApproval || ["approved", "scheduled", "failed"].includes(status);
  const activeText = tab === "base" ? body : (variants[tab] ?? "");
  const setActive = (t: string) => (tab === "base" ? setBody(t) : setVariants({ ...variants, [tab]: t }));
  const iDecide = post ? canDecide(props.userId, post.approver_ids, props.canApprove) : false;
  const myDecision = props.decisions.find((d) => d.user_id === props.userId)?.decision;

  return (
    <div className="grid gap-5 cxl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="grid min-w-0 content-start gap-5">
        {error && <Callout tone="critical">{error}</Callout>}
        {notice && <Callout tone="good">{notice}</Callout>}
        {post && status === "pending" && (
          <ApprovalCard post={post} approvers={props.approvers} decisions={props.decisions} mine={iDecide && myDecision !== "approved"} pending={pending} onDecide={(action, note) => act(() => transitionAction(brandId, post.id, action, note), action === "reject" ? "Changes requested; the post is back in draft." : post.scheduled_at ? "Approved and scheduled." : "Approved.")} />
        )}

        <TypeChannels brandId={brandId} postType={postType} setPostType={setPostType} channels={channels} toggle={toggle} conns={props.channels} editable={editable} />

        <Card>
          <CardHeader
            title="Content"
            description="Write once, then customize per channel. Use {link} where the tracked short link should go."
            actions={
              (
                <div className="flex flex-wrap gap-1.5">
                  <AiCompose
                    brandId={brandId}
                    channel={tab === "base" ? (channels[0] ?? "facebook") : tab}
                    postType={postType}
                    textAi
                    imageAi
                    disabled={!editable}
                    onText={(t, poll) => {
                      setActive(t);
                      if (poll.length >= 2) setOptions({ ...options, common: { ...(options.common ?? {}), poll_options: poll } });
                    }}
                    onImage={(id) => setMedia([...media, id])}
                  />
                  <AiSuggest brandId={brandId} text={activeText || body} channel={tab === "base" ? (channels[0] ?? "facebook") : tab} onUse={setActive} disabled={!editable} />
                </div>
              )
            }
          />
          <CardBody className="grid gap-3">
            <Field label="Internal title (optional)" htmlFor="pc-title">
              <Input id="pc-title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={!editable} placeholder="e.g. Autumn guide launch" />
            </Field>
            <div className="scroll-thin flex gap-1 overflow-x-auto border-b border-border">
              {["base", ...channels].map((k) => (
                <button key={k} type="button" onClick={() => setTab(k)} className={cn("-mb-px border-b-2 px-3 py-2 text-[14px] whitespace-nowrap", tab === k ? "border-brand font-medium text-text" : "border-transparent text-text-2")}>
                  {k === "base" ? "All channels" : pubChannel(k)?.name}
                  {k !== "base" && variants[k]?.trim() && <span className="ml-1 text-[12px] text-text-3">custom</span>}
                </button>
              ))}
            </div>
            <Textarea
              rows={7}
              value={activeText}
              disabled={!editable}
              onChange={(e) => (tab === "base" ? setBody(e.target.value) : setVariants({ ...variants, [tab]: e.target.value }))}
              aria-label={tab === "base" ? "Text for all channels" : `Text for ${pubChannel(tab)?.name}`}
              placeholder={tab === "base" ? "What do you want to share?" : `Leave empty to use the text for all channels. Customize for ${pubChannel(tab)?.name}…`}
            />
            <HashtagChips items={props.hashtags} draft={activeText + " " + firstComment} disabled={!editable} onAdd={(t) => setActive(`${activeText.replace(/\s+$/, "")}${activeText.trim() ? " " : ""}#${t}`)} />
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
              {channels.map((k) => {
                const n = countChars(textFor(k), k);
                const lim = pubChannel(k)!.limit;
                return (
                  <span key={k} className={cn(n > lim ? "font-medium text-critical-ink" : "text-text-2")}>
                    {pubChannel(k)?.name}: {n.toLocaleString("en-US")}/{lim.toLocaleString("en-US")}
                  </span>
                );
              })}
            </div>
            {tab !== "base" && pubChannel(tab)?.note && <p className="text-[13px] text-text-3">{pubChannel(tab)!.note}</p>}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[14px] font-medium">Media</span>
                {editable && (
                  <Button size="sm" onClick={() => setPickOpen(true)}>
                    <ImagePlus className="h-3.5 w-3.5" /> From library
                  </Button>
                )}
              </div>
              {media.length ? (
                <div className="flex flex-wrap gap-2">
                  {media.map((id) => {
                    const a = props.assets.find((x) => x.id === id);
                    const k = kindOf(a?.mime ?? "image/");
                    return (
                      <div key={id} className="relative h-20 w-20 overflow-hidden rounded-md border border-border bg-surface-2" title={a?.filename}>
                        <AssetThumb asset={a} />
                        {editable && (
                          <button type="button" onClick={() => setMedia(media.filter((m) => m !== id))} className="absolute top-1 right-1 rounded-full bg-black/60 p-0.5 text-white" aria-label="Remove">
                            <XIcon className="h-3 w-3" />
                          </button>
                        )}
                        {editable && k === "image" && a && a.mime !== "image/gif" && (
                          <button type="button" onClick={() => setEditing(a)} className="absolute bottom-1 left-1 rounded-full bg-black/60 p-1 text-white" aria-label="Edit or crop" title="Edit / crop">
                            <Crop className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[13.5px] text-text-3">No media. Instagram requires an image or video.</p>
              )}
            </div>

            {channels.some((k) => pubChannel(k)?.firstComment) && (
              <Field label="First comment" htmlFor="pc-fc" hint="Posted right after publishing on Facebook, Instagram and LinkedIn, and as a reply on X.">
                <Textarea id="pc-fc" rows={2} value={firstComment} onChange={(e) => setFirstComment(e.target.value)} disabled={!editable} placeholder="Hashtags or a link, posted as the first comment" />
              </Field>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Network options" description="Per-network settings. Options marked manual are not in the network's API; they are kept as a checklist." />
          <CardBody className="grid gap-3">
            <NetworkOptions channels={channels} postType={postType} options={options} onChange={setOptions} disabled={!editable} assets={props.assets} />
            {manual.length > 0 && (
              <Callout tone="info" title="Manual steps">
                <ul className="list-disc pl-4">{manual.map((m) => <li key={m}>{m}</li>)}</ul>
              </Callout>
            )}
          </CardBody>
        </Card>

        <LinkCard
          linkUrl={linkUrl}
          setLinkUrl={setLinkUrl}
          utm={utm}
          setUtm={setUtm}
          channel={channels[0]}
          editable={editable}
          domain={props.domain}
          origin={props.origin}
          links={post?.links ?? {}}
          placed={body.includes("{link}") || Object.values(variants).some((v) => v.includes("{link}"))}
        />

        <Card>
          <CardHeader title="Plan & schedule" />
          <CardBody className="grid gap-4">
            <div className="grid gap-3 csm:grid-cols-2">
              <Field label="Campaign" htmlFor="pc-camp">
                <Select id="pc-camp" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} disabled={!editable}>
                  <option value="">None</option>
                  {props.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Publish at (your time)" htmlFor="pc-when">
                <Input id="pc-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} disabled={!editable} />
              </Field>
            </div>
            <BestTimes data={props.bestTime} channels={channels} onPick={setWhen} disabled={!editable} />
            <div className="grid gap-4 csm:grid-cols-2">
              <ApproverPicker approvers={props.approvers} value={approverIds} onChange={setApproverIds} disabled={!editable} />
              <TagPicker defined={props.tags.defined} value={contentTags} onChange={setContentTags} disabled={!editable} canCreate={props.tags.canCreate} locked={props.tags.locked} />
            </div>
          </CardBody>
          {editable && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
              <Button disabled={pending || !channels.length} onClick={() => save()}>
                Save draft
              </Button>
              {["draft", "failed"].includes(status) && (
                <Button disabled={pending || !channels.length || hasProblems} onClick={() => save((id) => transitionAction(brandId, id, "submit", ""), "Submitted for approval.")}>
                  <Send className="h-4 w-4" /> Submit for approval
                </Button>
              )}
              {(canSchedule || (!props.requireApproval && status === "draft")) && (
                <>
                  <Button variant="primary" disabled={pending || !channels.length || hasProblems || !when} title={!when ? "Pick a date and time" : undefined} onClick={() => save((id) => transitionAction(brandId, id, "schedule", "", new Date(when).toISOString()), "Scheduled.")}>
                    Schedule
                  </Button>
                  <Button disabled={pending || !channels.length || hasProblems} onClick={async () => (await confirm({ title: "Publish now?", description: `The post goes out to ${channels.length === 1 ? "the selected channel" : `the ${channels.length} selected channels`} immediately. In this demo nothing is really posted.`, tone: "primary", confirmLabel: "Publish now" })) && save((id) => transitionAction(brandId, id, "publish_now", ""), "Published as far as a demo can. The status card shows each channel.")}>
                    Publish now
                  </Button>
                </>
              )}
              {post && status === "scheduled" && (
                <Button variant="ghost" disabled={pending} onClick={() => act(() => transitionAction(brandId, post.id, "unschedule"), "Unscheduled.")}>
                  Unschedule
                </Button>
              )}
              {props.requireApproval && !canSchedule && <span className="text-[13px] text-text-3">Approval is required before scheduling.</span>}
              {hasProblems && <span className="text-[13px] text-critical-ink">Fix the issues in the preview first.</span>}
            </div>
          )}
        </Card>
      </div>

      <div className="grid min-w-0 content-start gap-5">
        {post && (
          <Card>
            <CardHeader title="Status" actions={<StatusBadge status={status} />} description={post.author ? `Author: ${post.author}` : undefined} />
            <CardBody className="grid gap-2 text-[14px]">
              <div className="text-text-2">
                {post.published_at ? <>Published <LocalTime iso={post.published_at} /></> : post.scheduled_at ? <>Planned for <LocalTime iso={post.scheduled_at} /></> : "Not scheduled"}
              </div>
              {post.channels.map((k) => (
                <ResultRow key={k} brandId={brandId} postId={post.id} kind={k} r={post.results[k]} status={status} canAuthor={props.canAuthor} conn={props.channels.find((c) => c.kind === k)} deletable={props.deletable.includes(k)} />
              ))}
              {status === "failed" && props.canAuthor && (
                <>
                  <p className="text-[13px] text-text-2">Fix the problem (or edit and pick a new time above), then retry. The author, owner and approvers were notified.</p>
                  <Button size="sm" disabled={pending} onClick={() => act(() => transitionAction(brandId, post.id, "retry"), "Retrying now.")}>
                    Retry failed channels
                  </Button>
                </>
              )}
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader title="Preview" />
          <CardBody>
            {channels.length ? (
              <>
                <Segmented className="mb-3 flex-wrap" options={channels.map((k) => ({ value: k, label: pubChannel(k)?.name.split(" ")[0] ?? k }))} value={channels.includes(preview) ? preview : channels[0]} onChange={setPreview} />
                <PhonePreview kind={channels.includes(preview) ? preview : channels[0]} name={props.brandName} text={textFor(channels.includes(preview) ? preview : channels[0])} media={media.flatMap((id) => props.assets.find((a) => a.id === id) ?? [])} firstComment={firstComment} />
                {(problems[channels.includes(preview) ? preview : channels[0]] ?? []).map((p) => (
                  <p key={p} className="mt-2 text-[13px] text-critical-ink">{p}</p>
                ))}
              </>
            ) : (
              <p className="text-[14px] text-text-3">Pick a channel to preview.</p>
            )}
          </CardBody>
        </Card>

        {post && <Activity brandId={brandId} postId={post.id} comments={props.comments} />}
        <ImageEditor
          asset={editing}
          onClose={() => setEditing(null)}
          onSaved={(id) => {
            if (editing) setMedia(media.map((m) => (m === editing.id ? id : m)));
            setEditing(null);
            setNotice("Edited copy saved to the library and attached. Save the post to keep it.");
          }}
        />
      </div>

      {confirmDialog}
      <MediaPicker brandId={brandId} open={pickOpen} onClose={() => setPickOpen(false)} assets={props.assets} media={media} onChange={setMedia} approvedOnly={props.requireAssetApproval} />
    </div>
  );
}

