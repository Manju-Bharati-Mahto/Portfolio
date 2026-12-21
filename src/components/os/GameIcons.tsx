import type { ReactNode } from "react";
import type { GameId } from "@/config/games";

/** Shared by the launcher, window frames and taskbar. */
const icon = (name: string) => <image href={`/games/icons/${name}.webp`} width="48" height="48" />;

export const gameIcons: Record<GameId | "provider", ReactNode> = {
  chess: icon("chess"),
  freecell: icon("freecell"),
  hearts: icon("hearts"),
  backgammon: icon("backgammon"),
  checkers: icon("checkers"),
  spades: icon("spades"),
  mahjong: icon("mahjong"),
  minesweeper: icon("minesweeper"),
  palace: icon("palace"),
  solitaire: icon("solitaire"),
  spider: icon("spider"),
  pingpong: icon("pingpong"),
  provider: icon("provider"),
};
