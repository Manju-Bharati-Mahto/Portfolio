/** The Monday of the week a moment falls in, as yyyy-mm-dd. Days are too thin for review and survey numbers. */
export function weekOf(at: string | Date) {
  const d = new Date(at), x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}
