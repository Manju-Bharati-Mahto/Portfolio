/** Team colours. Class names are written out in full so the build keeps them. */
interface TeamColor { bg: string; bgRound: string; text: string; headerBg: string }
export const TEAM_COLOR_MAP: Record<string, TeamColor> = {
  pink: { bg: "bg-pink-50", bgRound: "bg-pink-100", text: "text-pink-600", headerBg: "bg-pink-50" },
  blue: { bg: "bg-blue-50", bgRound: "bg-blue-100", text: "text-blue-600", headerBg: "bg-blue-50" },
  violet: { bg: "bg-violet-50", bgRound: "bg-violet-100", text: "text-violet-600", headerBg: "bg-violet-50" },
  amber: { bg: "bg-amber-50", bgRound: "bg-amber-100", text: "text-amber-600", headerBg: "bg-amber-50" },
  rose: { bg: "bg-rose-50", bgRound: "bg-rose-100", text: "text-rose-600", headerBg: "bg-rose-50" },
  emerald: { bg: "bg-emerald-50", bgRound: "bg-emerald-100", text: "text-emerald-600", headerBg: "bg-emerald-50" },
  orange: { bg: "bg-orange-50", bgRound: "bg-orange-100", text: "text-orange-600", headerBg: "bg-orange-50" },
  cyan: { bg: "bg-cyan-50", bgRound: "bg-cyan-100", text: "text-cyan-600", headerBg: "bg-cyan-50" },
};
export const FALLBACK_COLOR = TEAM_COLOR_MAP.violet;
