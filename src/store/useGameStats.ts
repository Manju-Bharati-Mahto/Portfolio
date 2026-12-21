import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { gameIds, type GameId } from "@/config/games";

export interface Stats {
  played: number;
  won: number;
  /** Best winning score or time, where the game has one */
  best: number | null;
}

interface GameStats {
  games: Partial<Record<GameId, Stats>>;
  record: (game: GameId, won: boolean, score?: number, lowerIsBetter?: boolean) => void;
  reset: (game: GameId) => void;
}

const isCount = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;

/** Same rule as the system settings: saved data is checked before it is trusted. */
function sanitize(saved: unknown): GameStats["games"] {
  const games = (saved as { games?: Record<string, Partial<Stats> | null> } | null)?.games;
  if (!games || typeof games !== "object") return {};
  return Object.fromEntries(
    gameIds.flatMap((id) => {
      const s = games[id];
      return s && isCount(s.played) && isCount(s.won) && s.won <= s.played ? [[id, { played: s.played, won: s.won, best: isCount(s.best) ? s.best : null }]] : [];
    }),
  );
}

export const useGameStats = create<GameStats>()(
  persist(
    (set) => ({
      games: {},
      record: (game, won, score, lowerIsBetter = false) =>
        set((s) => {
          const old = s.games[game] ?? { played: 0, won: 0, best: null };
          const best = !won || score === undefined ? old.best : old.best === null ? score : lowerIsBetter ? Math.min(old.best, score) : Math.max(old.best, score);
          return { games: { ...s.games, [game]: { played: old.played + 1, won: old.won + (won ? 1 : 0), best } } };
        }),
      reset: (game) => set((s) => ({ games: { ...s.games, [game]: undefined } })),
    }),
    {
      name: "win7-portfolio-games",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ games }) => ({ games }),
      merge: (saved, current) => ({ ...current, games: sanitize(saved) }),
    },
  ),
);
