import { evictIngredients } from "@/lib/apollo/evict-ingredients";
import type { ApolloCache } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import {
  CombinePantryItemsDocument,
  DeletePantryItemDocument,
} from "./__generated__/removals.generated";

/** What may have shown the items, or what now stands in for them. */
const STALE_FIELDS = ["pantry", "library", "planner"];
const LISTING = "PantryItemSearch";

function forget(cache: ApolloCache, ids: readonly string[]) {
  cache.batch({
    update() {
      evictIngredients(cache, ids);
      for (const fieldName of STALE_FIELDS)
        cache.evict({ id: "ROOT_QUERY", fieldName });
    },
  });
}

/**
 * I combine pantry items, and delete them. Each settles once the items
 * listed are up to date, even if that failed, since the list says so itself.
 */
export function useRemovals() {
  const [combine, { client }] = useMutation(CombinePantryItemsDocument);
  const [remove] = useMutation(DeletePantryItemDocument);

  async function relist() {
    try {
      await client.refetchQueries({ include: [LISTING] });
    } catch (error) {
      console.error("Couldn't list pantry items again", error);
    }
  }

  return {
    async combineItems(ids: readonly string[]) {
      await combine({
        variables: { ids: [...ids] },
        update(cache, { data }) {
          const keptId = data?.pantry.combineItems.id;
          forget(
            cache,
            ids.filter((id) => id !== keptId),
          );
        },
      });
      await relist();
    },
    async deleteItem(id: string) {
      await remove({
        variables: { id },
        update: (cache) => forget(cache, [id]),
      });
      await relist();
    },
  };
}
