import { SortDir } from "@/__generated__/graphql";
import { ErrorFallback } from "@/components/error-fallback";
import { SetPantryItemLabelsDocument } from "@/features/pantry-item-admin/__generated__/labelsCell.generated";
import { RenamePantryItemDocument } from "@/features/pantry-item-admin/__generated__/nameCell.generated";
import type { PantryItemTableFragment } from "@/features/pantry-item-admin/__generated__/pantryItemTable.generated";
import { PantryItemUsesDocument } from "@/features/pantry-item-admin/__generated__/pantryItemUses.generated";
import {
  CombinePantryItemsDocument,
  DeletePantryItemDocument,
} from "@/features/pantry-item-admin/__generated__/removals.generated";
import { SetPantryItemSynonymsDocument } from "@/features/pantry-item-admin/__generated__/synonymsCell.generated";
import { render, screen, userEvent, within } from "@/test";
import type { DocumentNode } from "@apollo/client";
import type { MockLink } from "@apollo/client/testing";
import { ErrorBoundary } from "react-error-boundary";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PantryItemLabelsDocument,
  PantryItemSearchDocument,
  type PantryItemSearchQueryVariables,
} from "./__generated__/pantry-item-admin.generated";
import { PantryItemAdmin } from "./pantry-item-admin";

vi.mock("@/components/login", () => ({ Login: () => <p>Login screen</p> }));

// With nothing laid out, a page has the fewest rows one can.
const PAGE_SIZE = 5;

type Item = Omit<PantryItemTableFragment, " $fragmentRefs"> & {
  __typename: "PantryItem";
  synonyms: string[] | null;
  labels: string[] | null;
};

function item(id: number, name: string, more: Partial<Item> = {}): Item {
  return {
    __typename: "PantryItem",
    id: String(id),
    name,
    synonyms: [],
    labels: [],
    storeOrder: id,
    duplicateCount: 0,
    firstUse: "2024-03-09T20:00:00.000Z",
    useCount: 3,
    ...more,
  };
}

const SALT = item(1, "salt", {
  synonyms: ["table salt", "sea salt"],
  labels: ["Spice"],
  duplicateCount: 1,
});
const KOSHER_SALT = item(2, "kosher salt", { duplicateCount: 1, useCount: 0 });
const STAPLES = ["flour", "sugar", "butter", "eggs", "milk"].map((name, i) =>
  item(i + 3, name),
);

let items: Item[];
let searches: PantryItemSearchQueryVariables[];
let searchFails: boolean;
let signedOut: boolean;
let labels: string[];
let changes: object[];
let changesFail: boolean;

beforeEach(() => {
  items = [SALT, KOSHER_SALT, ...STAPLES];
  searches = [];
  searchFails = false;
  signedOut = false;
  labels = ["Baking", "Spice"];
  changes = [];
  changesFail = false;
  usesFail = false;
});

/** I answer a search with a page of whichever items match. */
function answer(variables: PantryItemSearchQueryVariables) {
  searches.push(variables);
  const { query, first, after } = variables;
  const isMatch = query.startsWith("duplicates:")
    ? (it: Item) => it.duplicateCount > 0
    : (it: Item) => it.name.includes(query);
  const matches = items.filter(isMatch);
  const start = after ? Number(after) + 1 : 0;
  const shown = matches.slice(start, start + first);
  return {
    data: {
      pantry: {
        __typename: "PantryQuery",
        pantryItems: {
          __typename: "PantryItemConnection",
          edges: shown.map((node) => ({
            __typename: "PantryItemConnectionEdge",
            node,
          })),
          pageInfo: {
            __typename: "PageInfo",
            hasNextPage: start + first < matches.length,
            endCursor: shown.length ? String(start + shown.length - 1) : null,
          },
        },
      },
    },
  };
}

const searchMock: MockLink.MockedResponse = {
  request: { query: PantryItemSearchDocument, variables: () => true },
  maxUsageCount: Number.POSITIVE_INFINITY,
  result: (variables) =>
    signedOut
      ? {
          errors: [
            {
              message: "Unauthorized",
              extensions: { classification: "UNAUTHORIZED" },
            },
          ],
        }
      : searchFails
        ? { errors: [{ message: "ERROR: canceling statement" }] }
        : answer(variables as PantryItemSearchQueryVariables),
};

