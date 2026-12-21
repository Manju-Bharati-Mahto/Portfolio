import type { Project } from "./nerveseo-projects.ts";

export type StoredItem = { keyword: string; addedFrom: string; addedAt: string; metricsAt: string };
export type StoredList = { id: string; name: string; db: string; created_at: string; updated_at: string; items: StoredItem[] };
export type Favorite = { id: string; topic: string; db: string; kind: string; text: string; subtopic: string; createdAt: string };

/** Everything the keywords pages remember. Both belong to the person, not to a project. */
export interface KeywordsData {
  lists: StoredList[];
  favorites: Favorite[];
}

const daysAgo = (n: number, hour = 9) => {
  const d = new Date(Date.now() - n * 86_400_000);
  d.setUTCHours(Math.min(hour, n === 0 ? d.getUTCHours() : 23), (n * 17 + hour * 7) % 60, 0, 0);
  return d.toISOString();
};

const MBA = "mba admission, mba admission 2026, mba admission process, mba admission last date, mba eligibility, mba eligibility criteria, mba eligibility marks, mba entrance exam, mba entrance exam syllabus, mba entrance exam dates, mba fees, mba fees in pune, mba fees structure, mba fees per year, mba colleges in pune, top mba colleges, mba colleges in maharashtra, best mba colleges in pune, mba colleges with low fees, mba finance, mba finance salary, mba marketing, mba marketing scope, mba business analytics, mba hr, mba hr salary, mba salary, mba salary per month, mba scope, mba scholarship, mba scholarship for women, online mba, online mba fees, executive mba, executive mba in pune, is mba worth it, mba placements, mba vs pgdm";
const BTECH = "b tech fees, b tech fees per year, b tech computer science fees, b tech placements, b tech computer science placements, b tech highest package, b tech colleges in pune, best b tech colleges in pune, private b tech colleges, b tech lateral entry, b tech lateral entry admission, b tech eligibility, b tech eligibility marks, b tech computer science, b tech artificial intelligence, b tech data science, b tech mechanical engineering, b tech civil engineering, b tech scholarship, b tech hostel fees, b tech syllabus, b tech admission 2026, b tech direct admission, b tech admission last date";
const ONLINE = "online courses with certificate, free online courses, online degree courses, online bba, online bba fees, online bca, online bca fees, online mba, online degree valid, online degree admission, online courses after 12th, data science course online, digital marketing course online, data science course fees, digital marketing course fees, online courses for working professionals";
const PLANNER = "project planner app, free project planner, team calendar app, shared team calendar, project timeline template, gantt chart software, free gantt chart software, task list app, best task list app, kanban board software, work schedule template, resource planning software";

const list = (id: string, name: string, db: string, words: string, from: string, created: number, updated: number): StoredList => {
  const all = words.split(", ");
  return {
    id,
    name,
    db,
    created_at: daysAgo(created, 8),
    updated_at: daysAgo(updated, 10),
    // The first two thirds came from the tool, the rest was typed in later.
    items: all.map((keyword, i) => {
      const at = i < (all.length * 2) / 3 ? daysAgo(created, 8) : daysAgo(updated, 10);
      return { keyword, addedFrom: i < (all.length * 2) / 3 ? from : "manual", addedAt: at, metricsAt: at };
    }),
  };
};
const favorite = (id: string, topic: string, kind: string, text: string, subtopic: string, days: number): Favorite => ({ id, topic, db: "IN", kind, text, subtopic, createdAt: daysAgo(days, 11) });

export function seedKeywords(projects: Project[]): KeywordsData {
  const has = (id: string) => projects.some((p) => p.id === id);
  return {
    lists: [
      ...(has("riverside")
        ? [list("kl-mba", "MBA admissions 2026", "IN", MBA, "keyword-magic-tool", 34, 2), list("kl-btech", "B.Tech fees and placements", "IN", BTECH, "keyword-magic-tool", 21, 5)]
        : []),
      ...(has("online") ? [list("kl-online", "Online degrees", "IN", ONLINE, "keyword-overview", 12, 9)] : []),
      ...(has("planwise") ? [list("kl-planner", "Planner app ideas", "US", PLANNER, "keyword-gap", 4, 4)] : []),
    ],
    favorites: [
      favorite("kf-1", "mba", "subtopic", "Scholarship", "Scholarship", 3),
      favorite("kf-2", "mba", "question", "Which mba scholarship is best?", "Scholarship", 3),
      favorite("kf-3", "b tech", "headline", "How to Choose B Tech Colleges: 9 Expert Tips", "Colleges", 8),
    ],
  };
}
