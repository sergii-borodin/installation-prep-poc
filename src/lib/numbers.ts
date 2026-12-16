/** The next free number like SO-1005: one above the highest in use, or `first`. */
export function nextNumber(used: string[], prefix: string, first: number): string {
  const numbers = used
    .filter((value) => value.startsWith(prefix))
    .map((value) => Number(value.slice(prefix.length)))
    .filter(Number.isFinite);
  return `${prefix}${Math.max(first - 1, ...numbers) + 1}`;
}
