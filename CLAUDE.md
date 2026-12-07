# LOGS

## Brand

- Brand colours are **terracotta** and **sage**. Use the tokens in `src/index.css`, never raw hex:
  - Terracotta: `--accent` (`#b9552a`); lighter on dark via `--mark-a` (`#d27c54`).
  - Sage: `--sage` (`#7f9a7b` light, `#93ad8f` dark).
- Logo (6a): four-bar mark (terracotta, sage, ink, ink) beside "LOGS" in Cormorant Garamond 600. Markup in `src/components/Nav.tsx`, styles under `.wordmark*` in `src/index.css`, favicon in `public/favicon.svg`.
- Results type (1d): IBM Plex Sans for athlete names and categories, IBM Plex Mono for figures, labels and controls, scoped by `.res-block` in `src/styles/race-results.css`. Names render in title case via `titleCaseName` (`src/lib/nameCase.ts`); stored data stays as published.
- Colour meaning: terracotta marks a **personal best**; sage marks a **podium** (1st–3rd) and **trail** (the trail surface tag has a sage border). Sage is for shapes only (bars, squares), never text: it is about 3:1 on the page background.
- Athlete profile (`src/pages/AthleteProfile.tsx`, `src/styles/athlete-profile.css`): breadcrumb bar, nameplate with summary line and facts, index card, seasons strip, PB tags and podium squares. PB marks, the summary line and best-time card rows are withheld on flagged (shared-name) profiles. PB and podium derivations live in `src/lib/athleteProfileModel.ts` (`isCurrentPB`, `isPodium`, `seasons`).

## Times

- Race times display without leading zeros: `2:19:55`, `47:32`, never `02:19:55` or `00:47:32`. Render every time string through `fmtTime` and every seconds value through `fmtSec` (`src/lib/formatTime.ts`). Stored data keeps the time as published; sorting and maths use `sec`.
