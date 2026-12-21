type Cell = string | number | boolean | null | undefined;
const cell = (v: Cell) => {
  const text = String(v ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
export const toCsv = (rows: Cell[][], end = "\n") => rows.map((r) => r.map(cell).join(",")).join(end);
/** Saves a file on the visitor's own computer. Nothing is sent anywhere. */
export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const downloadCsv = (filename: string, rows: Cell[][]) => downloadBlob(filename.endsWith(".csv") ? filename : `${filename}.csv`, new Blob([`\ufeff${toCsv(rows)}`], { type: "text/csv;charset=utf-8" }));
