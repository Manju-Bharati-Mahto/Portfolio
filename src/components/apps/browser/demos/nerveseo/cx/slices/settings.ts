import type { CxCore } from "@/lib/demos/nerveseo-cx";
import { seedSettingsState } from "../data/settings-seed";
import type { AlertDelivery, AlertFilters, ActiveHours } from "../model/admin/pure/alerts";
import type { AutoCondition, Automation } from "../model/admin/pure/automation";
import type { ClassificationNode, FieldDef } from "../model/admin/pure/fields";
import type { RoleDef } from "../model/admin/pure/permissions";
import type { AssignmentType, Segment } from "../model/admin/pure/queue";
import type { EscalationLevel, SlaRule } from "../model/admin/pure/sla";
import type { Rule } from "../model/inbox/rules";
import type { DayHours, Holiday, Priority, QaAnswers, QaSection } from "../model/insights/metrics";
import type { SurveySettings } from "../model/insights/survey-defs";
import type { NotifyPrefs } from "../model/ops/model";

export type QuickActionDef = { reply?: string | null; note?: string | null; status?: string | null; priority?: string | null; assignee?: string | null; team?: string | null; addTags?: string[]; removeTags?: string[]; classificationId?: string | null; severity?: string | null };
export type QuickAction = { id: string; name: string; description: string; actions: QuickActionDef; uses: number; position: number };
export type Role = "admin" | "supervisor" | "agent" | "viewer";

/* People */
export type CustomRoleRow = RoleDef & { description: string; created_at: string };
export type InviteRow = { id: string; name: string; email: string; role: Role; customRoleId: string | null; team: string | null; createdBy: string; createdAt: string; expiresAt: string; tabs: string[] | null; items: string[] | null };
export type UserGroup = { id: string; name: string; description: string; memberIds: string[]; creator: string | null; createdAt: string };
export type AuditRow = { id: string; actor_id: string | null; actor_name: string; action: string; target: string; detail: string; created_at: string };
export type GroupState = { country: string; language: string; logo: string; description: string; industry: string; supportEmail: string; createdAt: string; updatedAt: string | null };
export type SlaPolicy = { priority: Priority; first_response_minutes: number | null; resolution_minutes: number | null; business_hours: boolean };
export type Escalation = { id: string; name: string; match: "all" | "any"; conditions: AutoCondition[]; prebreach: number[]; levels: EscalationLevel[]; active: boolean };

/* Queue */
export type QueueSettings = { enabled: boolean; assignmentType: AssignmentType; maxPerAgent: number; cleanupMinutes: number | null; resetOnStatus: boolean; resetAfterMinutes: number; removeOn: string[]; segments: Segment[]; byTimezone: boolean; rrCursor: number; paused: boolean; pausedBy: string | null; pausedAt: string | null };
export type UserStatus = { id: string; name: string; available: boolean; limit_minutes: number | null; position: number };
export type AgentQueueInfo = { capacity: number | null; officeStart: string | null; officeEnd: string | null; timezone: string | null; since: string; pausedBy: string | null };
export type StatusLine = { id: string; user: string; status: string; started_at: string; ended_at: string | null; over_limit: boolean };

/* Automation */
export type AutomationRow = Automation & { hits: number; last_hit_at: string | null };
export type RuleRow = Rule & { hits: number; last_hit_at: string | null };
export type Canned = { id: string; title: string; shortcut: string; body: string; uses: number };

/* Alerts, API */
export type AlertRow = { id: string; name: string; source: "tickets" | "mentions"; filters: AlertFilters; delivery: AlertDelivery; format: "text" | "csv"; delay_minutes: number; active_hours: ActiveHours; active: boolean; checked_at: string; last_fired_at: string | null; fired: number };
export type Integrations = { slack: { connected: boolean; channel: string }; telegram: { connected: boolean; chatId: string; bot: string } };
export type AlertLogRow = { id: string; name: string; channel: string; items: number; status: string; error: string | null; created_at: string };
export type ApiToken = { id: string; kind: "account" | "user"; name: string; prefix: string; user_name: string | null; last_used_at: string | null; revoked_at: string | null; created_at: string };
export type WebhookRow = { id: string; name: string; url: string; events: string[]; active: boolean; failures: number; last_status: number | null; last_error: string | null; last_delivery_at: string | null; deactivated_at: string | null; created_at: string };
export type DeliveryRow = { id: string; webhook_id: string; webhook: string; event: string; status: string; http_status: number | null; attempts: number; last_error: string | null; created_at: string };
export type ExternalApi = { id: string; name: string; target: "ticket" | "contact"; method: "GET" | "POST"; url: string; body: string; mapping: { label: string; path: string }[]; active: boolean; has_headers: boolean };

