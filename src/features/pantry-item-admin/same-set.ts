/** I tell whether two lists hold the same things, in whatever order. */
export function isSameSet(a: readonly string[], b: readonly string[]) {
  const inA = new Set(a);
  const inB = new Set(b);
  return inA.size === inB.size && [...inA].every((it) => inB.has(it));
}
