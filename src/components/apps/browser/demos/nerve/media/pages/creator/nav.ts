/** The Creator Network's own menu, as its managers see it. Each key is also its page under /media/creator. */
export const creatorNav = [
  { group: "Creator Management", items: [
    { key: "overview", label: "Overview", icon: "grid" }, { key: "creators", label: "Creators", icon: "users" }, { key: "teams", label: "Teams", icon: "layers" },
    { key: "events", label: "Events", icon: "calendar" }, { key: "tasks", label: "Tasks", icon: "board" }, { key: "review", label: "Review", icon: "check" },
  ] },
  { group: "Money & Standing", items: [{ key: "points", label: "Points", icon: "zap" }, { key: "payouts", label: "Payouts", icon: "file" }, { key: "recognition", label: "Recognition", icon: "star" }] },
  { group: "Insights", items: [{ key: "analytics", label: "Analytics", icon: "chart" }, { key: "assistant", label: "Assistant", icon: "sparkles" }] },
];
export const currentCreatorPage = (path: string) => {
  const items = creatorNav.flatMap((g) => g.items), key = path.split("?")[0].split("/")[3];
  return items.find((i) => i.key === key) ?? items[0];
};
