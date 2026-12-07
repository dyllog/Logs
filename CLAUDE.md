# LOGS

## Brand

- Brand colours are **terracotta** and **sage**. Use the tokens in `src/index.css`, never raw hex:
  - Terracotta: `--accent` (`#b9552a`); lighter on dark via `--mark-a` (`#d27c54`).
  - Sage: `--sage` (`#7f9a7b` light, `#93ad8f` dark).
- Logo (6a): four-bar mark (terracotta, sage, ink, ink) beside "LOGS" in Cormorant Garamond 600. Markup in `src/components/Nav.tsx`, styles under `.wordmark*` in `src/index.css`, favicon in `public/favicon.svg`.
- Results type (1d): IBM Plex Sans for athlete names and categories, IBM Plex Mono for figures, labels and controls, scoped by `.res-block` in `src/styles/race-results.css`. Names render in title case via `titleCaseName` (`src/lib/nameCase.ts`); stored data stays as published.
