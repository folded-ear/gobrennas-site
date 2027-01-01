import { ColumnsIcon } from "@/components/icons";
import { Button, Dropdown } from "@heroui/react";

/** The columns which can be hidden, by the names they're headed with. */
export const COLUMN_NAMES = {
  id: "ID",
  synonyms: "Synonyms",
  labels: "Labels",
  storeOrder: "Shop",
  duplicateCount: "Dupes",
  firstUse: "First Use",
  useCount: "Uses",
} as const;

export type ColumnId = keyof typeof COLUMN_NAMES;

const COLUMN_IDS = Object.keys(COLUMN_NAMES) as ColumnId[];

export const COLUMNS_AT_FIRST: readonly ColumnId[] = [
  "synonyms",
  "duplicateCount",
  "useCount",
];

type ColumnMenuProps = {
  shown: readonly ColumnId[];
  onChange: (shown: ColumnId[]) => void;
};

/** I choose which columns a table shows. */
export function ColumnMenu({ shown, onChange }: ColumnMenuProps) {
  return (
    <Dropdown>
      <Button isIconOnly variant="ghost" aria-label="Columns">
        <ColumnsIcon aria-hidden />
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label="Columns"
          selectionMode="multiple"
          selectedKeys={shown}
          onSelectionChange={(keys) =>
            onChange(COLUMN_IDS.filter((id) => keys === "all" || keys.has(id)))
          }
        >
          {COLUMN_IDS.map((id) => (
            <Dropdown.Item key={id} id={id} textValue={COLUMN_NAMES[id]}>
              <Dropdown.ItemIndicator />
              {COLUMN_NAMES[id]}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
