"use client";

import { Button, Popover } from "@heroui/react";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { FocusScope, useFocusManager } from "react-aria";

const ENTER = "Enter";
const ESCAPE = "Escape";
const TAB = "Tab";

/** The key a table moves among its cells with. */
type Move = "ArrowLeft" | "ArrowRight";

/** What a field being edited is given. */
export type EditableField<T> = {
  value: T;
  onChange: (value: T) => void;
  isReadOnly: boolean;
};

type EditableCellProps<T> = {
  /** Names my editor, e.g. "Rename salt". */
  label: string;
  /** What editing starts from. */
  value: T;
  onSave: (value: T) => Promise<unknown>;
  /** What to say when saving fails. */
  failure: string;
  /** Whether two values are the same, so there's nothing to save. */
  isSame?: (a: T, b: T) => boolean;
  /** Why a value can't be saved, if it can't. */
  validate?: (value: T) => string | undefined;
  /** The field to edit with, which should take focus. */
  renderField: (field: EditableField<T>) => ReactNode;
  /** What I show while not being edited. */
  children?: ReactNode;
};

/**
 * I am the content of a table cell which opens an editor when pressed. Enter,
 * Tab, and clicking elsewhere save; Tab also moves to the next cell. Escape
 * and Cancel discard. I stay open when saving fails.
 *
 * My table must set `keyboardNavigationBehavior="arrow"`.
 */
export function EditableCell<T>({
  label,
  value,
  onSave,
  failure,
  isSame = Object.is,
  validate,
  renderField,
  children,
}: EditableCellProps<T>) {
  const button = useRef<HTMLButtonElement>(null);
  const saving = useRef(false);
  const move = useRef<Move>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [returns, setReturns] = useState(0);

  useEffect(() => {
    if (move.current === null) return;
    const key = move.current;
    move.current = null;
    // The table loses its place if anything else moves focus among its cells.
    button.current?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  }, [returns]);

  function open() {
    setDraft(value);
    setProblem(undefined);
    setIsOpen(true);
  }

  function close(then: Move | null = null) {
    move.current = then;
    setIsOpen(false);
  }

  async function save(then: Move | null = null) {
    if (saving.current) return;
    if (isSame(draft, value)) {
      close(then);
      return;
    }
    const invalid = validate?.(draft);
    setProblem(invalid);
    if (invalid !== undefined) return;
    saving.current = true;
    setPending(true);
    try {
      await onSave(draft);
      close(then);
    } catch (error) {
      console.error(failure, error);
      setProblem(failure);
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <div
      className="contents"
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (!isOpen || event.key !== ESCAPE) return;
        event.stopPropagation();
        if (!saving.current) close();
      }}
    >
      <Popover
        isOpen={isOpen}
        onOpenChange={(next) => {
          if (next) open();
          else void save();
        }}
      >
        <Button
          ref={button}
          variant="ghost"
          size="sm"
          className="w-full min-w-0 justify-start font-normal"
          onFocus={() => {
            // Moving on waits for the table to note that focus came back.
            if (move.current !== null) setReturns((count) => count + 1);
          }}
        >
          <span className="truncate">
            {children || <span className="sr-only">{label}</span>}
          </span>
        </Button>
        {/* Dismissing saves, but Escape doesn't, so I handle it above. */}
        <Popover.Content isKeyboardDismissDisabled placement="bottom start">
          <Popover.Dialog aria-label={label}>
            <FocusScope>
              <EditorForm
                isPending={pending}
                onDone={(then) => void save(then)}
              >
                {renderField({
                  value: draft,
                  onChange: (next) => {
                    if (pending) return;
                    setDraft(next);
                    setProblem(undefined);
                  },
                  isReadOnly: pending,
                })}
                {problem !== undefined && (
                  <p role="alert" className="text-sm text-danger">
                    {problem}
                  </p>
                )}
                <Button
                  excludeFromTabOrder
                  size="sm"
                  variant="tertiary"
                  className="self-end"
                  isDisabled={pending}
                  onPress={() => close()}
                >
                  Cancel
                </Button>
              </EditorForm>
            </FocusScope>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </div>
  );
}

type EditorFormProps = {
  isPending: boolean;
  onDone: (then?: Move) => void;
  children: ReactNode;
};

/**
 * I hold an editor's controls, and say when the keyboard is done with them:
 * Enter, or Tab past either end or from a popover one of them opened.
 */
function EditorForm({ isPending, onDone, children }: EditorFormProps) {
  const focus = useFocusManager();
  const caretPlaced = useRef(false);

  function tab(event: KeyboardEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const options = { tabbable: true };
    const isInside = event.currentTarget.contains(event.target as Node);
    const next =
      isInside &&
      (event.shiftKey
        ? focus?.focusPrevious(options)
        : focus?.focusNext(options));
    if (!next) onDone(event.shiftKey ? "ArrowLeft" : "ArrowRight");
  }

  return (
    <form
      aria-busy={isPending}
      className="flex flex-col gap-xs"
      onFocus={({ target }) => {
        if (caretPlaced.current) return;
        caretPlaced.current = true;
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement
        ) {
          const end = target.value.length;
          target.setSelectionRange(end, end);
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        onDone();
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === TAB) tab(event);
        if (
          event.key === ENTER &&
          event.target instanceof HTMLTextAreaElement
        ) {
          event.preventDefault();
          onDone();
        }
      }}
    >
      {children}
    </form>
  );
}
