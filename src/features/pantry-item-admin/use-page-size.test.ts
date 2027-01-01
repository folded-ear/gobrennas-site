import { describe, expect, it } from "vitest";
import { rowsThatFit } from "./use-page-size";

describe("rowsThatFit", () => {
  it("leaves room for the heading row", () => {
    // 36px rows: one heading, and ten of items, with 4px around them
    expect(rowsThatFit(36 * 11 + 4, 16)).toBe(10);
    expect(rowsThatFit(36 * 11 + 3, 16)).toBe(9);
  });

  it("follows the size of text", () => {
    expect(rowsThatFit(800, 20)).toBeLessThan(rowsThatFit(800, 16));
  });

  it("shows a few rows however short the window", () => {
    expect(rowsThatFit(0, 16)).toBe(5);
  });
});
