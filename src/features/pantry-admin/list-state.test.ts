import { describe, expect, it } from "vitest";
import {
  INITIAL_LIST_STATE,
  type ListState,
  duplicatesOf,
  findDuplicates,
  nextPage,
  previousPage,
  search,
  select,
  sort,
  typeText,
} from "./list-state";

const FIRST_CURSOR = "b2Zmc2V0LTI0";
const SECOND_CURSOR = "b2Zmc2V0LTQ5";

/** I'm well into a list, with rows selected. */
const DEEP: ListState = {
  text: "salt",
  query: "salt",
  sort: { column: "name", direction: "descending" },
  cursors: [FIRST_CURSOR, SECOND_CURSOR],
  selectedIds: ["1", "2"],
};
const RESTARTED = { cursors: [], selectedIds: [] };

describe("list state", () => {
  it("searches from the first page, with nothing selected", () => {
    expect(search({ ...DEEP, text: "flour" })).toEqual({
      ...DEEP,
      ...RESTARTED,
      text: "flour",
      query: "flour",
    });
  });

  it("leaves the list alone while typing", () => {
    expect(typeText(DEEP, "flou")).toEqual({ ...DEEP, text: "flou" });
  });

  it("changes nothing when the same text is searched again", () => {
    expect(search(DEEP)).toBe(DEEP);
  });

  it("finds an item's duplicates from the first page", () => {
    const state = findDuplicates(DEEP, "42");

    expect(state).toEqual({
      ...DEEP,
      ...RESTARTED,
      text: "duplicates:42",
      query: "duplicates:42",
    });
    expect(duplicatesOf(state)).toBe("42");
  });

  it("knows the item whose duplicates are sought among other words", () => {
    expect(duplicatesOf({ ...DEEP, query: "kosher duplicates:42" })).toBe("42");
    expect(duplicatesOf(DEEP)).toBeUndefined();
  });

  it("sorts from the first page, with nothing selected", () => {
    const by = { column: "firstUse", direction: "ascending" } as const;

    expect(sort(DEEP, by)).toEqual({ ...DEEP, ...RESTARTED, sort: by });
  });

  it.each(["duplicateCount", "useCount"])(
    "starts %s with the most",
    (column) => {
      const once = sort(DEEP, { column, direction: "ascending" });
      expect(once.sort).toEqual({ column, direction: "descending" });

      const twice = sort(once, { column, direction: "ascending" });
      expect(twice.sort).toEqual({ column, direction: "ascending" });
    },
  );

  it("pages forward and back, with nothing selected", () => {
    const second = nextPage({ ...DEEP, cursors: [] }, FIRST_CURSOR);
    expect(second).toEqual({
      ...DEEP,
      cursors: [FIRST_CURSOR],
      selectedIds: [],
    });

    const third = nextPage(
      select(second, new Set(["9"]), ["9"]),
      SECOND_CURSOR,
    );
    expect(third.cursors).toEqual([FIRST_CURSOR, SECOND_CURSOR]);
    expect(third.selectedIds).toEqual([]);

    expect(previousPage(third)).toEqual(second);
  });

  it("selects the rows shown when asked for all", () => {
    expect(select(INITIAL_LIST_STATE, "all", ["3", "4"]).selectedIds).toEqual([
      "3",
      "4",
    ]);
    expect(
      select(INITIAL_LIST_STATE, new Set(["4"]), ["3", "4"]).selectedIds,
    ).toEqual(["4"]);
  });
});
