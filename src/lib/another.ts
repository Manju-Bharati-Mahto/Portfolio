/**
 * Picks one of `count` things at random, but never the one shown last.
 * WHY: without `last` there are count - 1 places left; landing on or after it skips one ahead.
 */
export function another(count: number, last: number, random = Math.random()): number {
  if (count < 2 || !(last >= 0 && last < count)) return Math.floor(random * count);
  const at = Math.floor(random * (count - 1));
  return at >= last ? at + 1 : at;
}
