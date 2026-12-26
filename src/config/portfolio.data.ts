/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  EVERYTHING PERSONAL LIVES IN THIS FILE.
 *  Leave a url as "" until you have it. Empty lists show an empty folder.
 *  Images go in /public (e.g. public/me.jpg) and are referenced as "/me.jpg".
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { DemoId } from "./demos";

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
  /** Leave a link as "" and its button is not shown. */
  liveUrl: string;
  codeUrl: string;
  /** Extra links, such as app stores */
  links?: { label: string; url: string }[];
  /** A working demo in the desktop's browser. Logins are in demos.ts. */
  demo?: DemoId;
  /** Optional screenshot in /public */
  image?: string;
  /** The short version, shown in a notification whenever the project is clicked or opened. */
  brief: ProjectBrief;
}

export interface ProjectBrief {
  /** One sentence: what I did on it */
  did: string;
  /** Two to four results or features worth knowing */
  highlights: string[];
  /** The technical vocabulary, shown as tags */
  tech: string[];
}

export interface Credential {
  title: string;
  detail: string;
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

export interface Photo {
  /** A file in /public, e.g. "/photos/me-1.jpg" */
  src: string;
  /** Shown under the photo, and read out to screen readers */
  caption: string;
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
  name: "Manju Bharati Mahto",
  role: "Forward Deployed Engineer Intern",
  location: "Vadodara, Gujarat, India",
  /** Optional photo in /public. Empty shows a classic user tile. */
  avatar: "",
  email: "manjubharatimahto@gmail.com",
  /** Your live address, e.g. "https://yourname.com". Empty uses the Vercel URL. */
  siteUrl: "",
  /** Used in search results and link previews */
  seoDescription: "Manju Bharati Mahto is a Forward Deployed Engineer Intern at Parul University. Her projects include Nerve, Nerve Signal and the Curo carpooling app.",

  socials: [
    { id: "github", label: "GitHub", handle: "Manju-Bharati-Mahto", url: "https://github.com/Manju-Bharati-Mahto" },
    { id: "linkedin", label: "LinkedIn", handle: "manju-bharati-mahto", url: "https://www.linkedin.com/in/manju-bharati-mahto" },
  ] as Social[],

  /* ── About_Me.txt (Notepad) ──────────────────────────────────────────── */
  about: `Hi, I’m Manju Bharati Mahto. I’m 21, I’m from Jharkhand, and I grew up in Kolkata.

My mom has called me “Thethar” since I was little. She still does.

In my part of Jharkhand, Thethar is the local name for Ipomoea carnea. Mom used to say that no matter how many times you cut it down or burn it, it grows back. Even a broken stem tossed onto dry ground can take root again with a little moisture.

That’s what she sees in me. I’m quick to make up my mind, and once I do, I’ll keep trying, even if it takes me a while to figure out how.

Like a lot of Indian kids, I chose science after my Class 10 boards. I prepared for the JEE, didn’t clear it, and went on to study Computer Science and Engineering at Parul University, a private university. I picked AI and machine learning as my specialization for a pretty simple reason. I was fascinated by the idea that a computer could learn from examples.

When I heard that our college internship cell gave students a chance to work on campus alongside their studies, I signed up. I wanted to find out what it felt like to build something people would actually use.

I’m currently a Forward Deployed Engineer Intern at Parul University, where I build tools for students and staff alongside my studies. One of them is Nerve, an AI assistant that helps staff find answers in university documents. Another is Curo, a carpooling app for our campus.

You can try my projects in Internet Explorer right here on this desktop, or open my résumé for the longer version.

Outside of work, I love sci-fi, survival movies, and the occasional suspense thriller from Tollywood or Hollywood. I’m also a big reader. A Thousand Splendid Suns by Khaled Hosseini is one of my favorites. When I’m in the mood for a thriller, two of my picks are The Silent Patient by Alex Michaelides and Verity by Colleen Hoover.

One of my favorite things about exploring a new place is getting to know the plants that grow there. I like finding out what people call them and what those names mean to them.

There’s something peaceful about the way things grow in nature. A plant doesn’t look at the one beside it and wonder if it’s falling behind or if it should be growing into something else. I like to think I can give myself that same freedom.

And if you ask me what I’d call myself, I’d say “Thethar.” With pride.`,

