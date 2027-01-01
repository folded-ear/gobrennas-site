import { DeleteIcon, FindDuplicatesIcon, ViewIcon } from "@/components/icons";
import type { LabelSuggestions } from "@/components/label-editor";
import { formatRecentDay } from "@/lib/dates";
import type { FragmentType } from "@apollo/client";
import { useFragment } from "@apollo/client/react";
import {
  Button,
  Checkbox,
  type Key,
  type Selection,
  type SortDescriptor,
  Table,
} from "@heroui/react";
import clsx from "clsx";
import {
  type PantryItemTableFragment,
  PantryItemTableFragmentDoc,
} from "./__generated__/pantryItemTable.generated";
import { COLUMN_NAMES, type ColumnId } from "./column-menu";
import { LabelsCell } from "./labels-cell";
import { NameCell } from "./name-cell";
import { SynonymsCell } from "./synonyms-cell";
import { ROW_HEIGHT } from "./use-page-size";
import type { Subject } from "./uses-dialog";

const COLUMN = clsx(ROW_HEIGHT, "px-sm py-0");
const CELL = clsx(ROW_HEIGHT, "truncate px-sm py-0");

type PantryItemTableProps = {
  items: readonly FragmentType<PantryItemTableFragment>[];
  columns: readonly ColumnId[];
  sort?: SortDescriptor;
  onSortChange: (sort: SortDescriptor) => void;
  selected: ReadonlySet<Key>;
  onSelectionChange: (selection: Selection) => void;
  /** The item whose duplicates are shown, if any. */
  duplicatesOf?: string;
  onFindDuplicates: (id: string) => void;
  onShowUses: (item: Subject) => void;
  onDelete: (item: Subject) => void;
  labelSuggestions: LabelSuggestions;
  /** What I say when there's nothing to list. */
  emptyMessage: string;
};

/** An item just removed is briefly still listed, but no longer cached. */
function isCached(
  item: { id?: string } | null,
): item is PantryItemTableFragment {
  return item?.id !== undefined;
}

/** I select one row, or all of them when I'm in the heading. */
function SelectionBox({ className }: { className?: string }) {
  return (
    <Checkbox slot="selection" className={className}>
      <Checkbox.Content>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
      </Checkbox.Content>
    </Checkbox>
  );
}

/** I head a column which sorts. */
function SortableColumn({ id, children }: { id: string; children: string }) {
  return (
    <Table.Column id={id} allowsSorting className={COLUMN}>
      {({ sortDirection }) => (
        <Table.SortableColumnHeader sortDirection={sortDirection}>
          {children}
        </Table.SortableColumnHeader>
      )}
    </Table.Column>
  );
}

