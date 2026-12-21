"use client";

import { useCheckpoint, useRound } from "./useRound";

import { memo, useState } from "react";
import type { AppProps } from "@/config/apps.registry";
import { availableMatches, reshuffle, build, hint as findPair, isFree, matches, type Tile } from "@/lib/games/mahjong";
import { newSeed } from "@/lib/games/random";
import { soundManager } from "@/lib/soundManager";
import { useSize } from "@/lib/useSize";
import { GameOver, GameShell, clock, useIsActive, useSeconds } from "./GameShell";

const WORDS: Record<string, [string, string, string]> = {
  w1: ["東", "#1d3f8f", "East wind"], w2: ["南", "#1d3f8f", "South wind"], w3: ["西", "#1d3f8f", "West wind"], w4: ["北", "#1d3f8f", "North wind"],
  g1: ["中", "#c21807", "Red dragon"], g2: ["發", "#1f7a1f", "Green dragon"],
  s1: ["春", "#2f8f3a", "Spring"], s2: ["夏", "#c8541b", "Summer"], s3: ["秋", "#a8571a", "Autumn"], s4: ["冬", "#2a6cab", "Winter"],
  f1: ["梅", "#c2185b", "Plum blossom"], f2: ["蘭", "#7a3fd0", "Orchid"], f3: ["菊", "#c98a00", "Chrysanthemum"], f4: ["竹", "#2f8f3a", "Bamboo plant"],
};
const faceName = (f: string) => (f === "g3" ? "White dragon" : WORDS[f]?.[2] ?? `${f[1]} of ${{ b: "bamboo", c: "characters", d: "circles" }[f[0]]}`);

/** Where a face sits on the sheet, nine across. Seasons and flowers are drawn here instead. */
const SUITS = "cdb";
const place = (f: string) => (SUITS.includes(f[0]) ? SUITS.indexOf(f[0]) * 9 + Number(f[1]) - 1 : f[0] === "w" ? 26 + Number(f[1]) : f[0] === "g" ? 30 + Number(f[1]) : -1);

const Face = memo(function Face({ face }: { face: string }) {
  const i = place(face);
  const season = face[0] === "s";
  return i >= 0 ? (
    <svg viewBox={`${(i % 9) * 120} ${Math.floor(i / 9) * 160} 120 160`} className="absolute inset-[7%] h-[86%] w-[86%]" aria-hidden="true" focusable="false"><image href="/games/faces.webp" width="1080" height="640" /></svg>
  ) : (
    <svg viewBox="0 0 60 80" className="absolute inset-[7%] h-[86%] w-[86%]" aria-hidden="true" focusable="false">
      <g transform="translate(30 27)" fill={WORDS[face][1]}>
        {season ? Array.from({ length: 8 }, (_, k) => <path key={k} d="M0-22l4 9h-8z" transform={`rotate(${k * 45})`} />) : Array.from({ length: 6 }, (_, k) => <ellipse key={k} cy="-12" rx="6.500" ry="10" opacity=".88" stroke="#fff" transform={`rotate(${k * 60})`} />)}
        <circle r={season ? 11 : 6} fill={season ? "#ffc83a" : "#ffd84d"} stroke={WORDS[face][1]} strokeWidth="1.500" />
      </g>
      <text x="30" y="74" fontSize="24" fill={WORDS[face][1]} textAnchor="middle" fontFamily="'Songti SC', SimSun, 'Noto Serif CJK SC', serif" fontWeight="700">{WORDS[face][0]}</text>
      <text x="55" y="11" fontSize="11" fontWeight="700" textAnchor="middle" fill="#c21807">{face[1]}</text>
    </svg>
  );
});

const start = () => {
  const seed = newSeed();
  return { seed, tiles: build(seed).tiles, past: [] as Tile[][] };
};