const labelsMock: MockLink.MockedResponse = {
  request: { query: PantryItemLabelsDocument },
  maxUsageCount: Number.POSITIVE_INFINITY,
  result: () => ({
    data: {
      labels: {
        __typename: "LabelsQuery",
        all: labels.map((name) => ({ __typename: "Label", id: name, name })),
      },
    },
  }),
};

/** I answer a pantry mutation, having made its change. */
function changeMock(
  query: DocumentNode,
  field: string,
  change: (variables: Record<string, never>) => object,
): MockLink.MockedResponse {
  return {
    request: { query, variables: () => true },
    maxUsageCount: Number.POSITIVE_INFINITY,
    result: (variables) => {
      changes.push(variables);
      if (changesFail) return { errors: [{ message: "ERROR: deadlock" }] };
      return {
        data: {
          pantry: {
            __typename: "PantryMutation",
            [field]: change(variables as Record<string, never>),
          },
        },
      };
    },
  };
}

function update(id: string, change: Partial<Item>): Item {
  items = items.map((it) => (it.id === id ? { ...it, ...change } : it));
  return items.find((it) => it.id === id)!;
}

const changeMocks = [
  changeMock(RenamePantryItemDocument, "renameItem", ({ id, name }) => {
    const { name: old, synonyms } = items.find((it) => it.id === id)!;
    return update(id, { name, synonyms: [...(synonyms ?? []), old] });
  }),
  changeMock(SetPantryItemSynonymsDocument, "setSynonyms", (it) =>
    update(it.id, { synonyms: it.synonyms }),
  ),
  changeMock(SetPantryItemLabelsDocument, "setLabels", (it) => {
    labels = [...new Set([...labels, ...(it.labels as string[])])];
    return update(it.id, { labels: it.labels });
  }),
  changeMock(CombinePantryItemsDocument, "combineItems", ({ ids }) => {
    const [kept, ...gone] = ids as string[];
    items = items.filter((it) => !gone.includes(it.id));
    return update(kept!, { synonyms: ["combined"] });
  }),
  changeMock(DeletePantryItemDocument, "deleteItem", ({ id }) => {
    items = items.filter((it) => it.id !== id);
    return { __typename: "Deletion", id };
  }),
];

let usesFail: boolean;

const usesMock: MockLink.MockedResponse = {
  request: { query: PantryItemUsesDocument, variables: () => true },
  maxUsageCount: Number.POSITIVE_INFINITY,
  result: () =>
    usesFail
      ? { errors: [{ message: "ERROR: timeout" }] }
      : {
          data: {
            library: {
              __typename: "LibraryQuery",
              recipes: {
                __typename: "RecipeConnection",
                edges: [
                  {
                    __typename: "RecipeConnectionEdge",
                    cursor: "0",
                    node: {
                      __typename: "Recipe",
                      id: "90",
                      name: "Brine",
                      owner: {
                        __typename: "User",
                        id: "80",
                        name: "Pat",
                        email: "pat@example.com",
                        imageUrl: null,
                      },
                      ingredients: ["1 c salt", "salt, to taste"].map(
                        (raw) => ({ __typename: "IngredientRef", raw }),
                      ),
                    },
                  },
                ],
                pageInfo: {
                  __typename: "PageInfo",
                  hasNextPage: false,
                  endCursor: "0",
                },
              },
            },
          },
        },
};

const mocks = [searchMock, labelsMock, usesMock, ...changeMocks];

async function show() {
  render(<PantryItemAdmin />, { mocks });
  const user = userEvent.setup();
  await screen.findByRole("grid", { name: "Pantry items" });
  return user;
}

const shownNames = () =>
  screen.queryAllByRole("rowheader").map((it) => it.textContent);
const names = (...expected: string[]) =>
  vi.waitFor(() => expect(shownNames()).toEqual(expected));
const columns = () =>
  screen
    .getAllByRole("columnheader")
    .map((it) => it.textContent)
    .filter(Boolean);
