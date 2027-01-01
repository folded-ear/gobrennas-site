import { describe, expect, it } from "vitest";
import { formatSynonyms, isSameSynonyms, parseSynonyms } from "./synonyms";

describe("synonyms", () => {
  it("reads back what it writes", () => {
    const synonyms = ["table salt", "sea salt"];

    expect(formatSynonyms(synonyms)).toBe("table salt, sea salt");
    expect(parseSynonyms(formatSynonyms(synonyms))).toEqual(synonyms);
  });

  it("drops blanks, repeats, and stray space, line breaks included", () => {
    expect(parseSynonyms(" table\n salt ,, sea  salt,table salt, ")).toEqual([
      "table salt",
      "sea salt",
    ]);
    expect(parseSynonyms("")).toEqual([]);
  });

  it("doesn't care about order", () => {
    expect(isSameSynonyms("a, b", "b,a")).toBe(true);
    expect(isSameSynonyms("a, b", "a")).toBe(false);
    expect(isSameSynonyms("a, b", "a, c")).toBe(false);
  });
});
