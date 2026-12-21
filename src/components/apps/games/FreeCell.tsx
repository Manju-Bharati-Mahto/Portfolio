"use client";

import type { AppProps } from "@/config/apps.registry";
import { freecell } from "@/lib/games/freecell";
import { Patience, type PatienceSetup } from "./Patience";

const setup: PatienceSetup = {
  game: "freecell",
  rules: freecell,
  help: ["Build each suit from Ace to King on the four piles at the top right.", "Every card is face up. Use the four free cells at the top left to park single cards while you work."],
  columns: 8,
  top: { c0: 0, c1: 1, c2: 2, c3: 3, f0: 4, f1: 5, f2: 6, f3: 7 },
};

export default function FreeCell({ windowId }: AppProps) {
  return <Patience setup={setup} windowId={windowId} />;
}
