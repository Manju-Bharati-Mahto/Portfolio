/** Every game, in the order the Games folder shows them. */
export const gameIds = ["chess", "freecell", "hearts", "backgammon", "checkers", "spades", "mahjong", "minesweeper", "palace", "solitaire", "spider", "pingpong"] as const;
export type GameId = (typeof gameIds)[number];

/** For the details pane. */
export const genres: Record<GameId, string> = {
  chess: "Board",
  freecell: "Card",
  hearts: "Card",
  backgammon: "Board",
  checkers: "Board",
  spades: "Card",
  mahjong: "Tile",
  minesweeper: "Puzzle",
  palace: "Puzzle",
  solitaire: "Card",
  spider: "Card",
  pingpong: "Sport",
};

// Familiar search terms for the portfolio's local game variants.
export const gameNames: Partial<Record<GameId, string>> = {
  palace: "Purple Palace",
  chess: "Chess Titans",
  mahjong: "Mahjong Titans",
  backgammon: "Internet Backgammon",
  checkers: "Internet Checkers",
  spades: "Internet Spades",
  minesweeper: "Mine Sweeper",
  spider: "Spider Solitaire",
  freecell: "Free Cell",
};

export function gameFromLink(link: string): GameId | undefined {
  const compact = (s: string) => s.toLowerCase().replace(/%20|[-_ ]/g, "");
  const key = compact(link);
  return gameIds.find(id => id === key || compact(gameNames[id] ?? id) === key || (id === "palace" && key === "purbleplace"));
}
