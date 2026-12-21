"use client";

import type { AppProps } from "@/config/apps.registry";
import { klondike } from "@/lib/games/klondike";
import { Patience, type PatienceSetup } from "./Patience";

const setup: PatienceSetup = {
  game: "solitaire",
  rules: klondike,
  help: ["Build each suit from Ace to King on the four piles at the top right.", "In the columns, place cards in descending order and alternating colours. Only a King can fill an empty column.", "Foundations earn 10 points. Turning a card or moving from waste to a column earns 5. Returning a foundation card costs 15.", "Recycling costs 100 in draw one, or 20 after two free recycles in draw three. Every ten seconds costs 2 points. Wins after 30 seconds earn a bonus of 700,000 divided by elapsed seconds, rounded down."],
  columns: 7,
  top: { s: 0, w: 1, f0: 3, f1: 4, f2: 5, f3: 6 },
  options: { label: "Draw", start: 1, choices: [{ value: 1, label: "One card" }, { value: 3, label: "Three cards" }] },
};

export default function Solitaire({ windowId }: AppProps) {
  return <Patience setup={setup} windowId={windowId} />;
}
