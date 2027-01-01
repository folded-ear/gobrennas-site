import { act, render, screen, userEvent } from "@/test";
import { Input, Table, TextArea, TextField } from "@heroui/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { EditableCell } from "./editable-cell";
import { LabelEditor } from "./label-editor";

type Item = { id: string; name: string; notes: string; labels: string[] };
type Save = (id: string, field: string, value: unknown) => Promise<unknown>;

const SALT = { id: "1", name: "salt", notes: "sea", labels: ["Spice"] };
const FLOUR = { id: "2", name: "flour", notes: "wheat", labels: [] };
const SUGGESTIONS = {
  labels: ["Spice", "Baking", "Produce"],
  isLoading: false,
  hasError: false,
  onRetry: () => {},
};
const FAILURE = "Couldn't save that.";

function Items({ save, onSelect }: { save: Save; onSelect: () => void }) {
  const [items, setItems] = useState<Item[]>([SALT, FLOUR]);
  const saver =
    (id: string, field: keyof Item) => async (value: string | string[]) => {
      await save(id, field, value);
      setItems((all) =>
        all.map((it) => (it.id === id ? { ...it, [field]: value } : it)),
      );
    };
  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content
          aria-label="Items"
          selectionMode="multiple"
          onSelectionChange={onSelect}
          keyboardNavigationBehavior="arrow"
        >
          <Table.Header>
            <Table.Column isRowHeader>Name</Table.Column>
            <Table.Column>Notes</Table.Column>
            <Table.Column>Labels</Table.Column>
          </Table.Header>
          <Table.Body>
            {items.map(({ id, name, notes, labels }) => (
              <Table.Row key={id} id={id}>
                <Table.Cell>
                  <EditableCell
                    label={`Rename ${name}`}
                    value={name}
                    onSave={saver(id, "name")}
                    failure={FAILURE}
                    validate={(it) => (it.trim() ? undefined : "Name it.")}
                    renderField={(field) => (
                      <TextField {...field} aria-label="Name">
                        <Input autoFocus />
                      </TextField>
                    )}
                  >
                    {name}
                  </EditableCell>
                </Table.Cell>
                <Table.Cell>
                  <EditableCell
                    label={`Notes on ${name}`}
                    value={notes}
                    onSave={saver(id, "notes")}
                    failure={FAILURE}
                    renderField={(field) => (
                      <TextField {...field} aria-label="Notes">
                        <TextArea autoFocus />
                      </TextField>
                    )}
                  >
                    {notes}
                  </EditableCell>
                </Table.Cell>
                <Table.Cell>
                  <EditableCell
                    label={`Labels of ${name}`}
                    value={labels}
                    onSave={saver(id, "labels")}
                    failure={FAILURE}
                    renderField={({ value, onChange }) => (
                      <LabelEditor
                        label="Item labels"
                        value={value}
                        onChange={onChange}
                        suggestions={SUGGESTIONS}
                        opensWithList
                      />
                    )}
                  >
                    {labels.join(", ")}
                  </EditableCell>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

function setup(save = vi.fn<Save>(async () => {})) {
  const onSelect = vi.fn();
  render(<Items save={save} onSelect={onSelect} />);
  return { save, onSelect, user: userEvent.setup() };
}

const cell = (name: string) => screen.getByRole("button", { name });
const field = (name: string) => screen.findByRole("textbox", { name });
const labelSearch = () =>
  screen.findByRole("searchbox", { name: "Search item labels" });
const closed = () =>
  vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
const focused = (name: string) =>
  vi.waitFor(() => expect(cell(name)).toHaveFocus());

/** I walk in from outside the table, as a keyboard user must. */
async function enter(user: ReturnType<typeof userEvent.setup>) {
  await user.tab();
  await user.keyboard("{ArrowRight}");
  expect(cell("salt")).toHaveFocus();
}

/** React Aria hands focus back from a closed list a frame later. */
const focusInEditor = () =>
  vi.waitFor(() => {
    expect(screen.queryByRole("searchbox")).toBeNull();
    const dialog = screen.getByRole("dialog");
    expect(
      dialog === document.activeElement ||
        dialog.contains(document.activeElement),
    ).toBe(true);
  });

describe("EditableCell", () => {
  it("moves among cells with arrows", async () => {
    const { user } = setup();
    await enter(user);

    await user.keyboard("{ArrowRight}");
    expect(cell("sea")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(cell("wheat")).toHaveFocus();
  });

  it("opens with Enter, saves with Enter, and returns to its cell", async () => {
    const { user, save, onSelect } = setup();
    await enter(user);

    await user.keyboard("{Enter}");
    expect(await field("Name")).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Rename salt" })).toBeVisible();
    await user.keyboard(" flakes{Enter}");

    await closed();
    expect(save).toHaveBeenCalledExactlyOnceWith("1", "name", "salt flakes");
    await focused("salt flakes");
    await user.keyboard("{ArrowDown}");
    expect(cell("flour")).toHaveFocus();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("opens with a click", async () => {
    const { user, onSelect } = setup();

    await user.click(cell("wheat"));

    expect(await field("Notes")).toHaveFocus();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("saves several lines with Enter too", async () => {
    const { user, save } = setup();
    await user.click(cell("sea"));
    await field("Notes");

    await user.keyboard(", flaky{Enter}");

    await closed();
    expect(save).toHaveBeenCalledExactlyOnceWith("1", "notes", "sea, flaky");
  });

  it("discards with Escape, and returns to its cell", async () => {
    const { user, save } = setup();
    await enter(user);
    await user.keyboard("{Enter}");
    await field("Name");

    await user.keyboard("zzz{Escape}");

    await closed();
    await focused("salt");
    expect(save).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(await field("Name")).toHaveValue("salt");
  });

  it("leaves Escape to an input method that's composing", async () => {
    const { user } = setup();
    await user.click(cell("salt"));
    const name = await field("Name");
    await user.keyboard("zzz");

    // userEvent has no composition API; dispatch the native IME key event.
    act(() => {
      name.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          isComposing: true,
          bubbles: true,
        }),
      );
    });

    expect(screen.getByRole("dialog")).toBeVisible();
    expect(name).toHaveValue("saltzzz");
  });

  it("discards with Cancel, which Tab skips", async () => {
    const { user, save } = setup();
    await user.click(cell("salt"));
    await field("Name");
    await user.keyboard("zzz");

    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel).toHaveAttribute("tabindex", "-1");
    await user.click(cancel);

    await closed();
    expect(save).not.toHaveBeenCalled();
    expect(cell("salt")).toBeVisible();
  });

  it("saves and moves one cell with each Tab", async () => {
    const { user, save } = setup();
    await enter(user);

    await user.keyboard("{Enter}");
    await field("Name");
    await user.keyboard("1{Tab}");
    await focused("sea");
    await user.keyboard("{Enter}");
    await field("Notes");
    await user.keyboard("2{Tab}");
    await focused("Spice");
    await user.keyboard("{ArrowDown}{ArrowLeft}");

    expect(cell("wheat")).toHaveFocus();
    expect(save.mock.calls).toEqual([
      ["1", "name", "salt1"],
      ["1", "notes", "sea2"],
    ]);
  });

  it("saves and moves back with Shift+Tab", async () => {
    const { user, save } = setup();
    await enter(user);
    await user.keyboard("{ArrowRight}{Enter}");
    await field("Notes");

    await user.keyboard("!{Shift>}{Tab}{/Shift}");

    await focused("salt");
    expect(save).toHaveBeenCalledExactlyOnceWith("1", "notes", "sea!");
  });

  it("saves with a click outside", async () => {
    const { user, save } = setup();
    await user.click(cell("salt"));
    await field("Name");
    await user.keyboard("!");

    await user.click(document.body);

    await closed();
    expect(save).toHaveBeenCalledExactlyOnceWith("1", "name", "salt!");
  });

  it("sends nothing when nothing changed", async () => {
    const { user, save } = setup();
    await enter(user);
    await user.keyboard("{Enter}");
    await field("Name");

    await user.keyboard("{Tab}");

    await focused("sea");
    expect(save).not.toHaveBeenCalled();
  });

  it.each(["{Enter}", "{Tab}"])(
    "keeps what was typed when saving with %s fails",
    async (key) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const save = vi.fn<Save>(async () => {});
      save.mockRejectedValueOnce(new Error("offline"));
      const { user } = setup(save);
      await enter(user);
      await user.keyboard("{Enter}");
      await field("Name");

      await user.keyboard(`!${key}`);

      expect(await screen.findByRole("alert")).toHaveTextContent(FAILURE);
      expect(await field("Name")).toHaveValue("salt!");
      expect(await field("Name")).toHaveFocus();
      await user.keyboard("{Enter}");
      await closed();
      await focused("salt!");
      expect(save).toHaveBeenCalledTimes(2);
    },
  );

  it("says why a value can't be saved, without sending it", async () => {
    const { user, save } = setup();
    await user.click(cell("salt"));
    const input = await field("Name");
    await user.clear(input);

    await user.keyboard("{Enter}");

    expect(await screen.findByRole("alert")).toHaveTextContent("Name it.");
    expect(save).not.toHaveBeenCalled();
  });

  it("saves once, and holds the field, while a save is under way", async () => {
    let finish = () => {};
    const save = vi.fn<Save>(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    const { user } = setup(save);
    await user.click(cell("salt"));
    await field("Name");

    await user.keyboard("!{Enter}{Enter}zzz");

    expect(await field("Name")).toHaveValue("salt!");
    expect(await field("Name")).toHaveFocus();
    await act(async () => finish());
    await closed();
    expect(save).toHaveBeenCalledOnce();
  });

  describe("with an editor of several controls", () => {
    it("picks with Enter, then saves and moves with Tab from its list", async () => {
      const { user, save } = setup();
      await enter(user);
      await user.keyboard("{ArrowRight}{ArrowDown}{ArrowRight}");
      await user.keyboard("{Enter}");
      expect(await labelSearch()).toHaveFocus();

      await user.keyboard("bak{ArrowDown}{Enter}");
      expect(save).not.toHaveBeenCalled();
      await user.keyboard("{Shift>}{Tab}{/Shift}");

      await focused("wheat");
      expect(save).toHaveBeenCalledExactlyOnceWith("2", "labels", ["Baking"]);
    });

    it("tabs through its controls before moving on", async () => {
      const { user, save } = setup();
      await user.click(cell("Spice"));
      await labelSearch();
      await user.keyboard("{Escape}");
      await focusInEditor();

      await user.keyboard("{Tab}");
      expect(screen.getByRole("dialog")).toContainElement(
        document.activeElement as HTMLElement,
      );
      expect(screen.getByRole("dialog")).not.toHaveFocus();
      expect(save).not.toHaveBeenCalled();
    });

    it("closes its list, then discards, with Escape", async () => {
      const { user, save } = setup();
      await user.click(cell("Spice"));
      await labelSearch();
      await user.keyboard("bak{ArrowDown}{Enter}");

      await user.keyboard("{Escape}");
      await focusInEditor();
      expect(
        screen.getByRole("dialog", { name: "Labels of salt" }),
      ).toBeVisible();
      await user.keyboard("{Escape}");

      await closed();
      expect(save).not.toHaveBeenCalled();
    });
  });
});