/* Profiles */
export type ProfileExtra = { config: Record<string, unknown>; has_secret: boolean; last_error: string | null; last_synced_at: string | null };
export type GooglePurpose = "youtube" | "gbp";
export type GoogleLink = { purpose: GooglePurpose; email: string; account_id: string; account_name: string; avatar: string; last_error: string | null; connected_at: string };
export type ProfileStats = { followers: number; following: number; posts: number };
export type SocialProfile = { id: string; network: string; handle: string; name: string; url: string; relation: string; color: string; active: boolean; posts: number; lastFetchedAt: string | null; lastError: string | null; creator: string | null; createdAt: string; followers: number };
export type LinkedInPerson = { urn: string; name: string; notes: string; tags: string[]; seen: number; last_seen_at: string; kind: "person" | "organization"; photo_url: string; profile_url: string; department: string };

/* Quality */
export type FormType = "evaluation" | "coaching";
export type Scorecard = { id: string; project_id: string; name: string; description: string; sections: QaSection[]; pass_score: number; active: boolean; created_at: string; reviews?: number; form_type: FormType; team_id: string | null; due_days: number | null; auto_accept: boolean; tags: string[] };
export type ReviewStatus = "queued" | "draft" | "submitted" | "disputed" | "resolved";
export type ReviewRow = { id: string; ticket_id: string; scorecard_id: string; agent_id: string | null; reviewer_id: string | null; status: ReviewStatus; answers: QaAnswers; score: number | null; fatal: boolean; ai_suggestion: { answers: QaAnswers; notes: Record<string, string>; summary: string } | null; comment: string; coaching: string; dispute_reason: string | null; dispute_response: string | null; submitted_at: string | null; updated_at: string; tags: string[]; supervisor_id: string | null; text_answers: Record<string, string>; due_at: string | null; accepted_at: string | null; auto_accepted: boolean };
export type CoachingRow = { id: string; agent_id: string; scorecard_id: string | null; supervisor_id: string | null; assigned_by: string; notes: string; outcome: string; status: "assigned" | "completed"; due_at: string | null; completed_at: string | null; created_at: string };

/* Surveys */
export type SurveyKind = "csat" | "nps" | "custom";
export type Question = { id: string; label: string; type: "rating5" | "nps" | "text" | "choice"; options?: string[]; required?: boolean };
export type Survey = { id: string; project_id: string; name: string; kind: SurveyKind; question: string; questions: Question[]; thank_you: string; status: "active" | "paused"; auto_send: boolean; created_at: string; settings: SurveySettings };
export type SurveyResponse = { id: string; survey_id: string; score: number | null; answers: Record<string, unknown>; comment: string; sentiment: string | null; created_at: string; ticket_id: string | null };
export type SurveyInvite = { id: string; survey_id: string; ticket_id: string; source: string; delivered: boolean; created_at: string; responded_at: string | null };

/** Settings that other pages read come first. The rest belongs to the settings pages alone. */
export interface SettingsSlice {
  /** The label tree tickets are filed under. `ticket.classification` holds one of these ids. */
  classes: ClassificationNode[];
  fields: FieldDef[];
  quickActions: QuickAction[];
  queue: QueueSettings;
  /** Turnaround rules (Team & SLAs > TAT rules) */
  sla: SlaRule[];
  admin: { piiMask: boolean; allowedDomains: string[]; statusRequiredWithReply: boolean; showQueueTimer: boolean; queueTimerMinutes: number };
  /** Ready-made replies */
  canned: Canned[];

  group: GroupState;
  roles: CustomRoleRow[];
  roleOf: Record<string, string>;
  access: Record<string, { tabs: string[] | null; items: string[] | null }>;
  invites: InviteRow[];
  userGroups: UserGroup[];
  ip: { enabled: boolean; cidrs: string[]; updatedAt: string | null; updatedBy: string | null };
  audit: AuditRow[];
  teamInfo: Record<string, { description: string; created_at: string; timezone: string; start: string; end: string }>;
  hours: { timezone: string; hours: DayHours[]; holidays: Holiday[] };
  slaPolicies: SlaPolicy[];
  escalations: Escalation[];
  statuses: UserStatus[];
  agentInfo: Record<string, AgentQueueInfo>;
  statusLog: StatusLine[];
  automations: AutomationRow[];
  rules: RuleRow[];
  alerts: AlertRow[];
  integrations: Integrations;
  alertLog: AlertLogRow[];
  tokens: ApiToken[];
  webhooks: WebhookRow[];
  deliveries: DeliveryRow[];
  externalApis: ExternalApi[];
  profiles: Record<string, ProfileExtra>;
  google: GoogleLink[];
  socialProfiles: SocialProfile[];
  linkedin: LinkedInPerson[];
  /** Server keys that hold a value. Only the fact is kept, never the value. */
  keys: Record<string, "server" | "app">;
  aiChoices: Record<string, string>;
  aiModels: Record<string, string>;
  scorecards: Scorecard[];
  reviews: ReviewRow[];
  coaching: CoachingRow[];
  coachingFlags: string[];
  surveys: Survey[];
  responses: SurveyResponse[];
  surveyInvites: SurveyInvite[];
  signature: { body: string; enabled: boolean };
  notify: NotifyPrefs;
  inboxPrefs: { soundNewTicket: boolean; soundNewMessage: boolean; enterToSend: boolean };
}

export const seedSettings = (core: CxCore, now: number): SettingsSlice => seedSettingsState(core, now);
