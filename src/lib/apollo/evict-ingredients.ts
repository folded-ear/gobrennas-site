import {
  type ApolloCache,
  isReference,
  type NormalizedCacheObject,
  type StoreObject,
} from "@apollo/client";

/** How the cache keys a field: its name, then any arguments. */
const INGREDIENTS_KEY = /^ingredients(?:\W|$)/;

function pointsAt(value: unknown, cacheIds: ReadonlySet<string>): boolean {
  return isReference(value) && cacheIds.has(value.__ref);
}

function usesAny(item: StoreObject, cacheIds: ReadonlySet<string>): boolean {
  return Object.entries(item).some(
    ([key, refs]) =>
      INGREDIENTS_KEY.test(key) &&
      Array.isArray(refs) &&
      refs.some((it: StoreObject) => pointsAt(it.ingredient, cacheIds)),
  );
}

/**
 * I drop ingredients from the cache, whatever their type, along with what
 * points at them: a plan item's ingredient, and the whole ingredient list of
 * a recipe or section. Each loads again when next shown. I return the cache
 * ids of the plan items I changed.
 */
export function evictIngredients(
  cache: ApolloCache,
  ids: readonly string[],
): string[] {
  const gone = new Set(
    ids
      .map((id) => cache.identify({ __typename: "PantryItem", id }))
      .filter((id) => id !== undefined),
  );
  const planItemIds: string[] = [];
  const store = cache.extract() as NormalizedCacheObject;
  for (const [id, item] of Object.entries(store)) {
    if (!item) continue;
    if (pointsAt(item.ingredient, gone)) {
      cache.evict({ id, fieldName: "ingredient" });
      planItemIds.push(id);
    }
    if (usesAny(item, gone)) cache.evict({ id, fieldName: "ingredients" });
  }
  for (const id of gone) cache.evict({ id });
  return planItemIds;
}
