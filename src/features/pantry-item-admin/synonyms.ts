import { isSameSet } from "./same-set";

/** I write synonyms the way they're edited: separated by commas. */
export function formatSynonyms(synonyms: readonly string[]): string {
  return synonyms.join(", ");
}

export function parseSynonyms(text: string): string[] {
  const synonyms = text
    .split(",")
    .map((it) => it.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  return [...new Set(synonyms)];
}

export function isSameSynonyms(a: string, b: string): boolean {
  return isSameSet(parseSynonyms(a), parseSynonyms(b));
}
