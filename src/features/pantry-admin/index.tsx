"use client";

import { SectionHeader } from "@/components/section-header";
import type { FragmentType } from "@apollo/client";
import { Alert, Button, SearchField, Skeleton } from "@heroui/react";
import { type Ref, useEffect, useState } from "react";
import type { PantryTableFragment } from "./__generated__/pantryTable.generated";
import { type ColumnId, ColumnMenu, COLUMNS_AT_FIRST } from "./column-menu";
import {
  duplicatesOf,
  findDuplicates,
  type ListState,
  nextPage,
  previousPage,
  search,
  select,
  sort,
  typeText,
} from "./list-state";
import { Paging } from "./paging";
import { PantryTable } from "./table";

const TITLE = "Pantry";
const SEARCH_DELAY_MS = 250;
/** Until the table's size is known, I fill the window and no more. */
const FILLS_WINDOW =
  "flex h-[calc(100dvh-var(--section-nav-clearance))] flex-col";

/** One page of search results. */
export type PantryPage = {
  items: readonly ({ id: string } & FragmentType<PantryTableFragment>)[];
  hasNextPage: boolean;
  endCursor: string | null;
};

type PantryAdminProps = {
  list: ListState;
  onListChange: (change: (list: ListState) => ListState) => void;
  /** The results to show, perhaps of the search before this one. */
  page?: PantryPage;
  /** How many rows a full page has, once known. */
  pageSize?: number;
  /** Given the element my rows go in, for measuring. */
  rowsRef: Ref<HTMLDivElement>;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
};

function RowsLoading() {
  return (
    <div
      role="status"
      aria-label="Loading pantry"
      className="h-full space-y-sm overflow-hidden"
    >
      {["heading", "first", "second", "third"].map((row) => (
        <Skeleton key={row} className="h-8 w-full" />
      ))}
    </div>
  );
}

/** I stand in for the pantry until it can be shown. */
export function PantryLoading() {
  return (
    <div className={FILLS_WINDOW}>
      <SectionHeader title={TITLE} />
      <div className="flex-1 p-md">
        <RowsLoading />
      </div>
    </div>
  );
}

/** I am where developers look after everyone's pantry items. */
export function PantryAdmin({
  list,
  onListChange,
  page,
  pageSize = 0,
  rowsRef,
  isLoading,
  hasError,
  onRetry,
}: PantryAdminProps) {
  const [columns, setColumns] = useState(COLUMNS_AT_FIRST);
  const { text, cursors } = list;
  const ids = page?.items.map((it) => it.id) ?? [];

  useEffect(() => {
    const timer = setTimeout(() => onListChange(search), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, onListChange]);

  return (
    <div className={page ? undefined : FILLS_WINDOW}>
      <SectionHeader title={TITLE} />
      <div className="flex min-h-0 flex-1 flex-col gap-sm p-md">
        <div className="flex items-center gap-sm">
          <SearchField
            className="flex-1"
            aria-label="Search pantry items"
            value={text}
            onChange={(next) => onListChange((it) => typeText(it, next))}
          >
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Search names, synonyms, and labels" />
              <SearchField.ClearButton aria-label="Clear search" />
            </SearchField.Group>
          </SearchField>
          <ColumnMenu shown={columns} onChange={setColumns} />
        </div>
        {hasError && (
          <Alert status="danger" role="alert">
            <Alert.Content>
              <Alert.Title>Couldn’t load pantry items</Alert.Title>
            </Alert.Content>
            <Button size="sm" variant="secondary" onPress={onRetry}>
              Retry
            </Button>
          </Alert>
        )}
        <div ref={rowsRef} className="min-h-0 flex-1">
          {page ? (
            <PantryTable
              items={page.items}
              columns={columns}
              sort={list.sort}
              onSortChange={(by) => onListChange((it) => sort(it, by))}
              selectedIds={list.selectedIds}
              onSelectionChange={(keys) =>
                onListChange((it) => select(it, keys, ids))
              }
              duplicatesOf={duplicatesOf(list)}
              onFindDuplicates={(id) =>
                onListChange((it) => findDuplicates(it, id))
              }
              emptyMessage={
                cursors.length > 0 ? "No more items." : "No items match."
              }
            />
          ) : (
            isLoading && <RowsLoading />
          )}
        </div>
        <div className="flex min-h-9 items-center justify-between gap-sm">
          <span className="text-sm">
            {list.selectedIds.length > 0 &&
              `${list.selectedIds.length} selected`}
          </span>
          <Paging
            offset={cursors.length * pageSize}
            count={ids.length}
            hasNextPage={page?.hasNextPage ?? false}
            isLoading={isLoading}
            onPrevious={() => onListChange(previousPage)}
            onNext={() => {
              const endCursor = page?.endCursor;
              if (endCursor) onListChange((it) => nextPage(it, endCursor));
            }}
          />
        </div>
      </div>
    </div>
  );
}
