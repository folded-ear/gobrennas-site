import { EditableCell } from "@/components/editable-cell";
import type { FragmentType } from "@apollo/client";
import { useFragment, useMutation } from "@apollo/client/react";
import { Input, TextField } from "@heroui/react";
import {
  type NameCellFragment,
  NameCellFragmentDoc,
  RenamePantryItemDocument,
} from "./__generated__/nameCell.generated";

/** I show a pantry item's name, and rename it. */
export function NameCell({ item }: { item: FragmentType<NameCellFragment> }) {
  const { data, complete } = useFragment({
    fragment: NameCellFragmentDoc,
    from: item,
  });
  const [rename] = useMutation(RenamePantryItemDocument);
  if (!complete) return null;
  const { id, name } = data;

  return (
    <EditableCell
      label={`Rename ${name}`}
      value={name}
      isSame={(a, b) => a.trim() === b.trim()}
      validate={(next) => (next.trim() ? undefined : "An item needs a name.")}
      onSave={(next) => rename({ variables: { id, name: next.trim() } })}
      failure="Couldn’t rename the item. Try again."
      renderField={(field) => (
        <TextField {...field} aria-label="Name">
          <Input autoFocus />
        </TextField>
      )}
    >
      {name}
    </EditableCell>
  );
}
