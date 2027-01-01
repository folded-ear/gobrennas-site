import { useCallback, useState } from "react";

/** How tall a row is, as is the heading row. Keep them the same. */
export const ROW_HEIGHT = "h-9";
const ROW_REM = 2.25;
/** What the table adds around its rows. */
const MARGIN_REM = 0.25;
const MIN_ROWS = 5;

/** I say how many rows fit below a heading, in an area this tall. */
export function rowsThatFit(height: number, remPixels: number): number {
  const forRows = height / remPixels - MARGIN_REM - ROW_REM;
  return Math.max(MIN_ROWS, Math.floor(forRows / ROW_REM));
}

/**
 * I return how many rows fit in an element, and the ref to give it. I measure
 * once, when it first appears, and have no size until then.
 */
export function usePageSize() {
  const [size, setSize] = useState<number>();
  const measure = useCallback((element: HTMLElement | null) => {
    if (element === null) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    setSize((known) => known ?? rowsThatFit(element.clientHeight, rem || 16));
  }, []);
  return [size, measure] as const;
}
