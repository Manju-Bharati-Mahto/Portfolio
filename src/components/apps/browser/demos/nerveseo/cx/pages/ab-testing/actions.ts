import type { AbTest } from "@/lib/demos/nerveseo-cx-publish";
import { AppError, edit, get, logged, newId, nowIso, run, say } from "../../data/common";
import { ORIGIN } from "../../data/publish";
import { savePost, transition, type Action } from "../../data/publish-rules";
import { readTest, testOrThrow } from "../../model/ops/ab";
import { cleanAbInput, variantBody, variantUtm, type AbInput, type Variant } from "../../model/ops/ab-model";
import type { CxData } from "../../store";

const REAL = "Nothing is really posted: the demo is not connected to any network.";
const put = (d: CxData, t: AbTest): CxData => ({ ...d, publish: { ...d.publish, tests: d.publish.tests.some((x) => x.id === t.id) ? d.publish.tests.map((x) => (x.id === t.id ? t : x)) : [t, ...d.publish.tests] } });
const note = (d: CxData, action: string, t: AbTest) => logged(d, "Publishing", action, t.name, `/cx/ab-testing/${t.id}`);
/** Moves both variants in one step, so they get the same exposure. */
const both = (d: CxData, ids: string[], action: Action, comment: string, at?: string) => ids.reduce((x, id) => transition(x, id, action, comment, at, nowIso()), d);

export const createAbTestAction = (_brand: string, input: AbInput) =>
  run(() => {
    const c = cleanAbInput(input, Date.now(), ORIGIN.length);
    if (!c.ok) throw new AppError(c.error);
    const v = c.value, now = nowIso(), { requireApproval } = get().publish.settings;
    const post = (d: CxData, variant: Variant, text: string) =>
      savePost(d, { title: `${v.name} · ${variant.toUpperCase()}`, body: variantBody(text), variants: {}, channels: v.channels, media: [], firstComment: "", linkUrl: v.linkUrl, utm: variantUtm(v.name, variant), campaignId: null, scheduledAt: v.mode === "schedule" ? v.scheduleAt : null, postType: "text" }, now);
    const a = post(get(), "a", v.textA), b = post(a.d, "b", v.textB), ids = [a.id, b.id];
    const pendingApproval = v.mode !== "draft" && requireApproval, running = v.mode !== "draft" && !pendingApproval;
    const moved = v.mode === "draft" ? b.d : pendingApproval ? both(b.d, ids, "submit", `A/B test “${v.name}”: please approve both variants together so they go live at the same time.`) : both(b.d, ids, v.mode === "schedule" ? "schedule" : "publish_now", "", v.scheduleAt ?? undefined);
    const test: AbTest = { id: newId(), name: v.name, hypothesis: v.hypothesis, channels: v.channels, link_url: v.linkUrl, post_a_id: a.id, post_b_id: b.id, min_clicks: v.minClicks, confidence: v.confidence, status: running ? "running" : "draft", winner: null, started_at: running ? (v.scheduleAt ?? now) : null, ends_at: v.endsAt, decided_at: null, created_at: now, created_by: get().me };
    edit(() => note(put(moved, test), "Created an A/B test", test));
    if (running) say(REAL);
    return { id: test.id, pendingApproval, mode: v.mode };
  });

export const startAbTestAction = (_brand: string, id: string, mode: "publish" | "schedule", at: string | null) =>
  run(() => {
    const d = get(), t = testOrThrow(d, id), posts = d.publish.posts.filter((p) => p.id === t.post_a_id || p.id === t.post_b_id);
    if (t.status === "completed") throw new AppError("The test has ended.");
    if (posts.length < 2) throw new AppError("A variant post was deleted; create a new test.");
    const when = mode === "schedule" ? Date.parse(at ?? "") : Date.now();
    if (Number.isNaN(when)) throw new AppError("Pick a date and time.");
    if (mode === "schedule" && when < Date.now() - 60_000) throw new AppError("The time is in the past.");
    if (t.ends_at && Date.parse(t.ends_at) <= when) throw new AppError("The test's end date is before that start time.");
    const iso = new Date(when).toISOString();
    if (d.publish.settings.requireApproval && posts.some((p) => !["approved", "scheduled", "failed"].includes(p.status))) {
      const open = posts.filter((p) => ["draft", "failed"].includes(p.status)).map((p) => p.id);
      const timed = mode === "schedule" ? { ...d, publish: { ...d.publish, posts: d.publish.posts.map((p) => (open.includes(p.id) ? { ...p, scheduled_at: iso } : p)) } } : d;
      edit(() => note(both(timed, open, "submit", `A/B test “${t.name}”: please approve both variants together.`), "Submitted an A/B test for approval", t));
      return { pendingApproval: true };
    }
    const moved = both(d, posts.filter((p) => p.status !== "published").map((p) => p.id), mode === "schedule" ? "schedule" : "publish_now", "", mode === "schedule" ? iso : undefined);
    edit(() => note(put(moved, { ...t, status: "running", started_at: iso }), "Started an A/B test", t));
    say(REAL);
    return { pendingApproval: false };
  });

const close = (t: AbTest): AbTest => ({ ...t, status: "completed", ends_at: t.ends_at && Date.parse(t.ends_at) <= Date.now() ? t.ends_at : nowIso() });
export const declareWinnerAction = (_brand: string, id: string, choice: "winner" | "none") =>
  run(() => {
    const t = testOrThrow(get(), id), { result } = readTest(get(), t);
    if (choice === "winner" && !(result.significant && result.winner)) throw new AppError(`No significant winner yet. ${result.reason}`);
    const winner = choice === "winner" ? result.winner! : ("none" as const);
    edit((d) => note(put(d, { ...close(t), winner, decided_at: nowIso() }), "Declared the winner of an A/B test", t));
    return winner;
  });
export const endAbTestAction = (_brand: string, id: string) =>
  run(() => {
    const t = testOrThrow(get(), id);
    if (t.status === "completed") throw new AppError("The test has already ended.");
    edit((d) => note(put(d, { ...close(t), started_at: t.started_at ?? nowIso() }), "Ended an A/B test", t));
  });
/** The two posts and their links stay in Publishing. */
export const deleteAbTestAction = (_brand: string, id: string) =>
  run(() => {
    const t = testOrThrow(get(), id);
    edit((d) => logged({ ...d, publish: { ...d.publish, tests: d.publish.tests.filter((x) => x.id !== id) } }, "Publishing", "Deleted an A/B test", t.name));
  });
