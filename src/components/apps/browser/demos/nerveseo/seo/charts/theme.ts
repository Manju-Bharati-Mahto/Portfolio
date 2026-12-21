export const SERIES = [
  "var(--n-series-1)",
  "var(--n-series-2)",
  "var(--n-series-3)",
  "var(--n-series-4)",
  "var(--n-series-5)",
  "var(--n-series-6)",
  "var(--n-series-7)",
  "var(--n-series-8)",
] as const;
export const series = (i: number) => SERIES[i % SERIES.length];

export const AXIS = {
  tick: { fill: "var(--n-chart-text)", fontSize: 12 },
  axisLine: { stroke: "var(--n-chart-axis)" },
  tickLine: false as const,
};
export const GRID = { stroke: "var(--n-chart-grid)", vertical: false };
