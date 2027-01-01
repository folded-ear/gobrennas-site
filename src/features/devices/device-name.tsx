"use client";

import { EditableCell } from "@/components/editable-cell";
import { useMutation } from "@apollo/client/react";
import { Input, TextField } from "@heroui/react";
import { RenameDeviceDocument } from "./__generated__/renameDevice.generated";

type DeviceNameProps = {
  id: string;
  name: string;
};

const fallbackName = (id: string) => `Device ${id}`;

/**
 * I show a device's name, and rename it. A blank name saves as one made from
 * the device's id.
 */
export function DeviceName({ id, name }: DeviceNameProps) {
  const [rename] = useMutation(RenameDeviceDocument);
  const toName = (text: string) => text.trim() || fallbackName(id);

  return (
    <EditableCell
      label={`Rename ${name}`}
      value={name}
      isSame={(a, b) => toName(a) === toName(b)}
      onSave={(next) => rename({ variables: { id, name: toName(next) } })}
      failure="Couldn’t rename the device. Try again."
      renderField={(field) => (
        <TextField {...field} aria-label="Device name">
          <Input autoFocus />
        </TextField>
      )}
    >
      {name}
    </EditableCell>
  );
}
