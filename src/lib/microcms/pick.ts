// Locale resolver for the _ja/_en/_zh/_es/_ko suffix scheme.
// Empty/absent translations fall back to ja — same principle as the R2-2a UI dictionary.
export function pick<T extends object>(entry: T, base: string, locale: string): string {
  const rec = entry as Record<string, unknown>;
  const localized = rec[`${base}_${locale}`];
  const fallback = rec[`${base}_ja`];
  return (localized ?? fallback ?? '') as string;
}
