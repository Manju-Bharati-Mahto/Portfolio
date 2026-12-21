import { brandPhrase } from "./nerveseo-engine.ts";

const WORDS = ["dental", "dentist", "dentistry", "smile", "smiles", "care", "clinic", "health", "medical", "hospital", "law", "legal", "homes", "realty", "properties", "pizza", "cafe", "coffee", "bakery", "auto", "motors", "cars", "pets", "vet", "salon", "spa", "fitness", "gym", "studio", "university", "college", "school", "academy", "institute", "hotel", "hotels", "travel", "tours", "foods", "kitchen", "grill", "bank", "finance", "insurance", "labs", "tech", "media", "digital", "group", "store", "shop", "wear", "fashion", "beauty"];

export const titleCase = (s: string) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());

/** Display name for a domain's brand: "aspendental.example" becomes "Aspen Dental". */
export function brandName(domain: string) {
  let phrase = brandPhrase(domain);
  const end = phrase.includes(" ") ? undefined : WORDS.find((w) => phrase.length - w.length >= 3 && phrase.endsWith(w));
  if (end) phrase = `${phrase.slice(0, -end.length)} ${end}`;
  return titleCase(phrase);
}
