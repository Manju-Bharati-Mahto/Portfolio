import { portfolio } from "./portfolio.data.ts";

/**
 * The first-visit tour, written for someone with two minutes, such as a recruiter.
 * Each step opens one thing; the order answers, in turn: what have you built,
 * can I see it working, what else have you done, why this desktop, and what next.
 */
export type TourStepId = "projects" | "demo" | "media" | "why" | "finish";

export interface TourStep {
  id: TourStepId;
  title: string;
  body: string;
}

// Read when needed rather than once, since the content can change while the page is open.
const lead = () => portfolio.projects.find((p) => p.demo) ?? portfolio.projects[0];
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** The balloon that offers the tour. */
export const tourWelcome = () => ({
  title: `Welcome! I'm ${portfolio.name.split(" ")[0]}.`,
  body: `${portfolio.role}. I build software that real teams use every day. Have two minutes? I'll show you around.`,
});

export const TOUR_LENGTH = 5;

export function tourSteps(): TourStep[] {
  const demo = lead();
  const others = portfolio.projects.filter((p) => p.demo && p.id !== demo?.id).map((p) => p.name);
  return [
  {
    id: "projects",
    title: "What I've built",
    body: `${portfolio.projects.length} projects, from the platforms my university's departments run on to public websites and tools for startups. Open any one to see what it does, what it's built with and what I did.`,
  },
  {
    id: "demo",
    title: `Try ${demo?.name ?? "my work"}, live`,
    body: `This is ${demo?.name ?? "my work"} running right here, with invented data. Pick a demo login, sign in and look around.${others.length ? ` ${list(others)} work the same way.` : ""}`,
  },
  {
    id: "media",
    title: "Beyond the day job",
    body: "Hackathons, developer communities, the team I work with and my certifications.",
  },
  {
    id: "why",
    title: "Why Windows 7?",
    body: "Because it's where it all started for me. Here's the short story.",
  },
  {
    id: "finish",
    title: "That's me in two minutes",
    body: "My résumé and a way to reach me are just below. When you're done, Shut down is at the bottom of the Start menu.",
  },
  ];
}

/** Set once the tour has been offered, so it greets each visitor only once. */
export const TOUR_KEY = "win7-portfolio-tour";

/** The project whose live demo the tour opens. */
export const tourDemo = () => lead()?.demo;
