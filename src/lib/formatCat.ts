/**
 * A stored category as shown in a results table (docs/display-standard.md §6).
 *
 * The stored value stays as published. Shown: a bare "Open" with no gender
 * (Kerikeri, Wellington 1996 and 2002) says nothing a reader can use, so it
 * reads "—", like any result with no category. Decided 11 Dec 2026.
 */
export function fmtCat(cat: string | null | undefined): string {
  const c = (cat ?? '').trim();
  if (!c || /^open$/i.test(c)) return '—';
  return c;
}
