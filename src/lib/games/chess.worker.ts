import { think, type Position } from "./chess.ts";

/** Thinks off the main thread, so the desktop never stutters. */
self.onmessage = (e: MessageEvent<{ position: Position; depth: number; ms: number; seen: string[] }>) => {
  const { position, depth, ms, seen } = e.data;
  self.postMessage({ move: think(position, depth, ms, Math.random, seen) });
};
