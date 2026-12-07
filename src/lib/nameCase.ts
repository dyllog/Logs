/**
 * Display-only title case for athlete names, which most sources publish in
 * caps (`TAISHIRO KAWANO` → `Taishiro Kawano`). Stored data, slugs and search
 * matching keep the original string; apply this only where a name is rendered.
 *
 * - Capitalises after a space, hyphen or apostrophe: `O'BRIEN` → `O'Brien`,
 *   `SMITH-JONES` → `Smith-Jones`.
 * - `Mc` prefixes: `MCDONALD` → `McDonald`. `Mac` is left alone, because too
 *   many plain names start with it (Mack, Macey, Machin).
 * - Particles are not lowered: `VAN DER BERG` → `Van Der Berg`.
 * - A name that already has any lowercase letter is passed through untouched.
 */
export function titleCaseName(s: string): string {
  if (!s || /\p{Ll}/u.test(s)) return s;
  return s
    .toLowerCase()
    .replace(/(^|[\s'’-])(\p{Ll})/gu, (_m, a: string, b: string) => a + b.toUpperCase())
    .replace(/(^|[\s'’-])Mc(\p{Ll})/gu, (_m, a: string, b: string) => `${a}Mc${b.toUpperCase()}`);
}
