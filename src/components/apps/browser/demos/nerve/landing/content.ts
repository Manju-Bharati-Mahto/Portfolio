import { Award, BarChart3, Boxes, CalendarDays, Clapperboard, ClipboardList, Download, FileCheck2, Images, KanbanSquare, Layers3, Megaphone, Newspaper, ReceiptText, Send, ShieldCheck, Sparkles, Workflow } from "lucide-react";

export const departments = [
  { name: "Branding", image: "team", title: "Every detail. Every request. Connected.", copy: "Bring frame inventory, allocations, vendor work and branding requests into your team’s workspace.", blocks: ["Inventory", "Requests", "Quotations"] },
  { name: "Design", image: "design", title: "A clear path from brief to final design.", copy: "Keep project briefs, Kanban boards, reviews and the design gallery close to the people creating the work.", blocks: ["Briefs", "Kanban", "Gallery"] },
  { name: "Outreach", image: "collaborate", title: "Move the next story forward.", copy: "Coordinate campaigns, creators, video approvals and your publishing queue, with the context in one place.", blocks: ["Campaigns", "Reviews", "Publishing"] },
  { name: "Media", image: "media", title: "From the first shoot to the final cut.", copy: "Connect projects, shoot calendars, equipment and deliverable links throughout the production workflow.", blocks: ["Projects", "Shoots", "Deliverables"] },
  { name: "SMC", image: "production", title: "Keep campus coverage connected.", copy: "Organise institute coverage, assign work and bring submissions into a shared review process.", blocks: ["Institutes", "Assignments", "Submissions"] },
  { name: "Content", image: "crew", title: "Keep the knowledge with the work.", copy: "Bring content, knowledge entries and daily reporting into a workspace your team can return to.", blocks: ["Content", "Knowledge", "Reports"] },
];
export const modules = [
  { name: "Daily Reports", icon: ClipboardList, copy: "Record your work and keep daily activity with your team." },
  { name: "KRA Management", icon: Award, copy: "Keep responsibilities, scoring and reviews in the same workspace." },
  { name: "Frame Inventory", icon: Boxes, copy: "Track frames, allocations and returns for branding operations." },
  { name: "Branding Requests", icon: FileCheck2, copy: "Keep branding work organised from request through review." },
  { name: "Quotations", icon: ReceiptText, copy: "Manage quotations within the branding request workflow." },
  { name: "Design Gallery", icon: Images, copy: "Give the team a shared place to find and review design work." },
  { name: "Kanban Board", icon: KanbanSquare, copy: "Follow design tasks through the stages of the project." },
  { name: "Outreach Campaigns", icon: Megaphone, copy: "Coordinate campaigns, creators and publishing activity." },
  { name: "Video Workflow", icon: Clapperboard, copy: "Keep video submissions and approval steps connected." },
  { name: "Publishing Queue", icon: Send, copy: "Organise approved content and upcoming publishing work." },
  { name: "Analytics", icon: BarChart3, copy: "Review the operational and campaign information available to your role." },
  { name: "Ask AI", icon: Sparkles, copy: "Ask questions using your team’s knowledge base." },
  { name: "Newsletters", icon: Newspaper, copy: "Create updates from the knowledge your team has collected." },
  { name: "Leave & Calendar", icon: CalendarDays, copy: "Keep leave and calendar planning close to everyday work." },
  { name: "Data Exports", icon: Download, copy: "Export supported workspace records when you need them elsewhere." },
];
export const workflows = [
  { name: "Workspace", code: "WRK", title: "Manage the work that moves your day.", copy: "Daily reports, KRAs, projects and approvals. Keep the next step with the work, so every handoff has its context.", tags: ["Daily reports", "Projects", "Approvals"] },
  { name: "Knowledge", code: "KNW", title: "Bring the information together.", copy: "From frame inventory and branding requests to uploaded documents, keep the records your team needs inside the same workspace.", tags: ["Documents", "Inventory", "Requests"] },
  { name: "Insights", code: "INS", title: "See the picture behind the work.", copy: "Explore dashboards, campaign activity and exports built around the information your team records and the access your role allows.", tags: ["Dashboards", "Analytics", "Exports"] },
  { name: "Ask AI", code: "ASK", title: "Put your team’s knowledge to work.", copy: "Ask questions from the knowledge base and use your shared information to support the next decision.", tags: ["Questions", "Knowledge base", "Answers"] },
];
export const records = [
  ["NRV–01", "Campus branding request", "Branding", "Request review", "In review"],
  ["NRV–02", "Event design brief", "Design", "Project board", "In progress"],
  ["NRV–03", "Campaign video", "Outreach", "Video workflow", "In review"],
  ["NRV–04", "Shoot planning", "Media", "Production", "Planned"],
  ["NRV–05", "Institute coverage", "SMC", "Assignment", "Assigned"],
  ["NRV–06", "Knowledge entry", "Content", "Knowledge base", "Draft"],
  ["NRV–07", "Frame allocation", "Branding", "Inventory", "Allocated"],
  ["NRV–08", "Artwork review", "Design", "Design gallery", "In review"],
  ["NRV–09", "Publishing plan", "Outreach", "Publishing queue", "Queued"],
  ["NRV–10", "Deliverable links", "Media", "Project delivery", "In progress"],
];
export const navigation = [["Platform", "#platform"], ["Modules", "#modules"], ["Departments", "#departments"]];
export const capabilities = [["Plan", "the next step"], ["Create", "with your team"], ["Review", "with context"], ["Track", "everyday work"], ["Explore", "your information"], ["Ask", "your knowledge base"]];
export const principles = [
  { icon: Workflow, title: "Your department.\nYour way of working.", lead: "The right tools for the work at hand.", copy: "Branding requests are different from a design brief. Media production is different from a content update. Nerve gives each department its own workflows inside one connected platform." },
  { icon: ShieldCheck, title: "The right access.\nThe right context.", lead: "Access follows your role.", copy: "Your administrator grants department access, roles and capabilities. Nerve uses those permissions to determine the tools and records available to each person." },
  { icon: Layers3, title: "Less switching.\nMore continuity.", lead: "Keep the information with the work.", copy: "Daily reporting, projects, approvals and shared knowledge belong close together. Bring them into your department’s workspace, so the next person can pick up the thread." },
];
