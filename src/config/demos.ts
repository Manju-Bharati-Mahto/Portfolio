/**
 * The project demos that run inside the portfolio's own browser.
 *
 * These logins exist only here. They are checked in the visitor's browser against
 * this list and are never sent anywhere, so they cannot open the real sites.
 * Never put a real password in this file: everything in it is public.
 */
export const demoIds = ["nerve", "nerveseo", "curo", "finclusion"] as const;
export type DemoId = (typeof demoIds)[number];

export interface DemoAccount {
  email: string;
  password: string;
  name: string;
  role: string;
  /** What this login is good for seeing */
  shows: string;
  /** Where signing in lands */
  start: string;
}

export interface Demo {
  name: string;
  /** ".demo" is not a real domain ending, so these addresses lead nowhere outside this browser. */
  host: string;
  accounts: DemoAccount[];
}

const password = "demo1234";
export const demos: Record<DemoId, Demo> = {
  nerve: {
    name: "Nerve",
    host: "nerve.demo",
    accounts: [
      { email: "superadmin@nerve.demo", password, name: "Nandini Bose", role: "Super Admin", start: "/super-admin/overview", shows: "Manage users, departments, outreach and video workflows." },
      { email: "brand@nerve.demo", password, name: "Arnav Sethi", role: "Brand User", start: "/branding/dashboard", shows: "Browse brand designs and submit updates to the content team." },
      { email: "admin@nerve.demo", password, name: "Meera Kapoor", role: "Media Admin", start: "/media/home", shows: "Manage media projects, equipment, leave and reviews." },
      { email: "outreach@nerve.demo", password, name: "Aditi Bhatt", role: "Outreach Manager", start: "/outreach/dashboard", shows: "Manage campaigns, pages, analytics and video workflows." },
      { email: "content@nerve.demo", password, name: "Leena D'Souza", role: "Content Lead", start: "/content/dashboard", shows: "Review department updates and select key highlights." },
      { email: "branding@nerve.demo", password, name: "Tara Wadhwa", role: "Branding Admin", start: "/branding/dashboard", shows: "The branding department: team reports, projects, KRA, leave and members." },
      { email: "brander@nerve.demo", password, name: "Rohan Mathur", role: "Branding Member", start: "/branding/user", shows: "One person's day in branding: daily report, tasks, leave and calendar." },
      { email: "brandops@nerve.demo", password, name: "Naina Fernandes", role: "Brand Operations", start: "/branding/ops/dashboard", shows: "Frames, requests, quotations, approvals, work orders, deliveries and vendors." },
      { email: "design@nerve.demo", password, name: "Arjun Pillai", role: "Design Admin", start: "/design/dashboard", shows: "The design department: briefs, team reports, KRA, leave and members." },
      { email: "designer@nerve.demo", password, name: "Zoya Khan", role: "Designer", start: "/design/user", shows: "One designer's day: daily report, tasks, leave and calendar." },
      { email: "contenthead@nerve.demo", password, name: "Vikram Talwar", role: "Content Head", start: "/content/desk", shows: "The content desk: leads, review, tracker, board, archive, blogs and QR codes." },
      { email: "writer@nerve.demo", password, name: "Anika Roy", role: "Content Writer", start: "/content/desk/my-work", shows: "A writer's work: assigned pieces, submissions and daily entries." },
    ],
  },
  nerveseo: {
    name: "Nerve Signal",
    host: "nervesignal.demo",
    accounts: [
      { email: "seo@nervesignal.demo", password, name: "Ishaan Verma", role: "SEO analyst", start: "/dashboard", shows: "The SEO workspace: optimizer, keywords, audits, links and rankings" },
      { email: "superadmin@nervesignal.demo", password, name: "Mira Sen", role: "CX Super Admin", start: "/cx/inbox", shows: "Manage CX users, roles and workspace settings" },
      { email: "cx@nervesignal.demo", password, name: "Sana Qureshi", role: "CX manager", start: "/cx/inbox", shows: "The CX workspace: tickets, social listening, analytics and publishing" },
    ],
  },
  curo: {
    name: "Curo",
    host: "curo.demo",
    accounts: [
      { email: "rider@curo.demo", password, name: "Aarti Desai", role: "Passenger", start: "/home", shows: "Find a ride, book a seat, chat with the driver" },
      { email: "driver@curo.demo", password, name: "Priya Sanghvi", role: "Driver", start: "/home", shows: "Offer rides, accept requests, run a trip" },
      { email: "admin@curo.demo", password, name: "Nisha Rathod", role: "Transport admin", start: "/admin", shows: "Demand by zone, staff and strikes, and announcements to everyone" },
    ],
  },
  finclusion: {
    name: "Finclusion",
    host: "finclusion.demo",
    accounts: [{ email: "user@finclusion.demo", password, name: "Riya Sen", role: "Personal account", start: "/dashboard", shows: "Expenses, budgets, charts and bill reminders" }],
  },
};

export const demoUrl = (id: DemoId, path = "/") => `https://${demos[id].host}${path}`;

/** GUARANTEE: returns an account only if both the email and the password match it exactly, ignoring email case. */
export const findAccount = (id: DemoId, email: string, password: string) =>
  demos[id].accounts.find((a) => a.email === email.trim().toLowerCase() && a.password === password);
