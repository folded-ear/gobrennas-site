import type { Key, Selection, SortDescriptor } from "@heroui/react";

/** Which pantry items are listed, in what order, and which are selected. */
export type ListState = {
  /** What's in the search box, perhaps not searched for yet. */
  readonly text: string;
  readonly query: string;
  readonly sort: SortDescriptor;
  /** The cursor each page after the first started from. */
  readonly cursors: readonly string[];
  /** As the table gave it, since it notes where a range would start. */
  readonly selected: ReadonlySet<Key>;
};

const NONE: ReadonlySet<Key> = new Set();

export const INITIAL_LIST_STATE: ListState = {
  text: "",
  query: "",
  sort: { column: "name", direction: "ascending" },
  cursors: [],
  selected: NONE,
};

const DUPLICATES_PREFIX = "duplicates:";
/** Counts are sorted to find the biggest. */
const MOST_FIRST: ReadonlySet<Key> = new Set(["duplicateCount", "useCount"]);

const FIRST_PAGE = { cursors: [], selected: NONE };

export function typeText(state: ListState, text: string): ListState {
  return { ...state, text };
}

/** I search for what has been typed. */
export function search(state: ListState): ListState {
  if (state.text === state.query) return state;
  return { ...state, ...FIRST_PAGE, query: state.text };
}

export function findDuplicates(state: ListState, id: string): ListState {
  return search(typeText(state, DUPLICATES_PREFIX + id));
}

/** I return the id of the item whose duplicates are listed, if any. */
export function duplicatesOf({ query }: ListState): string | undefined {
  return query
    .split(/\s+/)
    .find((term) => term.startsWith(DUPLICATES_PREFIX))
    ?.slice(DUPLICATES_PREFIX.length);
}

export function sort(state: ListState, by: SortDescriptor): ListState {
  const isNewColumn = by.column !== state.sort.column;
  return {
    ...state,
    ...FIRST_PAGE,
    sort:
      isNewColumn && MOST_FIRST.has(by.column)
        ? { ...by, direction: "descending" }
        : by,
  };
}

export function nextPage(state: ListState, endCursor: string): ListState {
  return {
    ...state,
    cursors: [...state.cursors, endCursor],
    selected: NONE,
  };
}

export function previousPage(state: ListState): ListState {
  return { ...state, cursors: state.cursors.slice(0, -1), selected: NONE };
}

export function deselect(state: ListState, ids: readonly string[]): ListState {
  const gone = new Set<Key>(ids);
  return {
    ...state,
    selected: new Set([...state.selected].filter((id) => !gone.has(id))),
  };
}

/** I select among the rows shown, which are all that "all" means. */
export function select(
  state: ListState,
  selection: Selection,
  shownIds: readonly string[],
): ListState {
  return {
    ...state,
    selected: selection === "all" ? new Set(shownIds) : selection,
  };
}
