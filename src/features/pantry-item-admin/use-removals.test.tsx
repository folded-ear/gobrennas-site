import { buildInMemoryCache, render, screen, userEvent } from "@/test";
import { ApolloClient, gql } from "@apollo/client";
import { LocalState } from "@apollo/client/local-state";
import { MockLink } from "@apollo/client/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CombinePantryItemsDocument } from "./__generated__/removals.generated";
import { useRemovals } from "./use-removals";

const SALT = { __typename: "PantryItem", id: "1", name: "salt" };
const KOSHER_SALT = { __typename: "PantryItem", id: "2", name: "kosher salt" };

const RECIPE = gql`
  query recipe {
    library {
      getRecipeById(id: "90") {
        id
        name
        ingredients {
          raw
          ingredient {
            id
            name
          }
        }
      }
    }
  }
`;
const PLAN = gql`
  query plan {
    planner {
      plan(id: "70") {
        id
        children {
          id
          ingredient {
            id
            name
            ... on Recipe {
              ingredients {
                raw
                ingredient {
                  id
                  name
                }
              }
            }
          }
        }
      }
    }
  }
`;

const brineUsing = (item: object) => ({
  __typename: "Recipe",
  id: "90",
  name: "Brine",
  ingredients: [
    { __typename: "IngredientRef", raw: "1 c salt", ingredient: item },
  ],
});
const recipeUsing = (item: object) => ({
  library: { __typename: "LibraryQuery", getRecipeById: brineUsing(item) },
});
const planUsing = (item: object) => ({
  planner: {
    __typename: "PlannerQuery",
    plan: {
      __typename: "Plan",
      id: "70",
      children: [
        { __typename: "PlanItem", id: "71", ingredient: brineUsing(item) },
        { __typename: "PlanItem", id: "72", ingredient: item },
      ],
    },
  },
});

function Combiner() {
  const { combineItems } = useRemovals();
  return <button onClick={() => void combineItems(["1", "2"])}>Combine</button>;
}

describe("useRemovals", () => {
  let client: ApolloClient;
  let used: object;

  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    used = KOSHER_SALT;
    client = new ApolloClient({
      dataMasking: true,
      cache: buildInMemoryCache(),
      localState: new LocalState(),
      link: new MockLink([
        {
          request: { query: RECIPE },
          maxUsageCount: Number.POSITIVE_INFINITY,
          result: () => ({ data: recipeUsing(used) }),
        },
        {
          request: { query: PLAN },
          maxUsageCount: Number.POSITIVE_INFINITY,
          result: () => ({ data: planUsing(used) }),
        },
        {
          request: {
            query: CombinePantryItemsDocument,
            variables: { ids: ["1", "2"] },
          },
          result: () => {
            used = SALT;
            return {
              data: {
                pantry: {
                  __typename: "PantryMutation",
                  combineItems: { ...SALT, synonyms: [], labels: [] },
                },
              },
            };
          },
        },
      ]),
    });
  });

  it.each([
    { from: "the library", query: RECIPE, expected: recipeUsing(SALT) },
    { from: "a plan", query: PLAN, expected: planUsing(SALT) },
  ])(
    "has a recipe from $from load what replaced its ingredient",
    async ({ query, expected }) => {
      await client.query({ query });
      render(<Combiner />, { client });

      await userEvent.click(screen.getByRole("button", { name: "Combine" }));
      await vi.waitFor(() => expect(used).toBe(SALT));

      await vi.waitFor(async () =>
        expect((await client.query({ query })).data).toMatchObject(expected),
      );
    },
  );
});
