/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  EVERYTHING PERSONAL LIVES IN THIS FILE.
 *  Replace anything in [square brackets]. Leave a url as "" until you have it:
 *  the site shows a Windows error dialog instead of a dead link.
 *  Images go in /public (e.g. public/me.jpg) and are referenced as "/me.jpg".
 * ─────────────────────────────────────────────────────────────────────────────
 */

export interface Social {
  id: string;
  label: string;
  /** What people see, e.g. "@yourhandle" */
  handle: string;
  url: string;
}

export interface Project {
  id: string;
  name: string;
  /** One line, shown in the folder list */
  tagline: string;
  /** Longer story, shown when the project is opened */
  description: string;
  stack: string[];
  year: string;
  role: string;
  liveUrl: string;
  codeUrl: string;
  /** Optional screenshot in /public */
  image?: string;
}

export interface SkillGroup {
  label: string;
  items: string[];
}

export interface Trait {
  name: string;
  /** What it means in practice */
  detail: string;
  /** 1.0 to 7.9, the classic Windows Experience Index scale */
  score: number;
}

export interface Milestone {
  date: string;
  title: string;
  place: string;
  kind: "Work" | "Education" | "Award" | "Project" | "Life";
  detail: string;
}

export interface Hobby {
  id: string;
  name: string;
  blurb: string;
  /** Optional photo in /public */
  image?: string;
}

export interface Channel {
  id: string;
  platform: string;
  handle: string;
  url: string;
  /** Optional, e.g. "12K subscribers" */
  audience?: string;
}

export interface ContentPiece {
  id: string;
  title: string;
  /** Must match a channel id below */
  channel: string;
  format: string;
  date: string;
  url: string;
  /** The part after "watch?v=". If set, the video plays inside Media Player. */
  youtubeId?: string;
}

export interface GoalNote {
  heading: string;
  lines: string[];
  color: "yellow" | "blue" | "green" | "pink";
}

