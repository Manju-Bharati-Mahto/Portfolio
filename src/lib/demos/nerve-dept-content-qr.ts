/** A QR code encoder (ISO/IEC 18004): byte mode, versions 1 to 10, levels L, M, Q and H. It gives back the squares, true for dark. */

export type EcLevel = "L" | "M" | "Q" | "H";
type Blocks = [ecPerBlock: number, blocks1: number, data1: number, blocks2: number, data2: number];

const BLOCKS: Record<EcLevel, Blocks[]> = {
  L: [[7, 1, 19, 0, 0], [10, 1, 34, 0, 0], [15, 1, 55, 0, 0], [20, 1, 80, 0, 0], [26, 1, 108, 0, 0], [18, 2, 68, 0, 0], [20, 2, 78, 0, 0], [24, 2, 97, 0, 0], [30, 2, 116, 0, 0], [18, 2, 68, 2, 69]],
  M: [[10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]],
  Q: [[13, 1, 13, 0, 0], [22, 1, 22, 0, 0], [18, 2, 17, 0, 0], [26, 2, 24, 0, 0], [18, 2, 15, 2, 16], [24, 4, 19, 0, 0], [18, 2, 14, 4, 15], [22, 4, 18, 2, 19], [20, 4, 16, 4, 17], [24, 6, 19, 2, 20]],
  H: [[17, 1, 9, 0, 0], [28, 1, 16, 0, 0], [22, 2, 13, 0, 0], [16, 4, 9, 0, 0], [22, 2, 11, 2, 12], [28, 4, 15, 0, 0], [26, 4, 13, 1, 14], [26, 4, 14, 2, 15], [24, 4, 12, 4, 13], [28, 6, 15, 2, 16]],
};
const LEVEL_BITS: Record<EcLevel, number> = { L: 0b01, M: 0b00, Q: 0b11, H: 0b10 };
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

/** Row and column centres of the small alignment squares. */
export const alignmentCentres = (version: number): number[] => ALIGN[version - 1] ?? [];

const EXP: number[] = [];
const LOG: number[] = [];
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 0x80 ? 0x11d : 0);
}
const times = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** The Reed-Solomon codewords that let a scanner repair damage. */
function errorWords(data: number[], count: number): number[] {
  let poly = [1];
  for (let i = 0; i < count; i++) poly = [...poly, 0].map((c, j) => c ^ times(poly[j - 1] ?? 0, EXP[i]));
  const rest = new Array<number>(count).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest[0];
    rest.shift();
    rest.push(0);
    for (let i = 0; i < count; i++) rest[i] ^= times(poly[i + 1], factor);
  }
  return rest;
}

/** `value` followed by its BCH check bits. */
function checked(value: number, checks: number, divisor: number): number {
  let rest = value;
  for (let i = 0; i < checks; i++) rest = (rest << 1) ^ ((rest >>> (checks - 1)) * divisor);
  return (value << checks) | rest;
}

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** Data and error words of every block, woven together in the order they are drawn. */
function codewords(bytes: number[], version: number, level: EcLevel): number[] {
  const [ec, b1, d1, b2, d2] = BLOCKS[level][version - 1];
  const room = b1 * d1 + b2 * d2;
  const bits: number[] = [];
  const push = (value: number, length: number) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  push(0b0100, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) push(b, 8);
  push(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let pad = 0; words.length < room; pad++) words.push(pad % 2 ? 0x11 : 0xec);

  let at = 0;
  const data = Array.from({ length: b1 + b2 }, (_, i) => words.slice(at, (at += i < b1 ? d1 : d2)));
  const checks = data.map((d) => errorWords(d, ec));
  const weave = (blocks: number[][], length: number) => Array.from({ length }, (_, i) => blocks.flatMap((b) => (i < b.length ? [b[i]] : []))).flat();
  return [...weave(data, Math.max(d1, d2)), ...weave(checks, ec)];
}

/** How hard a pattern is to scan; the mask with the lowest score wins. */
function penalty(m: boolean[][]): number {
  const n = m.length;
  let score = 0;
  for (const line of [...m, ...m.map((_, c) => m.map((row) => row[c]))]) {
    const text = line.map((d) => (d ? "1" : "0")).join("");
    for (const run of text.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
    for (let i = 0; i + 11 <= n; i++) if (["10111010000", "00001011101"].includes(text.slice(i, i + 11))) score += 40;
  }
  for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) if (m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) score += 3;
  const dark = m.flat().filter(Boolean).length;
  return score + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
}

/** The QR code for `text`, as rows of dark (true) and light squares. The same text always gives the same code. */
export function qrMatrix(text: string, level: EcLevel = "M"): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text));
  const version = 1 + BLOCKS[level].findIndex(([, b1, d1, b2, d2], i) => 4 + (i < 9 ? 8 : 16) + bytes.length * 8 <= (b1 * d1 + b2 * d2) * 8);
  if (!version) throw new Error(`That is too long for a QR code: ${bytes.length} bytes.`);

  const n = version * 4 + 17;
  const grid = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const fixed = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const set = (r: number, c: number, dark: boolean) => { if (r >= 0 && c >= 0 && r < n && c < n) { grid[r][c] = dark; fixed[r][c] = true; } };

  for (let i = 8; i < n - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [top, left] of [[0, 0], [0, n - 7], [n - 7, 0]])
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      set(top + r, left + c, ring !== 2 && ring !== 4);
    }
  const centres = alignmentCentres(version);
  const corner = (r: number, c: number) => (r === 6 && (c === 6 || c === n - 7)) || (r === n - 7 && c === 6);
  for (const r of centres) for (const c of centres) if (!corner(r, c))
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
  if (version >= 7) {
    const v = checked(version, 12, 0x1f25);
    for (let i = 0; i < 18; i++) { const dark = ((v >>> i) & 1) === 1, a = Math.floor(i / 3), b = n - 11 + (i % 3); set(a, b, dark); set(b, a, dark); }
  }
  const writeFormat = (put: typeof set, mask: number) => {
    const f = checked((LEVEL_BITS[level] << 3) | mask, 10, 0x537) ^ 0x5412;
    const bit = (i: number) => ((f >>> (14 - i)) & 1) === 1;
    for (let i = 0; i < 15; i++) {
      const [r, c] = i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i === 8 ? [7, 8] : [14 - i, 8];
      put(r, c, bit(i));
      if (i < 7) put(n - 1 - i, 8, bit(i)); else put(8, n - 15 + i, bit(i));
    }
    put(n - 8, 8, true);
  };
  writeFormat(set, 0);

  const stream = codewords(bytes, version, level).flatMap((w) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => ((w >>> i) & 1) === 1));
  let next = 0, up = true;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step++) {
      const r = up ? n - 1 - step : step;
      for (const c of [right, right - 1]) if (!fixed[r][c]) grid[r][c] = stream[next++] ?? false;
    }
    up = !up;
  }

  let best = grid, lowest = Infinity;
  MASKS.forEach((mask, id) => {
    const tried = grid.map((row, r) => row.map((dark, c) => (fixed[r][c] ? dark : dark !== mask(r, c))));
    writeFormat((r, c, dark) => { tried[r][c] = dark; }, id);
    const score = penalty(tried);
    if (score < lowest) { lowest = score; best = tried; }
  });
  return best;
}
