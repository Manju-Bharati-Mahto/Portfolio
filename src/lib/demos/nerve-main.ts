/** People, teams and knowledge entries shared by every department. */
export const DEPARTMENTS = [
  'Engineering',
  'Physiotherapy',
  'Pharmacy',
  'Management',
  'Architecture',
  'Design',
  'Nursing',
  'Medical',
  'Law',
  'Computer Applications',
  'Sciences',
  'Arts & Humanities',
  'North Campus',
  'City Campus',
  'University-Wide',
  'Other',
]

export const BRANDING_TYPES = [
  'Event',
  'Achievement',
  'MOU / Partnership',
  'Placement',
  'Infrastructure',
  'Campaign',
] as const

export const CONTENT_TYPES = [
  'Program update',
  'Research',
  'Faculty',
  'Student activity',
  'Admission',
  'Policy',
  'General update',
] as const

export const ENTRY_TYPES = [...BRANDING_TYPES, ...CONTENT_TYPES]

export const ROLES = ['super_admin', 'admin', 'sub_admin', 'user', 'outreach_manager', 'outreach_editor', 'outreach_publisher', 'inventory_manager', 'branding_reports_admin', 'design_reports_admin', 'task_owner', 'task_manager', 'outreach_state_user', 'brand_ops_manager', 'design_ops_manager'] as const
export type AppRole = typeof ROLES[number]
export type AppTeam = string

export interface Attachment {
  id: string;
  entry_id: string;
  file_name: string;
  file_type: "pdf" | "image";
  file_size: number;
}

export interface Entry {
  id: string;
  title: string;
  dept: string;
  type: string;
  body: string;
  priority: "Normal" | "High" | "Key highlight";
  entry_date: string;
  created_by: string | null;
  tags: string[];
  author_name: string;
  academic_year: string;
  student_count: number | null;
  external_link: string;
  collaborating_org: string;
  created_at: string;
  attachments: Attachment[];
}

export interface TeamRecord {
  id: string;
  name: string;
  color: string;
  isBuiltIn: boolean;
}

export interface AppUser {
  id: string;
  full_name: string;
  email: string;
  department: string;
  role: AppRole;
  team: AppTeam | null;
  managed_by: string | null;
  avatar_url?: string | null;
  mobile?: string | null;
  capabilities?: string[];
  creator?: CreatorStanding | null;
  appearance?: UserAppearance | null;
  created_at: string;
  updated_at: string;
}

export interface UserAppearance {
  primary?: string;
  mode?: "light" | "dark" | "system";
}

export interface CreatorStanding {
  creator_role: "creator_admin" | "team_lead" | "creator";
  status: "active" | "inactive" | "suspended" | "archived";
}

export interface CreateUserInput {
  full_name: string;
  email: string;
  password: string;
  department: string;
  role: AppRole;
  team: string | null;
  managed_by: string | null;
  mobile?: string | null;
}

export interface UpdateUserInput {
  full_name?: string;
  email?: string;
  password?: string;
  department?: string;
  role?: AppRole;
  team?: string | null;
  managed_by?: string | null;
  mobile?: string | null;
}

export interface CreateTeamInput {
  name: string;
  color: string;
}
