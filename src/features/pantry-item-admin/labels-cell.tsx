import { EditableCell } from "@/components/editable-cell";
import { LabelEditor, type LabelSuggestions } from "@/components/label-editor";
import type { FragmentType } from "@apollo/client";
import { useFragment, useMutation } from "@apollo/client/react";
import {
  type LabelsCellFragment,
  LabelsCellFragmentDoc,
  SetPantryItemLabelsDocument,
} from "./__generated__/labelsCell.generated";
import { isSameSet } from "./same-set";

type LabelsCellProps = {
  item: FragmentType<LabelsCellFragment>;
  suggestions: LabelSuggestions;
};

/** I show a pantry item's labels, and edit them. */
export function LabelsCell({ item, suggestions }: LabelsCellProps) {
  const { data, complete } = useFragment({
    fragment: LabelsCellFragmentDoc,
    from: item,
  });
  const [setLabels] = useMutation(SetPantryItemLabelsDocument, {
    // Saving creates any label that's new.
    update: (cache) => {
      cache.evict({ id: "ROOT_QUERY", fieldName: "labels" });
    },
  });
  if (!complete) return null;
  const { id, name } = data;
  const labels = data.labels ?? [];

  return (
    <EditableCell
      label={`Labels of ${name}`}
      value={labels}
      isSame={isSameSet}
      onSave={(next) => setLabels({ variables: { id, labels: next } })}
      failure="Couldn’t save the labels. Try again."
      renderField={({ value, onChange }) => (
        <LabelEditor
          label="Pantry labels"
          value={value}
          onChange={onChange}
          suggestions={suggestions}
          opensWithList
        />
      )}
    >
      {labels.join(", ")}
    </EditableCell>
  );
}