  /* ── My Projects (Explorer) ──────────────────────────────────────────── */
  projects: [
    {
      id: "nerve",
      demo: "nerve",
      name: "Nerve",
      tagline: "The operations platform and AI assistant for Parul University's departments",
      description:
        "One place for many departments to run their work, with an assistant that answers from the university's own documents.\n\nThe assistant is a Python RAG pipeline built on sentence-transformers. It runs on an in-house hybrid server and signs people in through the university's mail system. Answers take 1.5 to 3 seconds, with 80 to 95% keyword-matching accuracy.\n\nIt serves more than 150 active users and builds peer-rated KRA reports every month. Manual reporting time fell to 20% of what it was, and productivity rose by 50%.",
      stack: ["Python", "RAG", "sentence-transformers", "SMTP sign-in"],
      year: "",
      role: "Built the platform and the assistant, and led the rollout",
      brief: {
        did: "I built the platform and its AI assistant end to end, and led the rollout across departments.",
        highlights: [
          "Role-based workspaces for branding, design, media, content and outreach, with peer-rated monthly KRA reports",
          "An AI assistant over the university's own documents: a Python RAG pipeline that answers in 1.5 to 3 seconds",
          "150+ active users; manual reporting time cut to 20% and productivity up 50%",
        ],
        tech: ["React", "TypeScript", "Vite", "Node.js", "Express", "PostgreSQL", "RBAC", "OTP sign-in over SMTP", "Python", "RAG", "sentence-transformers", "LLM tool calling", "MCP + OAuth", "Docker Compose", "Nginx", "Playwright", "Vitest"],
      },
      liveUrl: "https://nerve.paruluniversity.ac.in",
      codeUrl: "",
    },
    {
      id: "nerveseo",
      demo: "nerveseo",
      name: "Nerve Signal",
      tagline: "SEO management and optimization, with CXM automation",
      description:
        "SEO management and optimization in one half: keywords, audits, links and rankings. Customer experience management (CXM) in the other: an inbox, automations, publishing and reports.\n\nIt tracks what people say about the brand, and how they feel about it, across 23 channels in one place. Several language models check each claim against one another before it is trusted.\n\nThe first reply on social media now takes under 3 hours. The team handles 200 to 250 relevant responses a month, including admission enquiries.",
      stack: ["SEO", "CXM automation", "Multi-LLM verification", "Sentiment tracking"],
      year: "",
      role: "Developer",
      brief: {
        did: "I'm a developer on a two-in-one platform: an SEO suite and a customer-experience (CXM) workspace sharing one codebase and database.",
        highlights: [
          "About 40 SEO tools: keyword research, backlinks, site audits with a live crawler, rank tracking and visibility in AI answer engines",
          "One inbox for 23 channels, with sentiment and intent scoring and CXM automations",
          "A four-role multi-agent LLM pipeline that cross-checks every claim, with failover across five AI providers",
          "First social reply now under 3 hours; 200 to 250 relevant responses handled a month",
        ],
        tech: ["Next.js 16", "React 19", "TypeScript", "PostgreSQL", "Multi-agent LLMs", "Claude, GPT and Gemini APIs", "Sarvam AI", "Web crawling", "Sentiment analysis", "IMAP mail ingest", "Zod", "Playwright", "Docker", "Caddy", "Google Compute Engine"],
      },
      liveUrl: "",
      codeUrl: "",
    },
    {
      id: "curo",
      demo: "curo",
      name: "Curo",
      tagline: "Carpooling for Parul University's students and staff",
      description:
        "A mobile app for the 10,000 to 12,000 students and staff who travel to campus every day. It is on Google Play and the App Store.\n\nMaps use flutter_map with tiles cached on the phone, so the app stays light where the campus signal is weak.",
      stack: ["Flutter", "flutter_map", "Google Cloud Firestore", "Firebase"],
      year: "",
      role: "Developer",
      brief: {
        did: "I'm a developer on the university's carpooling app, which is on Google Play and the App Store.",
        highlights: [
          "Ride matching by route overlap, time window and pickup distance, suggesting a common pickup point when a rider is just off route",
          "Live trip tracking from the driver's GPS, on cached OpenStreetMap tiles that stay light on a weak campus signal",
          "Push notifications sent by a Firestore-triggered Cloud Function, and sign-in restricted to the university's Google domain",
          "Built for the 10,000 to 12,000 people who travel to campus every day",
        ],
        tech: ["Flutter", "Dart", "Riverpod", "go_router", "Firebase Auth", "Cloud Firestore", "Cloud Functions", "Firebase Cloud Messaging", "flutter_map", "OpenStreetMap", "OSRM routing", "Offline-first", "Android", "iOS"],
      },
      liveUrl: "",
      codeUrl: "",
      links: [{ label: "Google Play", url: "https://play.google.com/store/apps/details?id=com.parul.commute.pu_commute" }],
    },
    {
      id: "nextgoa",
      name: "NextGoa",
      tagline: "The official website of Parul University's Goa campus",
      description: "The official frontend, shipped in a two-week sprint with automatic preview deployments on Vercel.\n\nOn mobile it scores 100 for SEO and 93 for accessibility in Lighthouse.",
      stack: ["Next.js App Router", "TypeScript", "Tailwind CSS", "Vercel"],
      year: "",
      role: "Frontend developer",
      brief: {
        did: "I built the frontend of the Goa campus's official website.",
        highlights: [
          "Shipped in a two-week sprint, with an automatic preview deployment for every change",
          "Lighthouse on mobile: 100 for SEO and 93 for accessibility",
        ],
        tech: ["Next.js App Router", "TypeScript", "Tailwind CSS", "Vercel", "Preview deployments", "Technical SEO", "Web accessibility", "Lighthouse"],
      },
      liveUrl: "https://goa.paruluniversity.ac.in",
      codeUrl: "",
    },
    {
      id: "thrivex",
      name: "ThriveX",
      tagline: "Turns startup documents into profiles investors can read",
      description: "Document pipelines that take in a startup's files through Azure Blob Storage, then use Azure OpenAI to pull out its traction numbers and arrange them into a structured investor profile.",
      stack: ["Azure Blob Storage", "Azure OpenAI"],
      year: "",
      role: "Technical Developer",
      brief: {
        did: "I built the document pipelines that turn a startup's files into a profile investors can read.",
        highlights: [
          "Startups' files come in through Azure Blob Storage",
          "Azure OpenAI pulls out the traction numbers and arranges them into a structured investor profile",
        ],
        tech: ["Azure Blob Storage", "Azure OpenAI", "LLM data extraction", "Document pipelines", "Structured data"],
      },
      liveUrl: "https://thrivex.live",
      codeUrl: "",
    },
    {
      id: "finclusion",
      demo: "finclusion",
      name: "Finclusion",
      tagline: "A financial inclusion web app",
      description: "A financial inclusion web application backed by a Supabase database and deployed on GitHub Pages. The code is open.",
      stack: ["Supabase", "GitHub Pages"],
      year: "",
      role: "Developer",
      brief: {
        did: "I built a personal finance web app and published its code openly.",
        highlights: [
          "Income and expense tracking, budgets, categories, bill reminders and spending charts",
          "Supabase Postgres with row-level security, sign-in and real-time updates",
          "Deployed to GitHub Pages by a GitHub Actions workflow",
        ],
        tech: ["React", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL", "Row Level Security", "Recharts", "Chart.js", "Framer Motion", "GitHub Actions", "GitHub Pages"],
      },
      liveUrl: "https://manju-bharati-mahto.github.io/FINCLUSION/",
      codeUrl: "https://github.com/Manju-Bharati-Mahto/FINCLUSION",
    },
    {
      id: "pid",
      name: "Parul Institute of Design",
      tagline: "A 30-page website that installs as one WordPress plugin",
      description: "The institute's whole site, 30 pages, built as a single custom WordPress plugin with Secure Custom Fields. It comes with its site architecture and installation guide written up.",
      stack: ["WordPress", "Secure Custom Fields"],
      year: "",
      role: "Developer",
      brief: {
        did: "I built the institute's whole 30-page website as one custom WordPress plugin.",
        highlights: [
          "All 30 pages install in a single step, as one plugin",
          "Content stays editable through Secure Custom Fields",
          "Delivered with the site architecture and installation guide written up",
        ],
        tech: ["WordPress", "PHP", "Custom plugin development", "Secure Custom Fields", "Site architecture"],
      },
      liveUrl: "",
      codeUrl: "",
    },
  ] as Project[],

  /* ── System (Control Panel) ──────────────────────────────────────────── */
  skills: [
    { label: "Languages", items: ["Python", "C", "TypeScript", "JavaScript", "Java", "HTML", "CSS"] },
    { label: "Web and mobile", items: ["Next.js (App Router)", "Tailwind CSS", "Flutter", "WordPress"] },
    { label: "AI and ML", items: ["RAG pipelines", "sentence-transformers", "Azure OpenAI", "Multi-LLM verification", "Vertex AI", "Gemini API"] },
    { label: "Cloud and data", items: ["Cloud Firestore", "Firebase", "Supabase", "Azure Blob Storage", "GitHub Actions", "Vercel"] },
  ] as SkillGroup[],

  /* ── Experience Index (your personality, rated like a PC) ──────────────
   *  Each line is backed by something in the resume. The scores are for fun. */
  traits: [
    { name: "Shipping", detail: "Took the Goa campus website from start to launch in two weeks", score: 7.9 },
    { name: "Teamwork", detail: "Led Nerve's rollout across departments: calls, onboarding and feedback", score: 7.8 },
    { name: "Curiosity", detail: "Seven hackathons and developer communities, and counting", score: 7.7 },
    { name: "Range", detail: "AI pipelines, websites, a mobile app and a WordPress plugin", score: 7.6 },
    { name: "Mentoring", detail: "Guided a journalism intern through priorities and deadlines", score: 7.4 },
  ] as Trait[],

  /* ── My Journey (Windows Update history), newest first ─────────────────
   *  Add dates when you have them. */
  journey: [
    { date: "Present", title: "Forward Deployed Engineer Intern", place: "Parul University", kind: "Work", detail: "Designs, builds and deploys AI, web and mobile platforms for university departments. Led the rollout of Nerve Signal and mentored a journalism intern. Coordinates work with Locobuzz across 16 main social media accounts and department pages." },
    { date: "", title: "Technical Developer", place: "ThriveX", kind: "Work", detail: "Built document pipelines with Azure Blob Storage and Azure OpenAI that turn a startup's traction numbers into structured investor profiles." },
    { date: "2025", title: "Google India Girl Hackathon", place: "Software engineering track", kind: "Award", detail: "Took part in the SWE track of the 2025 edition." },
    { date: "2025", title: "1Pixel National Designathon", place: "IIIT Delhi", kind: "Award", detail: "Took part in the national design competition at IIIT Delhi." },
    { date: "", title: "Launchpad SaaS Hackathon", place: "Upstox x Unstop, Mumbai", kind: "Award", detail: "Took part in the SaaS hackathon run by Upstox and Unstop in Mumbai." },
    { date: "", title: "GDG Solution Challenge and Odoo x Parul University Hackathon", place: "Vadodara", kind: "Award", detail: "Took part in both, and in the GDG Baroda and GDG Cloud Kolkata communities." },
    { date: "", title: "B.Tech in Computer Science & Engineering", place: "Parul University", kind: "Education", detail: "Now in the 6th semester. Coursework includes Data Structures, Operating Systems, Design & Analysis of Algorithms, Artificial Intelligence, Probability, Statistics & Numerical Methods, and Enterprise Programming with Java." },
  ] as Milestone[],

  certifications: [
    { title: "IT Specialist (HTML & CSS)", detail: "Certiport" },
    { title: "Google Cloud Gen AI Exchange Program", detail: "Badges in Vertex AI, the Gemini API and Multimodal RAG" },
  ] as Credential[],

  /* ── Media (Pictures library) ──────────────────────────────────────── */
  /** Photos of me, opened from "Me" in the Media folder. Put the files in public/photos/. */
  photosOfMe: [
    // { src: "/photos/me-1.jpg", caption: "At the Google India Girl Hackathon, 2025" },
  ] as Photo[],

  /**
   * The Books folder's live list: public/books/books.json read straight from GitHub, so an
   * edit there reaches every visitor within about five minutes. Empty uses the site's own copy.
   */
  booksSource: "https://raw.githubusercontent.com/Manju-Bharati-Mahto/Portfolio/main/public/",

  hobbies: [
    { id: "hackathons", name: "Hackathons", blurb: "Google India Girl Hackathon 2025, GDG Solution Challenge, Launchpad SaaS Hackathon in Mumbai, 1Pixel National Designathon at IIIT Delhi, and Odoo x Parul University." },
    { id: "communities", name: "Developer Communities", blurb: "GDG Baroda and GDG Cloud Kolkata." },
    { id: "me", name: "Me", blurb: "Photos of me." },
    { id: "university-team", name: "Parul University Team", blurb: "As a Forward Deployed Engineer Intern at Parul University, I work with the team on tools for students and staff, including Nerve and Curo." },
    { id: "certifications", name: "Certifications", blurb: "My certifications and Google Cloud badges." },
    { id: "books", name: "Books", blurb: "What I've read, what I'm reading and what's next." },
  ] as Hobby[],

  /* ── My Content (Media Player) ───────────────────────────────────────── */
  contentIntro: "Videos and posts will play here.",
  channels: [
    // { id: "youtube", platform: "YouTube", handle: "@channel", url: "https://www.youtube.com/@channel" },
  ] as Channel[],
  content: [
    // { id: "v1", title: "Title", channel: "youtube", format: "Video", date: "Jan 2026", url: "", youtubeId: "" },
  ] as ContentPiece[],

  /** Plays in Media Player's Music tab. Paste a Spotify or YouTube playlist link here. */
  playlistUrl: "",

  /* ── Sticky note on the desktop ──────────────────────────────────────
   *  The words "music app" become a link to Media Player's Music tab. */
  desktopNote: {
    title: "Hey, one more thing",
    lines: [
      "There's more to me than just my job title and the work I do for a living.",
      "I read books, watch sci-fi movies, and listen to all genres of music and judge them with my brain cell.",
      "You can find my playlist in the music app on this desktop.",
      "I also call myself resilient and a pragmatic questioner.",
    ],
  },

  /* ── What's Next (Sticky Notes) ──────────────────────────────────────── */
  goals: [
    { heading: "Right now", color: "yellow", lines: ["Building platforms at Parul University", "6th semester of my B.Tech in CSE"] },
    { heading: "Coming to this desktop", color: "blue", lines: ["Photos in Media", "Videos in My Content"] },
  ] as GoalNote[],

  /* ── Resume.pdf ──────────────────────────────────────────────────────── */
  resume: {
    /** The file behind the Download button. */
    pdfUrl: "/resume.pdf",
    summary: "Computer Science student and Forward Deployed Engineer Intern at Parul University. I build AI, web and mobile tools and help teams adopt them.",
  },

  /* ── Recycle Bin (just for fun, edit freely) ─────────────────────────── */
  recycleBin: [
    { id: "r1", name: "final_v2_FINAL_really-final.psd", note: "It was not final." },
    { id: "r2", name: "node_modules", note: "Heavier than everything else on this desktop." },
    { id: "r3", name: "New Folder (14)", note: "Nobody remembers." },
    { id: "r4", name: "todo_2014.txt", note: "Item 1: make a portfolio." },
  ],
};
