import { gql, type TypedDocumentNode } from "@apollo/client";
import { beforeEach, describe, expect, it } from "vitest";
import { buildInMemoryCache } from "./build-in-memory-cache";
import { evictIngredients } from "./evict-ingredients";

const SALT = { __typename: "PantryItem", id: "1", name: "salt" };
const KOSHER_SALT = { __typename: "PantryItem", id: "2", name: "kosher salt" };
const PIE_ID = "Ingredient:7";
const BREAD_ID = "Ingredient:6";

const INGREDIENTS: TypedDocumentNode<unknown> = gql`
  fragment ingredients on Recipe {
    ingredients {
      raw
      ingredient {
        id
        name
      }
    }
  }
`;
const SECTIONED: TypedDocumentNode<unknown> = gql`
  fragment sectionIngredients on Section {
    ingredients {
      raw
      ingredient {
        id
        name
      }
    }
  }
`;
const USES: TypedDocumentNode<unknown> = gql`
  fragment uses on Recipe {
    ingredients(ingredients: ["2"]) {
      raw
      ingredient {
        id
      }
    }
  }
`;
const NAMED: TypedDocumentNode<unknown> = gql`
  fragment named on Ingredient {
    id
    name
  }
`;
const PLANNED: TypedDocumentNode<unknown> = gql`
  fragment planned on PlanItem {
    name
    ingredient {
      id
    }
  }
`;

const using = (item: object) => ({
  ingredients: [
    { __typename: "IngredientRef", raw: "1 t salt", ingredient: item },
  ],
});

describe("evictIngredients", () => {
  let cache: ReturnType<typeof buildInMemoryCache>;
  const write = (
    id: string,
    fragment: TypedDocumentNode<unknown>,
    data: object,
  ) => cache.writeFragment({ id, fragment, data });
  const read = (id: string, fragment: TypedDocumentNode<unknown>) =>
    cache.readFragment({ id, fragment });
  const stored = (id: string) =>
    Object.keys((cache.extract() as Record<string, object>)[id] ?? {});

  beforeEach(() => {
    cache = buildInMemoryCache();
    for (const item of [SALT, KOSHER_SALT])
      write(`Ingredient:${item.id}`, NAMED, item);
  });

  it("drops the ingredients themselves", () => {
    evictIngredients(cache, [KOSHER_SALT.id]);

    expect(read("Ingredient:2", NAMED)).toBeNull();
    expect(read("Ingredient:1", NAMED)).toEqual(SALT);
  });

  it("drops a plan item's ingredient, and nothing else of it", () => {
    write("PlanItem:8", PLANNED, {
      __typename: "PlanItem",
      name: "1 t salt",
      ingredient: KOSHER_SALT,
    });

    evictIngredients(cache, [KOSHER_SALT.id]);

    expect(stored("PlanItem:8")).toEqual(expect.arrayContaining(["name"]));
    expect(stored("PlanItem:8")).not.toContain("ingredient");
  });

  it("drops the ingredients of each recipe using one", () => {
    write(PIE_ID, INGREDIENTS, { __typename: "Recipe", ...using(KOSHER_SALT) });
    write(PIE_ID, USES, { __typename: "Recipe", ...using(KOSHER_SALT) });

    evictIngredients(cache, [KOSHER_SALT.id]);

    expect(stored(PIE_ID).filter((it) => it.startsWith("ingredients"))).toEqual(
      [],
    );
  });

  it("drops the ingredients of each section using one", () => {
    write("Ingredient:5", SECTIONED, {
      __typename: "Section",
      ...using(KOSHER_SALT),
    });

    evictIngredients(cache, [KOSHER_SALT.id]);

    expect(stored("Ingredient:5")).not.toContain("ingredients");
  });

  it("keeps the ingredients of a recipe using none", () => {
    const bread = { __typename: "Recipe", ...using(SALT) };
    write(BREAD_ID, INGREDIENTS, bread);

    evictIngredients(cache, [KOSHER_SALT.id]);

    expect(read(BREAD_ID, INGREDIENTS)).toEqual(bread);
  });
});
