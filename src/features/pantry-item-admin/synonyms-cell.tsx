import { EditableCell } from "@/components/editable-cell";
import type { FragmentType } from "@apollo/client";
import { useFragment, useMutation } from "@apollo/client/react";
import { TextArea, TextField } from "@heroui/react";
import {
  SetPantryItemSynonymsDocument,
  type SynonymsCellFragment,
  SynonymsCellFragmentDoc,
} from "./__generated__/synonymsCell.generated";
import { formatSynonyms, isSameSynonyms, parseSynonyms } from "./synonyms";

/** I show a pantry item's synonyms, and edit them as text. */
export function SynonymsCell({
  item,
}: {
  item: FragmentType<SynonymsCellFragment>;
}) {
  const { data, complete } = useFragment({
    fragment: SynonymsCellFragmentDoc,
    from: item,
  });
  const [setSynonyms] = useMutation(SetPantryItemSynonymsDocument);
  if (!complete) return null;
  const { id, name } = data;
  const text = formatSynonyms(data.synonyms ?? []);

  return (
    <EditableCell
      label={`Synonyms of ${name}`}
      value={text}
      isSame={isSameSynonyms}
      onSave={(next) =>
        setSynonyms({ variables: { id, synonyms: parseSynonyms(next) } })
      }
      failure="Couldn’t save the synonyms. Try again."
      renderField={(field) => (
        <TextField {...field} aria-label="Synonyms, separated by commas">
          <TextArea autoFocus rows={3} className="w-xs max-w-full" />
        </TextField>
      )}
    >
      {text}
    </EditableCell>
  );
}
