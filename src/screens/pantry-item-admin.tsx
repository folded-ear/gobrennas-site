"use client";

import { SortDir } from "@/__generated__/graphql";
import { PantryItemList } from "@/features/pantry-item-admin";
import {
  INITIAL_LIST_STATE,
  type ListState,
} from "@/features/pantry-item-admin/list-state";
import { usePageSize } from "@/features/pantry-item-admin/use-page-size";
import { isUnauthorized } from "@/lib/apollo/is-unauthorized";
import {
  PantryItemLabelsDocument,
  PantryItemSearchDocument,
} from "@/screens/__generated__/pantry-item-admin.generated";
import { skipToken, useQuery } from "@apollo/client/react";
import { useState } from "react";

function toVariables({ query, sort, cursors }: ListState, first: number) {
  return {
    query,
    sortBy: sort ? String(sort.column) : null,
    sortDir: sort?.direction === "descending" ? SortDir.DESC : SortDir.ASC,
    first,
    after: cursors.at(-1) ?? null,
  };
}

export function PantryItemAdmin() {
  const [list, setList] = useState(INITIAL_LIST_STATE);
  const [pageSize, rowsRef] = usePageSize();
  const labels = useQuery(PantryItemLabelsDocument);
  const { data, previousData, loading, error, refetch } = useQuery(
    PantryItemSearchDocument,
    pageSize === undefined
      ? skipToken
      : {
          variables: toVariables(list, pageSize),
          fetchPolicy: "cache-and-network",
        },
  );
  // The app's error boundary offers to sign in.
  if (isUnauthorized(error)) throw error;
  // The last results stay up while the next load, or fail to.
  const results = (data ?? previousData)?.pantry.pantryItems;

  return (
    <PantryItemList
      list={list}
      onListChange={setList}
      page={
        results && {
          items: results.edges.map((edge) => edge.node),
          hasNextPage: results.pageInfo.hasNextPage,
          endCursor: results.pageInfo.endCursor,
        }
      }
      isStale={data === undefined}
      pageSize={pageSize}
      rowsRef={rowsRef}
      isLoading={loading || pageSize === undefined}
      hasError={error !== undefined}
      onRetry={() => {
        void refetch().catch(() => {
          /* The query shows the error. */
        });
      }}
      labelSuggestions={{
        labels: labels.data?.labels.all.map((label) => label.name) ?? [],
        isLoading: labels.loading,
        hasError: labels.error !== undefined,
        onRetry: () => {
          void labels.refetch().catch(() => {
            /* The editor shows the error. */
          });
        },
      }}
    />
  );
}
