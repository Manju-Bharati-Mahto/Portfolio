import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { IconName } from "@/components/os/Icons";
import { gameIds, type GameId } from "./games";

export type AppId =
  | "calculator"
  | "notes"
  | "snipping"
  | "paint"
  | "about"
  | "portfolio"
  | "projects"
  | "project"
  | "journey"
  | "skills"
  | "personality"
  | "content"
  | "hobbies"
  | "photos"
  | "books"
  | "reader"
  | "editor"
  | "goals"
  | "resume"
  | "contact"
  | "recycle"
  | "personalize"
  | "browser"
  | "games"
  | GameId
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
  calculator: () => import("@/components/apps/Calculator"),
  notes: () => import("@/components/apps/Notes"),
  snipping: () => import("@/components/apps/Snipping"),
  paint: () => import("@/components/apps/Paint"),
  portfolio: () => import("@/components/apps/PortfolioNotepad"),
  about: () => import("@/components/apps/AboutNotepad"),
  projects: () => import("@/components/apps/ProjectsExplorer"),
  project: () => import("@/components/apps/ProjectDetails"),
  journey: () => import("@/components/apps/JourneyUpdates"),
  skills: () => import("@/components/apps/SystemSpecs"),
  personality: () => import("@/components/apps/ExperienceIndex"),
  content: () => import("@/components/apps/MediaPlayer"),
  hobbies: () => import("@/components/apps/HobbiesPictures"),
  photos: () => import("@/components/apps/PhotoViewer"),
  books: () => import("@/components/apps/BooksFolder"),
  reader: () => import("@/components/apps/BookReader"),
  editor: () => import("@/components/apps/ContentEditor"),
  goals: () => import("@/components/apps/StickyGoals"),
  resume: () => import("@/components/apps/ResumeViewer"),
  contact: () => import("@/components/apps/ContactMail"),
  recycle: () => import("@/components/apps/RecycleBin"),
  personalize: () => import("@/components/apps/PersonalizeApp"),
  browser: () => import("@/components/apps/BrowserApp"),
  games: () => import("@/components/apps/games/GamesExplorer"),
  solitaire: () => import("@/components/apps/games/Solitaire"),
  spider: () => import("@/components/apps/games/Spider"),
  freecell: () => import("@/components/apps/games/FreeCell"),
  hearts: () => import("@/components/apps/games/Hearts"),
  backgammon: () => import("@/components/apps/games/Backgammon"),
  checkers: () => import("@/components/apps/games/Checkers"),
  spades: () => import("@/components/apps/games/Spades"),
  minesweeper: () => import("@/components/apps/games/Minesweeper"),
  mahjong: () => import("@/components/apps/games/Mahjong"),
  chess: () => import("@/components/apps/games/Chess"),
  palace: () => import("@/components/apps/games/PurplePalace"),
  pingpong: () => import("@/components/apps/games/PingPong"),
  dialog: () => import("@/components/apps/DialogApp"),
} satisfies Record<AppId, () => Promise<{ default: ComponentType<AppProps> }>>;

const isGame = (id: string): id is GameId => (gameIds as readonly string[]).includes(id);

/** Fetches the apps while the boot animation plays, so windows open instantly. */
export function preloadApps() {
  for (const [id, get] of Object.entries(load)) if (!isGame(id)) void get().catch(() => {});
}

/** Games are fetched once someone opens the Games folder, so nobody else pays for them. */
export function preloadGames() {
  for (const id of gameIds) void load[id]().catch(() => {});
}