export const portfolio = {
  /* ── Who you are ─────────────────────────────────────────────────────── */
  name: "[Your Name]",
  role: "[Your role or tagline]",
  location: "[City, Country]",
  /** Optional photo in /public. Empty shows a classic user tile. */
  avatar: "",
  email: "",
  /** Used in the browser tab, search results and link previews */
  /** Your live address, e.g. "https://yourname.com". Empty uses the Vercel URL. */
  siteUrl: "",
  seoDescription: "Personal portfolio: projects, content, hobbies and what comes next.",

  socials: [
    { id: "github", label: "GitHub", handle: "[github username]", url: "" },
    { id: "linkedin", label: "LinkedIn", handle: "[linkedin name]", url: "" },
    { id: "instagram", label: "Instagram", handle: "[@handle]", url: "" },
    { id: "youtube", label: "YouTube", handle: "[@channel]", url: "" },
  ] as Social[],

  /* ── About_Me.txt (Notepad) ──────────────────────────────────────────── */
  about: `Hi, I'm [Your Name].

[One or two sentences: what you do and what you care about.]

HOW I GOT HERE
--------------
[Where you started, what pulled you in, the turn that mattered most.]

WHAT I'M LIKE
-------------
[How friends or teammates would describe you. A habit, a strong opinion, something you always do.]

RIGHT NOW
---------
[What you are working on this month.]

Come say hi: open Contact on the desktop.`,

  /* ── My Projects (Explorer) ──────────────────────────────────────────── */
  projects: [
    {
      id: "project-1",
      name: "[Project 1 Name]",
      tagline: "[One line on what it does and who it is for]",
      description: "[The problem, what you built, and what happened after it shipped.]",
      stack: ["[Tech]", "[Tech]", "[Tech]"],
      year: "[Year]",
      role: "[Your part in it]",
      liveUrl: "",
      codeUrl: "",
    },
    {
      id: "project-2",
      name: "[Project 2 Name]",
      tagline: "[One line on what it does and who it is for]",
      description: "[The problem, what you built, and what happened after it shipped.]",
      stack: ["[Tech]", "[Tech]"],
      year: "[Year]",
      role: "[Your part in it]",
      liveUrl: "",
      codeUrl: "",
    },
    {
      id: "project-3",
      name: "[Project 3 Name]",
      tagline: "[One line on what it does and who it is for]",
      description: "[The problem, what you built, and what happened after it shipped.]",
      stack: ["[Tech]", "[Tech]"],
      year: "[Year]",
      role: "[Your part in it]",
      liveUrl: "",
      codeUrl: "",
    },
  ] as Project[],

  /* ── System (Control Panel) ──────────────────────────────────────────── */
  skills: [
    { label: "Languages", items: ["[Language]", "[Language]"] },
    { label: "Frameworks", items: ["[Framework]", "[Framework]"] },
    { label: "Design and video", items: ["[Tool]", "[Tool]"] },
    { label: "Tools", items: ["[Tool]", "[Tool]"] },
  ] as SkillGroup[],

  /* ── Experience Index (your personality, rated like a PC) ────────────── */
  traits: [
    { name: "[Trait 1]", detail: "[How it shows up in real life]", score: 7.9 },
    { name: "[Trait 2]", detail: "[How it shows up in real life]", score: 7.4 },
    { name: "[Trait 3]", detail: "[How it shows up in real life]", score: 6.8 },
    { name: "[Trait 4]", detail: "[How it shows up in real life]", score: 5.9 },
    { name: "[Your honest weak spot]", detail: "[Own it, it makes the rest believable]", score: 3.2 },
  ] as Trait[],

  /* ── My Journey (Windows Update history), newest first ───────────────── */
  journey: [
    { date: "[Year]", title: "[What you do now]", place: "[Where]", kind: "Work", detail: "[What you are responsible for and what changed because of you.]" },
    { date: "[Year]", title: "[An earlier step]", place: "[Where]", kind: "Work", detail: "[What you learned or shipped.]" },
    { date: "[Year]", title: "[Something you are proud of]", place: "[Where]", kind: "Award", detail: "[Why it mattered.]" },
    { date: "[Year]", title: "[Degree or course]", place: "[Where]", kind: "Education", detail: "[Focus, clubs, anything worth a line.]" },
  ] as Milestone[],

  /* ── Hobbies (Pictures library) ──────────────────────────────────────── */
  hobbies: [
    { id: "hobby-1", name: "[Hobby 1]", blurb: "[Why you love it, or how it started]" },
    { id: "hobby-2", name: "[Hobby 2]", blurb: "[Why you love it, or how it started]" },
    { id: "hobby-3", name: "[Hobby 3]", blurb: "[Why you love it, or how it started]" },
    { id: "hobby-4", name: "[Hobby 4]", blurb: "[Why you love it, or how it started]" },
  ] as Hobby[],

  /* ── My Content (Media Player) ───────────────────────────────────────── */
  contentIntro: "[What you make, who it is for, and how often you post.]",
  channels: [
    { id: "youtube", platform: "YouTube", handle: "[@channel]", url: "" },
    { id: "instagram", platform: "Instagram", handle: "[@handle]", url: "" },
  ] as Channel[],
  content: [
    { id: "c1", title: "[Title of your best video]", channel: "youtube", format: "Video", date: "[Date]", url: "" },
    { id: "c2", title: "[Another video]", channel: "youtube", format: "Video", date: "[Date]", url: "" },
    { id: "c3", title: "[A reel people shared]", channel: "instagram", format: "Reel", date: "[Date]", url: "" },
    { id: "c4", title: "[A post you are proud of]", channel: "instagram", format: "Post", date: "[Date]", url: "" },
  ] as ContentPiece[],

  /* ── What's Next (Sticky Notes) ──────────────────────────────────────── */
  goals: [
    { heading: "This year", color: "yellow", lines: ["[A goal you are actively on]", "[Another one]"] },
    { heading: "Next few years", color: "blue", lines: ["[Where you want to be]", "[What you want to have built]"] },
    { heading: "Someday", color: "pink", lines: ["[The big one]"] },
  ] as GoalNote[],

  /* ── Resume.pdf ──────────────────────────────────────────────────────── */
  resume: {
    /** Put your file at public/resume.pdf and set this to "/resume.pdf".
     *  While empty, the viewer builds a resume page from the data above. */
    pdfUrl: "",
    summary: "[Two or three lines a recruiter should remember.]",
  },

  /* ── Recycle Bin (just for fun, edit freely) ─────────────────────────── */
  recycleBin: [
    { id: "r1", name: "final_v2_FINAL_really-final.psd", note: "It was not final." },
    { id: "r2", name: "node_modules", note: "Heavier than everything else on this desktop." },
    { id: "r3", name: "New Folder (14)", note: "Nobody remembers." },
    { id: "r4", name: "todo_2014.txt", note: "Item 1: make a portfolio." },
  ],
};