/** I list a page of pantry items, showing the columns asked for. */
export function PantryItemTable({
  items: refs,
  columns,
  sort,
  onSortChange,
  selected,
  onSelectionChange,
  duplicatesOf,
  onFindDuplicates,
  onShowUses,
  onDelete,
  labelSuggestions,
  emptyMessage,
}: PantryItemTableProps) {
  const { data } = useFragment({
    fragment: PantryItemTableFragmentDoc,
    fragmentName: "pantryItemTable",
    from: [...refs],
  });
  const cached: readonly ({ id?: string } | null)[] = data;
  const items = cached.filter(isCached);
  const shows = (id: ColumnId) => columns.includes(id);

  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content
          aria-label="Pantry items"
          className="min-w-2xl table-fixed"
          keyboardNavigationBehavior="arrow"
          selectionMode="multiple"
          selectedKeys={selected}
          onSelectionChange={onSelectionChange}
          sortDescriptor={sort}
          onSortChange={onSortChange}
        >
          <Table.Header>
            <Table.Column className={clsx(COLUMN, "w-10")}>
              <SelectionBox />
            </Table.Column>
            {shows("id") && (
              <SortableColumn id="id">{COLUMN_NAMES.id}</SortableColumn>
            )}
            <Table.Column
              id="name"
              isRowHeader
              allowsSorting
              className={COLUMN}
            >
              {({ sortDirection }) => (
                <Table.SortableColumnHeader sortDirection={sortDirection}>
                  Name
                </Table.SortableColumnHeader>
              )}
            </Table.Column>
            {shows("synonyms") && (
              <Table.Column id="synonyms" className={clsx(COLUMN, "w-1/3")}>
                {COLUMN_NAMES.synonyms}
              </Table.Column>
            )}
            {shows("labels") && (
              <Table.Column id="labels" className={COLUMN}>
                {COLUMN_NAMES.labels}
              </Table.Column>
            )}
            {shows("storeOrder") && (
              <SortableColumn id="storeOrder">
                {COLUMN_NAMES.storeOrder}
              </SortableColumn>
            )}
            {shows("duplicateCount") && (
              <SortableColumn id="duplicateCount">
                {COLUMN_NAMES.duplicateCount}
              </SortableColumn>
            )}
            {shows("firstUse") && (
              <SortableColumn id="firstUse">
                {COLUMN_NAMES.firstUse}
              </SortableColumn>
            )}
            {shows("useCount") && (
              <SortableColumn id="useCount">
                {COLUMN_NAMES.useCount}
              </SortableColumn>
            )}
            <Table.Column className={clsx(COLUMN, "w-12")}>
              <span className="sr-only">Delete</span>
            </Table.Column>
          </Table.Header>
          <Table.Body
            renderEmptyState={() => (
              <p className="p-md text-center text-muted">{emptyMessage}</p>
            )}
          >
            {items.map((item) => (
              <Table.Row
                key={item.id}
                id={item.id}
                textValue={item.name}
                className={clsx(item.id === duplicatesOf && "font-bold italic")}
              >
                <Table.Cell className={CELL}>
                  {/* The row takes the press, as only it selects ranges. */}
                  <SelectionBox className="pointer-events-none" />
                </Table.Cell>
                {shows("id") && (
                  <Table.Cell className={CELL}>{item.id}</Table.Cell>
                )}
                <Table.Cell className={CELL}>
                  <NameCell item={item} />
                </Table.Cell>
                {shows("synonyms") && (
                  <Table.Cell className={CELL}>
                    <SynonymsCell item={item} />
                  </Table.Cell>
                )}
                {shows("labels") && (
                  <Table.Cell className={CELL}>
                    <LabelsCell item={item} suggestions={labelSuggestions} />
                  </Table.Cell>
                )}
                {shows("storeOrder") && (
                  <Table.Cell className={CELL}>{item.storeOrder}</Table.Cell>
                )}
                {shows("duplicateCount") && (
                  <Table.Cell className={CELL}>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Find duplicates of ${item.name} (${item.duplicateCount})`}
                      isDisabled={item.duplicateCount === 0}
                      onPress={() => onFindDuplicates(item.id)}
                    >
                      <FindDuplicatesIcon size="small" aria-hidden />
                      {item.duplicateCount}
                    </Button>
                  </Table.Cell>
                )}
                {shows("firstUse") && (
                  <Table.Cell className={CELL}>
                    {formatRecentDay(item.firstUse)}
                  </Table.Cell>
                )}
                {shows("useCount") && (
                  <Table.Cell className={CELL}>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Show uses of ${item.name} (${item.useCount})`}
                      isDisabled={item.useCount === 0}
                      onPress={() => onShowUses(item)}
                    >
                      <ViewIcon size="small" aria-hidden />
                      {item.useCount}
                    </Button>
                  </Table.Cell>
                )}
                <Table.Cell className={CELL}>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete ${item.name}`}
                    isDisabled={item.useCount > 0}
                    onPress={() => onDelete(item)}
                  >
                    <DeleteIcon size="small" aria-hidden />
                  </Button>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