export const apps: Record<AppId, AppDefinition> = {
  calculator: { component: lazy(load.calculator), title: "Calculator", label: "Calculator", type: "Accessory", hint: "Standard calculator", icon: "calculator", size: { w: 310, h: 376 }, resizable: true },
  notes: { component: lazy(load.notes), title: "Sticky Notes", label: "Sticky Notes", type: "Accessory", hint: "Write notes on this device", icon: "sticky", size: { w: 350, h: 340 }, resizable: true },
  snipping: { component: lazy(load.snipping), title: "Snipping Tool", label: "Snipping Tool", type: "Accessory", hint: "Capture part of your screen", icon: "snipping", size: { w: 660, h: 480 }, resizable: true },
  paint: { component: lazy(load.paint), title: "Paint", label: "Paint", type: "Accessory", hint: "Draw and save pictures", icon: "paint", size: { w: 820, h: 620 }, resizable: true },
  portfolio: { component: lazy(load.portfolio), title: "portfolio.txt - Notepad", label: "portfolio.txt", type: "Text Document", hint: "Why I chose Windows 7", icon: "notepad", size: { w: 640, h: 530 }, resizable: true },
  about: { component: lazy(load.about), title: "About_Me.txt - Notepad", label: "About_Me.txt", type: "Text Document", hint: "Who I am", icon: "notepad", size: { w: 620, h: 500 }, resizable: true },
  projects: { component: lazy(load.projects), title: "My Projects", label: "My Projects", type: "File folder", hint: "Things I've built", icon: "folder", size: { w: 860, h: 560 }, resizable: true },
  project: { component: lazy(load.project), title: "Project", label: "Project", type: "Project", hint: "", icon: "project", size: { w: 480, h: 560 }, resizable: true },
  journey: { component: lazy(load.journey), title: "My Journey - Windows Update", label: "My Journey", type: "Application", hint: "What I've done so far", icon: "update", size: { w: 800, h: 540 }, resizable: true },
  skills: { component: lazy(load.skills), title: "System", label: "My Skills", type: "Control Panel", hint: "Tools I work with", icon: "computer", size: { w: 820, h: 540 }, resizable: true },
  personality: { component: lazy(load.personality), title: "Experience Index", label: "My Personality", type: "Control Panel", hint: "Me, rated like a PC", icon: "index", size: { w: 800, h: 540 }, resizable: true },
  content: { component: lazy(load.content), title: "Windows Media Player", label: "My Content", type: "Application", hint: "Videos, reels and posts", icon: "media", size: { w: 900, h: 580 }, resizable: true },
  hobbies: { component: lazy(load.hobbies), title: "Media", label: "Media", type: "File folder", hint: "My team, events, certifications and books", icon: "pictures", size: { w: 800, h: 520 }, resizable: true },
  photos: { component: lazy(load.photos), title: "Windows Photo Viewer", label: "Windows Photo Viewer", type: "Picture", hint: "Photos and their stories", icon: "pictures", size: { w: 900, h: 620 }, resizable: true },
  books: { component: lazy(load.books), title: "Books", label: "Books", type: "File folder", hint: "What I've read, what I'm reading, and what's next", icon: "folder", size: { w: 820, h: 560 }, resizable: true },
  editor: { component: lazy(load.editor), title: "Site Content - Control Panel", label: "Site Content", type: "Control Panel", hint: "Edit everything on the site", icon: "personalize", size: { w: 900, h: 640 }, resizable: true },
  reader: { component: lazy(load.reader), title: "Reader", label: "Reader", type: "Application", hint: "", icon: "pdf", size: { w: 860, h: 640 }, resizable: true },
  goals: { component: lazy(load.goals), title: "What's Next - Sticky Notes", label: "What's Next", type: "Application", hint: "Where I'm headed", icon: "sticky", size: { w: 920, h: 500 }, resizable: true },
  resume: { component: lazy(load.resume), title: "Resume.pdf", label: "Resume.pdf", type: "PDF Document", hint: "The short version of me", icon: "pdf", size: { w: 780, h: 640 }, resizable: true },
  contact: { component: lazy(load.contact), title: "New Message - Windows Live Mail", label: "Contact", type: "Application", hint: "Write to me", icon: "mail", size: { w: 760, h: 520 }, resizable: true },
  recycle: { component: lazy(load.recycle), title: "Recycle Bin", label: "Recycle Bin", type: "System Folder", hint: "Best left alone", icon: "binFull", size: { w: 760, h: 460 }, resizable: true },
  personalize: { component: lazy(load.personalize), title: "Personalization", label: "Personalize", type: "Control Panel", hint: "Wallpaper and glass colour", icon: "personalize", size: { w: 780, h: 560 }, resizable: true },
  browser: { component: lazy(load.browser), title: "Internet Explorer", label: "Internet Explorer", type: "Application", hint: "Try my projects right here", icon: "browser", size: { w: 1240, h: 800 }, resizable: true },
  games: { component: lazy(load.games), title: "Games", label: "Games", type: "File folder", hint: "Solitaire, Chess, Minesweeper…", icon: "games", size: { w: 900, h: 680 }, resizable: true },
  solitaire: { component: lazy(load.solitaire), title: "Solitaire", label: "Solitaire", type: "Game", hint: "Klondike, one or three cards", icon: "solitaire", size: { w: 860, h: 620 }, resizable: true },
  spider: { component: lazy(load.spider), title: "Spider Solitaire", label: "Spider Solitaire", type: "Game", hint: "Ten columns, two decks", icon: "spider", size: { w: 940, h: 640 }, resizable: true },
  freecell: { component: lazy(load.freecell), title: "FreeCell", label: "FreeCell", type: "Game", hint: "Every card in the open", icon: "freecell", size: { w: 900, h: 640 }, resizable: true },
  hearts: { component: lazy(load.hearts), title: "Hearts", label: "Hearts", type: "Game", hint: "Dodge the Queen of Spades", icon: "hearts", size: { w: 860, h: 620 }, resizable: true },
  backgammon: { component: lazy(load.backgammon), title: "Backgammon", label: "Backgammon", type: "Game", hint: "Race fifteen men home", icon: "backgammon", size: { w: 860, h: 640 }, resizable: true },
  checkers: { component: lazy(load.checkers), title: "Checkers", label: "Checkers", type: "Game", hint: "Jump if you can", icon: "checkers", size: { w: 720, h: 660 }, resizable: true },
  spades: { component: lazy(load.spades), title: "Spades", label: "Spades", type: "Game", hint: "Bid, then make it", icon: "spades", size: { w: 860, h: 620 }, resizable: true },
  minesweeper: { component: lazy(load.minesweeper), title: "Minesweeper", label: "Minesweeper", type: "Game", hint: "Mind your step", icon: "minesweeper", size: { w: 560, h: 580 }, resizable: true },
  mahjong: { component: lazy(load.mahjong), title: "Mahjong", label: "Mahjong", type: "Game", hint: "Match pairs, clear the turtle", icon: "mahjong", size: { w: 960, h: 640 }, resizable: true },
  chess: { component: lazy(load.chess), title: "Chess", label: "Chess", type: "Game", hint: "Play against the computer", icon: "chess", size: { w: 800, h: 660 }, resizable: true },
  palace: { component: lazy(load.palace), title: "Purble Place", label: "Purble Place", type: "Game", hint: "Pairs, cakes and dress-up", icon: "palace", size: { w: 900, h: 680 }, resizable: true },
  pingpong: { component: lazy(load.pingpong), title: "Ping Pong", label: "Ping Pong", type: "Game", hint: "First to eleven", icon: "pingpong", size: { w: 820, h: 580 }, resizable: true },
  dialog: { component: lazy(load.dialog), title: "", label: "", type: "", hint: "", icon: "error", size: { w: 420, h: 190 }, resizable: false },
};

export const desktopApps: AppId[] = ["skills", "recycle", "browser", "about", "portfolio", "projects", "content", "journey", "hobbies", "personality", "goals", "resume", "contact", "games"];

export const pinnedApps: AppId[] = ["browser", "projects", "content", "contact"];

/** Every app a visitor can launch, in Start Menu order. */
export const launchable: AppId[] = ["calculator", "notes", "snipping", "paint", "about", "portfolio", "projects", "browser", "content", "journey", "goals", "hobbies", "books", "personality", "skills", "resume", "contact", "personalize", "recycle", "games", ...gameIds];