export default function Mahjong({ windowId }: AppProps) {
  const [game, setGame, elapsed] = useRound("Mahjong", start);
  const [picked, setPicked] = useState<number | null>(null);
  const [hinted, setHinted] = useState<number[]>([]);
  const [table, size] = useSize<HTMLDivElement>();
  const active = useIsActive(windowId);

  const { tiles, past, seed } = game;
  const score = (144 - tiles.length) * 5;
  const won = tiles.length === 0;
  const stuck = !won && !findPair(tiles);
  const seconds = useSeconds(seed, active && !won && !stuck && past.length > 0, elapsed);
  useCheckpoint("Mahjong", won ? null : game, seconds);

  const restart = () => {
    setPicked(null);
    setHinted([]);
    setGame(start());
  };
  const undo = () => {
    if (!past.length) return;
    setPicked(null);
    setHinted([]);
    setGame({ seed, tiles: past[past.length - 1], past: past.slice(0, -1) });
  };
  const mix = () => {
    const next = reshuffle(tiles, newSeed());
    if (next === tiles) return;
    soundManager.play("ivory");
    setHinted([]);
    setPicked(null);
    setGame({ seed, tiles: next, past: [...past.slice(-79), tiles] });
  };
  const canMix = tiles.filter(t => isFree(t, tiles)).length >= 2;
  const onTile = (t: Tile) => {
    if (!isFree(t, tiles)) return;
    setHinted([]);
    const other = tiles.find((o) => o.id === picked);
    if (other && other.id !== t.id && matches(other.face, t.face)) {
      soundManager.play("ivory");
      setPicked(null);
      setGame({ seed, tiles: tiles.filter((o) => o !== t && o !== other), past: [...past, tiles] });
      return;
    }
    soundManager.play("click");
    setPicked(picked === t.id ? null : t.id);
  };

  // 15 columns by 8 rows, plus a little room for the stacked layers to lean into.
  const tw = size ? Math.min((size.w - 16) / 15.9, ((size.h - 16) / 8.9) * 0.75) : 0;
  const th = tw / 0.75;
  const depth = tw * 0.142;
  const left = size ? (size.w - tw * 15) / 2 : 0;
  const top = size ? (size.h - th * 8) / 2 + depth * 2 : 0;

  return (
    <GameShell
      table="url(/cloth.svg), radial-gradient(ellipse at 12% 20%,#e2b465,#b77c35 52%,#814414)"
      game="mahjong"
      windowId={windowId}
      help={["Remove matching pairs until the board is empty. Any season matches any season, and any flower any flower.", "A tile is free when nothing lies on it and its left or right side is open. Free tiles are brighter. Each pair earns 10 points."]}
      commands={[
        { label: "New game", keys: "F2", run: restart },
        { label: "Undo", keys: "Ctrl+Z", run: undo, disabled: !past.length || won },
        { label: "Shuffle", run: mix, disabled: !canMix, menuOnly: true },
        { label: "Hint", keys: "H", run: () => setHinted(findPair(tiles)?.map((t) => t.id) ?? []), disabled: won || stuck },
      ]}
      readouts={[`Matches: ${availableMatches(tiles)}`, `Tiles remaining: ${tiles.length}`, `Score: ${score}`, `Time: ${clock(seconds)}`]}
    >
      <div ref={table} className="absolute inset-0">
        {tw > 0 && tiles.map((t) => {
          const free = isFree(t, tiles);
          return (
            <button
              key={t.id}
              data-tile={t.id}
              data-free={free}
              data-hint={hinted.includes(t.id)}
              aria-label={`${faceName(t.face)}${free ? "" : ", blocked"}`}
              aria-pressed={picked === t.id}
              tabIndex={free ? 0 : -1}
              className="tile"
              style={{ width: tw, height: th, left: left + t.x * tw - t.z * depth, top: top + t.y * th - t.z * depth, zIndex: t.z * 200 + Math.round(t.y * 2) * 16 + Math.round(t.x) }}
              onClick={() => onTile(t)}
            >
              <Face face={t.face} />
            </button>
          );
        })}
      </div>
      {won && <GameOver key={seed} game="mahjong" won score={seconds} lowerIsBetter title="You cleared the turtle!" actions={[{ label: "Play again", run: restart }]}><p>Score {score} · Time {clock(seconds)}</p></GameOver>}
      {stuck && (
        <div role="status" className="absolute inset-x-0 bottom-4 z-[2000] mx-auto flex w-fit items-center gap-3 rounded bg-black/75 px-4 py-2 text-white">
          No matching pairs left.
          {canMix && <button className="btn" onClick={mix}>Shuffle</button>}
          <button className="btn btn-default" onClick={undo}>Undo</button>
          <button className="btn" onClick={restart}>New game</button>
        </div>
      )}
    </GameShell>
  );
}
