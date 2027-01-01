import { SortDir } from "@/__generated__/graphql";
import { ErrorFallback } from "@/components/error-fallback";
import type { PantryTableFragment } from "@/features/pantry-admin/__generated__/pantryTable.generated";
import { render, screen, userEvent, within } from "@/test";
import type { MockLink } from "@apollo/client/testing";
import { ErrorBoundary } from "react-error-boundary";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PantrySearchDocument,
  type PantrySearchQueryVariables,
} from "./__generated__/pantry.generated";
import { Pantry } from "./pantry";

vi.mock("@/components/login", () => ({ Login: () => <p>Login screen</p> }));

// With nothing laid out, a page has the fewest rows one can.
const PAGE_SIZE = 5;

type Item = PantryTableFragment & { __typename: "PantryItem" };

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
let searches: PantrySearchQueryVariables[];
let searchFails: boolean;
let signedOut: boolean;

beforeEach(() => {
  items = [SALT, KOSHER_SALT, ...STAPLES];
  searches = [];
  searchFails = false;
  signedOut = false;
});

/** I answer a search with a page of whichever items match. */
function answer(variables: PantrySearchQueryVariables) {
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
  request: { query: PantrySearchDocument, variables: () => true },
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
        : answer(variables as PantrySearchQueryVariables),
};

async function show() {
  render(<Pantry />, { mocks: [searchMock] });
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

describe("Pantry", () => {
  it("lists a page of items, with the usual columns", async () => {
    await show();

    expect(shownNames()).toEqual(FIRST_PAGE);
    expect(columns()).toEqual(["Name", "Synonyms", "Dupes", "Uses"]);
    expect(rowOf("salt")).toHaveTextContent("table salt, sea salt");
    expect(searches).toEqual([
      expect.objectContaining({ query: "", sortBy: null, first: PAGE_SIZE }),
    ]);
  });

  it("shows that it's loading until there are items", async () => {
    render(<Pantry />, { mocks: [searchMock] });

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

  it("sorts by a column, then the other way", async () => {
    const user = await show();
    const heading = screen.getByRole("columnheader", { name: "Name" });

    await user.click(heading);
    await vi.waitFor(() =>
      expect(latestSearch()).toMatchObject({
        sortBy: "name",
        sortDir: SortDir.ASC,
      }),
    );
    await user.click(heading);
    await vi.waitFor(() =>
      expect(latestSearch()).toMatchObject({
        sortBy: "name",
        sortDir: SortDir.DESC,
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
      expect(columns()).toEqual(["Name", "Synonyms", "Labels", "Dupes"]),
    );
    expect(rowOf("salt")).toHaveTextContent("Spice");
  });

  it("offers another try when the first load fails", async () => {
    searchFails = true;
    render(<Pantry />, { mocks: [searchMock] });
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
  });

  it("leads to signing in when signed out", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    signedOut = true;

    render(
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <Pantry />
      </ErrorBoundary>,
      { mocks: [searchMock] },
    );

    expect(await screen.findByText("Login screen")).toBeVisible();
  });
});