const rowOf = (name: string) =>
  screen
    .getAllByRole("row")
    .find((it) => within(it).queryByRole("rowheader", { name }))!;
const latestSearch = () => searches.at(-1);
const selectRow = (name: string) =>
  within(rowOf(name)).getByRole("checkbox", { name: `Select ${name}` });

const FIRST_PAGE = ["salt", "kosher salt", "flour", "sugar", "butter"];

describe("PantryItemAdmin", () => {
  it("lists a page of items, with the usual columns", async () => {
    await show();

    expect(shownNames()).toEqual(FIRST_PAGE);
    expect(columns()).toEqual(["Name", "Synonyms", "Dupes", "Uses", "Delete"]);
    expect(rowOf("salt")).toHaveTextContent("table salt, sea salt");
    expect(searches).toEqual([
      expect.objectContaining({
        query: "",
        sortBy: "name",
        sortDir: SortDir.ASC,
        first: PAGE_SIZE,
      }),
    ]);
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  });

  it("shows that it's loading until there are items", async () => {
    render(<PantryItemAdmin />, { mocks });

    expect(
      screen.getByRole("status", { name: "Loading pantry" }),
    ).toBeVisible();
    await screen.findByRole("grid", { name: "Pantry items" });
    expect(screen.queryByRole("status", { name: "Loading pantry" })).toBeNull();
  });

  it("searches once typing stops", async () => {
    const user = await show();

    await user.type(
      screen.getByRole("searchbox", { name: "Search pantry items" }),
      "salt",
    );

    expect(shownNames()).toEqual(FIRST_PAGE);
    await names("salt", "kosher salt");
    expect(searches.map((it) => it.query)).toEqual(["", "salt"]);
  });

  it("says so when nothing matches", async () => {
    const user = await show();

    await user.type(screen.getByRole("searchbox"), "xyzzy");

    expect(await screen.findByText("No items match.")).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("reverses the order, then puts it back", async () => {
    const user = await show();
    const heading = screen.getByRole("columnheader", { name: "Name" });

    await user.click(heading);
    await vi.waitFor(() =>
      expect(latestSearch()).toMatchObject({
        sortBy: "name",
        sortDir: SortDir.DESC,
      }),
    );
    await user.click(heading);
    await vi.waitFor(() =>
      expect(latestSearch()).toMatchObject({
        sortBy: "name",
        sortDir: SortDir.ASC,
      }),
    );
  });

  it("sorts by uses from the most", async () => {
    const user = await show();

    await user.click(screen.getByRole("columnheader", { name: "Uses" }));

    await vi.waitFor(() =>
      expect(latestSearch()).toMatchObject({
        sortBy: "useCount",
        sortDir: SortDir.DESC,
      }),
    );
  });

  it("pages forward and back", async () => {
    const user = await show();
    const previous = screen.getByRole("button", { name: "Previous page" });
    const next = screen.getByRole("button", { name: "Next page" });
    expect(previous).toBeDisabled();
    expect(screen.getByText("1 – 5 of many")).toBeVisible();

    await user.click(next);

    await names("eggs", "milk");
    expect(await screen.findByText("6 – 7 of 7")).toBeVisible();
    expect(next).toBeDisabled();

    await user.click(previous);

    await names(...FIRST_PAGE);
  });

  it("drops the selection on another page", async () => {
    const user = await show();
    await user.click(selectRow("salt"));
    expect(screen.getByText("1 selected")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Next page" }));

    await names("eggs", "milk");
    expect(screen.queryByText("1 selected")).toBeNull();
  });

  it("selects every item on the page", async () => {
    const user = await show();

    await user.click(screen.getByRole("checkbox", { name: "Select All" }));

    expect(screen.getByText("5 selected")).toBeVisible();
  });

  it("selects a range with Shift, from the row pressed before", async () => {
    const user = await show();
    const press = (name: string) =>
      user.click(within(rowOf(name)).getAllByRole("gridcell")[0]!);
    const selected = () =>
      screen
        .getAllByRole("row", { selected: true })
        .map((it) => within(it).getByRole("rowheader").textContent);

    await press("kosher salt");
    await user.keyboard("{Shift>}");
    await press("butter");
    expect(selected()).toEqual(["kosher salt", "flour", "sugar", "butter"]);

    await press("flour");
    expect(selected()).toEqual(["kosher salt", "flour"]);

    await press("salt");
    await user.keyboard("{/Shift}");
    expect(selected()).toEqual(["salt", "kosher salt"]);
  });

  it("finds an item's likely duplicates", async () => {
    const user = await show();
    expect(
      screen.getByRole("button", { name: "Find duplicates of flour (0)" }),
    ).toBeDisabled();

    await user.click(
      screen.getByRole("button", { name: "Find duplicates of salt (1)" }),
    );

    await names("salt", "kosher salt");
    expect(screen.getByRole("searchbox")).toHaveValue("duplicates:1");
  });

  it("shows and hides columns", async () => {
    const user = await show();

    await user.click(screen.getByRole("button", { name: "Columns" }));
    await user.click(
      await screen.findByRole("menuitemcheckbox", { name: "Labels" }),
    );
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Uses" }));
    await user.keyboard("{Escape}");

    await vi.waitFor(() =>
      expect(columns()).toEqual([
        "Name",
        "Synonyms",
        "Labels",
        "Dupes",
        "Delete",
      ]),
    );
    expect(rowOf("salt")).toHaveTextContent("Spice");
  });

  it("offers another try when the first load fails", async () => {
    searchFails = true;
    render(<PantryItemAdmin />, { mocks });
    const user = userEvent.setup();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn’t load pantry items");
    expect(alert).not.toHaveTextContent("canceling");

    searchFails = false;
    await user.click(within(alert).getByRole("button", { name: "Retry" }));

    await names(...FIRST_PAGE);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the last results up when the next load fails", async () => {
    const user = await show();
    searchFails = true;

    await user.click(screen.getByRole("button", { name: "Next page" }));

    expect(await screen.findByRole("alert")).toBeVisible();
    expect(shownNames()).toEqual(FIRST_PAGE);
    expect(screen.queryByText(/^\d+ – \d+ of/)).toBeNull();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Previous page" }));

    expect(await screen.findByText("1 – 5 of many")).toBeVisible();
  });

  it("leads to signing in when signed out", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    signedOut = true;

    render(
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <PantryItemAdmin />
      </ErrorBoundary>,
      { mocks },
    );

    expect(await screen.findByText("Login screen")).toBeVisible();
  });

  it("renames an item, which keeps its old name as a synonym", async () => {
    const user = await show();

    await user.click(screen.getByRole("button", { name: "flour" }));
    const field = await screen.findByRole("textbox", { name: "Name" });
    await user.clear(field);
    await user.type(field, " bread flour {Enter}");

    await vi.waitFor(() => expect(shownNames()).toContain("bread flour"));
    expect(changes).toEqual([{ id: "3", name: "bread flour" }]);
    expect(
      within(rowOf("bread flour")).getByRole("button", { name: "flour" }),
    ).toBeVisible();
  });

  it("won't leave an item without a name", async () => {
    const user = await show();

    await user.click(screen.getByRole("button", { name: "flour" }));
    await user.clear(await screen.findByRole("textbox", { name: "Name" }));
    await user.keyboard("{Enter}");

    expect(await screen.findByText("An item needs a name.")).toBeVisible();
    expect(changes).toEqual([]);
  });

  it("edits synonyms as text", async () => {
    const user = await show();

    await user.click(
      screen.getByRole("button", { name: "table salt, sea salt" }),
    );
    await user.type(
      await screen.findByRole("textbox", { name: /Synonyms/ }),
      ", sel,{Enter}",
    );

    await vi.waitFor(() =>
      expect(rowOf("salt")).toHaveTextContent("table salt, sea salt, sel"),
    );
    expect(changes).toEqual([
      { id: "1", synonyms: ["table salt", "sea salt", "sel"] },
    ]);
  });

  it("edits the synonyms of an item without any", async () => {
    items = [item(1, "salt", { synonyms: null, labels: null })];
    const user = await show();

    await user.click(screen.getByRole("button", { name: "Synonyms of salt" }));
    await user.type(
      await screen.findByRole("textbox", { name: /Synonyms/ }),
      "sel{Enter}",
    );

    await vi.waitFor(() =>
      expect(changes).toEqual([{ id: "1", synonyms: ["sel"] }]),
    );
  });

  it("adds a label, offering those there are", async () => {
    const user = await show();
    await user.click(screen.getByRole("button", { name: "Columns" }));
    await user.click(
      await screen.findByRole("menuitemcheckbox", { name: "Labels" }),
    );
    await user.keyboard("{Escape}");

    await user.click(await screen.findByRole("button", { name: "Spice" }));
    await user.click(await screen.findByRole("option", { name: "Baking" }));
    await user.keyboard("{Shift>}{Tab}{/Shift}");

    await vi.waitFor(() =>
      expect(changes).toEqual([{ id: "1", labels: ["Spice", "Baking"] }]),
    );
  });

  it("shows where an item is used, and how much more", async () => {
    const user = await show();

    await user.click(
      screen.getByRole("button", { name: "Show uses of salt (3)" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Uses of “salt”",
    });
    expect(await within(dialog).findByText("Brine")).toBeVisible();
    expect(within(dialog).getByText("1 c salt")).toBeVisible();
    expect(within(dialog).getByText("salt, to taste")).toBeVisible();
    expect(within(dialog).getByText("1 more")).toBeVisible();
  });

  it("offers another try when uses don't load", async () => {
    usesFail = true;
    const user = await show();
    await user.click(
      screen.getByRole("button", { name: "Show uses of salt (3)" }),
    );
    expect(await screen.findByText("Couldn’t load the uses")).toBeVisible();

    usesFail = false;
    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Brine")).toBeVisible();
  });

  it("combines selected items, once asked twice", async () => {
    const user = await show();
    await user.click(selectRow("salt"));
    expect(screen.queryByRole("button", { name: "Combine" })).toBeNull();
    await user.click(selectRow("kosher salt"));

    await user.click(screen.getByRole("button", { name: "Combine" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      "Irrevocably combine these 2 selected items?",
    );
    expect(changes).toEqual([]);
    await user.click(within(dialog).getByRole("button", { name: "Combine" }));

    await names("salt", "flour", "sugar", "butter", "eggs");
    expect(changes).toEqual([{ ids: ["1", "2"] }]);
    expect(searches).toHaveLength(2);
    await vi.waitFor(() => expect(screen.getByRole("searchbox")).toHaveFocus());
    expect(screen.queryByText(/^\d+ selected$/)).toBeNull();
  });

  it("deletes only an unused item", async () => {
    const user = await show();
    expect(screen.getByRole("button", { name: "Delete salt" })).toBeDisabled();

    await user.click(
      screen.getByRole("button", { name: "Delete kosher salt" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "Delete “kosher salt”?",
    });
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    await names("salt", "flour", "sugar", "butter", "eggs");
    expect(changes).toEqual([{ id: "2" }]);
    expect(searches).toHaveLength(2);
    await vi.waitFor(() => expect(screen.getByRole("searchbox")).toHaveFocus());
  });

  it("says so when an item can't be deleted", async () => {
    changesFail = true;
    const user = await show();

    await user.click(
      screen.getByRole("button", { name: "Delete kosher salt" }),
    );
    await user.click(await screen.findByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Couldn’t delete the item")).toBeVisible();
    expect(searches).toHaveLength(1);
  });

  it("doesn't call a deletion failed when only listing again did", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = await show();
    await user.click(
      screen.getByRole("button", { name: "Delete kosher salt" }),
    );
    const confirm = await screen.findByRole("button", { name: "Delete" });
    searchFails = true;

    await user.click(confirm);

    expect(await screen.findByText("Couldn’t load pantry items")).toBeVisible();
    expect(screen.queryByText("Couldn’t delete the item")).toBeNull();
    await vi.waitFor(() =>
      expect(screen.queryByRole("alertdialog")).toBeNull(),
    );
  });
});
