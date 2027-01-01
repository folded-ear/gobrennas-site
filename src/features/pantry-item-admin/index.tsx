"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { CombineIcon } from "@/components/icons";
import type { LabelSuggestions } from "@/components/label-editor";
import { SectionHeader } from "@/components/section-header";
import type { FragmentType } from "@apollo/client";
import { Alert, Button, SearchField, Skeleton } from "@heroui/react";
import { type Ref, useEffect, useRef, useState } from "react";
import type { PantryItemTableFragment } from "./__generated__/pantryItemTable.generated";
import { type ColumnId, ColumnMenu, COLUMNS_AT_FIRST } from "./column-menu";
import {
  deselect,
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
import { PantryItemTable } from "./table";
import { useRemovals } from "./use-removals";
import { type Subject, UsesDialog } from "./uses-dialog";

const TITLE = "Pantry Item Admin";
const SEARCH_DELAY_MS = 250;
const FEWEST_TO_COMBINE = 2;
/** Until the table's size is known, I fill the window and no more. */
const FILLS_WINDOW =
  "flex h-[calc(100dvh-var(--section-nav-clearance))] flex-col";

type OpenDialog =
  | { kind: "uses"; item: Subject }
  | { kind: "delete"; item: Subject }
  | { kind: "combine"; ids: readonly string[] };

/** One page of search results. */
export type PantryItemPage = {
  items: readonly ({ id: string } & FragmentType<PantryItemTableFragment>)[];
  hasNextPage: boolean;
  endCursor: string | null;
};

type PantryItemListProps = {
  list: ListState;
  onListChange: (change: (list: ListState) => ListState) => void;
  /** The results to show, perhaps of the search before this one. */
  page?: PantryItemPage;
  /** Whether those are still the results of an earlier search or page. */
  isStale: boolean;
  /** How many rows a full page has, once known. */
  pageSize?: number;
  /** Given the element my rows go in, for measuring. */
  rowsRef: Ref<HTMLDivElement>;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  labelSuggestions: LabelSuggestions;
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

/** I stand in for the pantry items until they can be shown. */
export function PantryItemAdminLoading() {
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
export function PantryItemList({
  list,
  onListChange,
  page,
  isStale,
  pageSize = 0,
  rowsRef,
  isLoading,
  hasError,
  onRetry,
  labelSuggestions,
}: PantryItemListProps) {
  const [columns, setColumns] = useState(COLUMNS_AT_FIRST);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const { combineItems, deleteItem } = useRemovals();
  const searchField = useRef<HTMLInputElement>(null);
  const isRemoved = useRef(false);
  const { text, cursors, selected } = list;
  const ids = page?.items.map((it) => it.id) ?? [];
  const selectedIds = ids.filter((id) => selected.has(id));

  useEffect(() => {
    const timer = setTimeout(() => onListChange(search), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, onListChange]);

  useEffect(() => {
    // What a removal was started from is gone, or has nothing left to do.
    if (dialog !== null || !isRemoved.current) return;
    isRemoved.current = false;
    searchField.current?.focus();
  }, [dialog]);

  const close = () => setDialog(null);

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
              <SearchField.Input
                ref={searchField}
                placeholder="Search names, synonyms, and labels"
              />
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
            <PantryItemTable
              items={page.items}
              columns={columns}
              sort={list.sort}
              onSortChange={(by) => onListChange((it) => sort(it, by))}
              selected={selected}
              onSelectionChange={(keys) =>
                onListChange((it) => select(it, keys, ids))
              }
              duplicatesOf={duplicatesOf(list)}
              onFindDuplicates={(id) =>
                onListChange((it) => findDuplicates(it, id))
              }
              onShowUses={(item) => setDialog({ kind: "uses", item })}
              onDelete={(item) => setDialog({ kind: "delete", item })}
              labelSuggestions={labelSuggestions}
              emptyMessage={
                cursors.length > 0 ? "No more items." : "No items match."
              }
            />
          ) : (
            isLoading && <RowsLoading />
          )}
        </div>
        <div className="flex min-h-9 items-center justify-between gap-sm">
          <div className="flex items-center gap-sm text-sm">
            {selectedIds.length > 0 && (
              <span>{selectedIds.length} selected</span>
            )}
            {selectedIds.length >= FEWEST_TO_COMBINE && (
              <Button
                size="sm"
                variant="secondary"
                onPress={() => setDialog({ kind: "combine", ids: selectedIds })}
              >
                <CombineIcon size="small" aria-hidden />
                Combine
              </Button>
            )}
          </div>
          <Paging
            offset={cursors.length * pageSize}
            count={isStale ? 0 : ids.length}
            hasNextPage={!isStale && (page?.hasNextPage ?? false)}
            isLoading={isLoading}
            onPrevious={() => onListChange(previousPage)}
            onNext={() => {
              const endCursor = page?.endCursor;
              if (endCursor) onListChange((it) => nextPage(it, endCursor));
            }}
          />
        </div>
      </div>
      {dialog?.kind === "uses" && (
        <UsesDialog item={dialog.item} onClose={close} />
      )}
      {dialog?.kind === "combine" && (
        <ConfirmDialog
          isOpen
          onOpenChange={close}
          heading={`Combine ${dialog.ids.length} items?`}
          confirmLabel="Combine"
          pendingLabel="Combining items"
          pendingText="Combining…"
          failureTitle="Couldn’t combine the items"
          failureDescription="Check your connection, then try again."
          onConfirm={async () => {
            await combineItems(dialog.ids);
            isRemoved.current = true;
            onListChange((it) => deselect(it, dialog.ids));
          }}
        >
          Irrevocably combine these {dialog.ids.length} selected items?
        </ConfirmDialog>
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          isOpen
          onOpenChange={close}
          heading={`Delete “${dialog.item.name}”?`}
          confirmLabel="Delete"
          pendingLabel="Deleting the item"
          failureTitle="Couldn’t delete the item"
          failureDescription="Check your connection, then try again."
          onConfirm={async () => {
            await deleteItem(dialog.item.id);
            isRemoved.current = true;
            onListChange((it) => deselect(it, [dialog.item.id]));
          }}
        >
          This action cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}
