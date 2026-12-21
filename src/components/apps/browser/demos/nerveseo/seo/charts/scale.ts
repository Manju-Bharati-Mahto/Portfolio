/** Round axis steps (1, 2, 2.5, 5) that cover low to high in about four gaps. */
export function ticksFor(low: number, high: number, whole = true): number[] {
  const span = high - low || 1;
  const unit = 10 ** Math.floor(Math.log10(span / 4));
  let step = [1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s * 4 >= span) ?? span;
  if (whole) step = Math.max(1, Math.ceil(step));
  const first = Math.floor(low / step) * step;
  const out = [first];
  while (out[out.length - 1] < high - step * 1e-6) out.push(Number((out[out.length - 1] + step).toPrecision(12)));
  return out.length > 1 ? out : [first, first + step];
}

type Point = [number, number];
/** A smooth curve that never overshoots its points. */
export function smooth(points: Point[]): string {
  if (points.length < 3) return points.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
  const slope = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0] || 1));
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === points.length - 1) return slope[i - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const third = (x1 - x0) / 3;
    const limit = 3 * Math.abs(slope[i - 1]);
    const t0 = Math.max(-limit, Math.min(limit, tangent[i - 1]));
    const t1 = Math.max(-limit, Math.min(limit, tangent[i]));
    d += `C${(x0 + third).toFixed(1)} ${(y0 + third * t0).toFixed(1)} ${(x1 - third).toFixed(1)} ${(y1 - third * t1).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}
