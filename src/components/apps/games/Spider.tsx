"use client";

import type { AppProps } from "@/config/apps.registry";
import { spider } from "@/lib/games/spider";
import { Patience, type PatienceSetup } from "./Patience";

const setup: PatienceSetup = {
  game: "spider",
  rules: spider,
  help: ["Build a full run from King down to Ace in one suit, and it leaves the table. Clear all eight runs to win.", "Any card can go on one a rank higher, but only runs of a single suit can move together. Click the deck to deal ten more cards."],
  columns: 10,
  top: { s: 9, ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`f${i}`, i * 0.45])) },
  options: { label: "Difficulty", start: 1, choices: [{ value: 1, label: "One suit" }, { value: 2, label: "Two suits" }, { value: 4, label: "Four suits" }] },
};

export default function Spider({ windowId }: AppProps) {
  return <Patience setup={setup} windowId={windowId} />;
}
