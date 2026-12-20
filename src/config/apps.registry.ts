import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { IconName } from "@/components/os/Icons";

export type AppId =
  | "about"
  | "projects"
  | "project"
  | "journey"
  | "skills"
  | "personality"
  | "content"
  | "hobbies"
  | "goals"
  | "resume"
  | "contact"
  | "recycle"
  | "personalize"
  | "dialog";

export interface DialogSpec {
  kind: "error" | "question" | "info";
  heading: string;
  message: string;
  buttons: { label: string; action?: () => void }[];
}

/** All an app ever learns about the OS around it. */
export interface AppProps {
  windowId: string;
  /** e.g. which project to show */
  param?: string;
  dialog?: DialogSpec;
}

export interface AppDefinition {
  component: LazyExoticComponent<ComponentType<AppProps>>;
  /** Window title */
  title: string;
  /** Desktop and Start Menu label */
  label: string;
  /** Used by "Sort by type" */
  type: string;
  hint: string;
  icon: IconName;
  size: { w: number; h: number };
  resizable: boolean;
}

// Each app is its own chunk. Loading them lazily also keeps the shell free of any
// static import from an app, so neither side can break the other.
const load = {
  about: () => import("@/components/apps/AboutNotepad"),
  projects: () => import("@/components/apps/ProjectsExplorer"),
  project: () => import("@/components/apps/ProjectDetails"),
  journey: () => import("@/components/apps/JourneyUpdates"),
  skills: () => import("@/components/apps/SystemSpecs"),
  personality: () => import("@/components/apps/ExperienceIndex"),
  content: () => import("@/components/apps/MediaPlayer"),
  hobbies: () => import("@/components/apps/HobbiesPictures"),
  goals: () => import("@/components/apps/StickyGoals"),
  resume: () => import("@/components/apps/ResumeViewer"),
  contact: () => import("@/components/apps/ContactMail"),
  recycle: () => import("@/components/apps/RecycleBin"),
  personalize: () => import("@/components/apps/PersonalizeApp"),
  dialog: () => import("@/components/apps/DialogApp"),
} satisfies Record<AppId, () => Promise<{ default: ComponentType<AppProps> }>>;

/** Fetches every app while the boot animation plays, so windows open instantly. */
export function preloadApps() {
  for (const get of Object.values(load)) void get().catch(() => {});
}

export const apps: Record<AppId, AppDefinition> = {
  about: { component: lazy(load.about), title: "About_Me.txt - Notepad", label: "About_Me.txt", type: "Text Document", hint: "Who I am", icon: "notepad", size: { w: 620, h: 500 }, resizable: true },
  projects: { component: lazy(load.projects), title: "My Projects", label: "My Projects", type: "File folder", hint: "Things I've built", icon: "folder", size: { w: 860, h: 560 }, resizable: true },
  project: { component: lazy(load.project), title: "Project", label: "Project", type: "Project", hint: "", icon: "project", size: { w: 480, h: 560 }, resizable: true },
  journey: { component: lazy(load.journey), title: "My Journey - Windows Update", label: "My Journey", type: "Application", hint: "What I've done so far", icon: "update", size: { w: 800, h: 540 }, resizable: true },
  skills: { component: lazy(load.skills), title: "System", label: "My Skills", type: "Control Panel", hint: "Tools I work with", icon: "computer", size: { w: 820, h: 540 }, resizable: true },
  personality: { component: lazy(load.personality), title: "Experience Index", label: "My Personality", type: "Control Panel", hint: "Me, rated like a PC", icon: "index", size: { w: 800, h: 540 }, resizable: true },
  content: { component: lazy(load.content), title: "Windows Media Player", label: "My Content", type: "Application", hint: "Videos, reels and posts", icon: "media", size: { w: 900, h: 580 }, resizable: true },
  hobbies: { component: lazy(load.hobbies), title: "Hobbies", label: "Hobbies", type: "File folder", hint: "Life away from work", icon: "pictures", size: { w: 800, h: 520 }, resizable: true },
  goals: { component: lazy(load.goals), title: "What's Next - Sticky Notes", label: "What's Next", type: "Application", hint: "Where I'm headed", icon: "sticky", size: { w: 720, h: 360 }, resizable: true },
  resume: { component: lazy(load.resume), title: "Resume.pdf", label: "Resume.pdf", type: "PDF Document", hint: "The one-page version", icon: "pdf", size: { w: 780, h: 640 }, resizable: true },
  contact: { component: lazy(load.contact), title: "New Message - Windows Live Mail", label: "Contact", type: "Application", hint: "Write to me", icon: "mail", size: { w: 760, h: 520 }, resizable: true },
  recycle: { component: lazy(load.recycle), title: "Recycle Bin", label: "Recycle Bin", type: "System Folder", hint: "Best left alone", icon: "binFull", size: { w: 760, h: 460 }, resizable: true },
  personalize: { component: lazy(load.personalize), title: "Personalization", label: "Personalize", type: "Control Panel", hint: "Wallpaper and glass colour", icon: "personalize", size: { w: 780, h: 560 }, resizable: true },
  dialog: { component: lazy(load.dialog), title: "", label: "", type: "", hint: "", icon: "error", size: { w: 420, h: 190 }, resizable: false },
};

export const desktopApps: AppId[] = ["skills", "recycle", "about", "projects", "content", "journey", "hobbies", "personality", "goals", "resume", "contact"];

export const pinnedApps: AppId[] = ["projects", "content", "contact"];

/** Every app a visitor can launch, in Start Menu order. */
export const launchable: AppId[] = ["about", "projects", "content", "journey", "goals", "hobbies", "personality", "skills", "resume", "contact", "personalize", "recycle"];
