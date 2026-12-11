# LOGS

## Brand

- Design rules live in `docs/design-system.md`: tokens, type scale, components and interaction states. Read it before changing a page's look, and use its tokens (`--font-*`, `--fs-*`, `--accent-text`, `--sage-text`) over raw values.
- Brand colours are **terracotta** and **sage**. Use the tokens in `src/index.css`, never raw hex:
  - Terracotta: `--accent` (`#b9552a`); lighter on dark via `--mark-a` (`#d27c54`).
  - Sage: `--sage` (`#7f9a7b` light, `#93ad8f` dark).
- Logo (6a): four-bar mark (terracotta, sage, ink, grey `--meta`) beside "LOGS" in Cormorant Garamond 600. Markup in `src/components/Nav.tsx`, styles under `.wordmark*` in `src/index.css`, favicon in `public/favicon.svg`.
- Results type (1d): IBM Plex Sans for athlete names and categories, IBM Plex Mono for figures, labels and controls, scoped by `.res-block` in `src/styles/race-results.css`. Names render in title case via `titleCaseName` (`src/lib/nameCase.ts`); stored data stays as published.
- Colour meaning: crimson (`--flag`) marks a **queried result** (unverified: a crimson rule down the row, a faint wash and an "Unverified" tag; open items in `docs/contribution-list.md`); never use it for anything else. Terracotta marks a **personal best**; sage marks a **podium** (1st–3rd) and **trail** (the trail surface tag has a sage border). Sage is for shapes only (bars, squares), never text: it is about 3:1 on the page background. One exception: "Running:" in the landing headline (`.lp-hero-run`) is set in `--sage-text`, the darker sage made for text (≥ 4.5:1).
- Athlete profile (`src/pages/AthleteProfile.tsx`, `src/styles/athlete-profile.css`): breadcrumb bar, nameplate with summary line and facts, index card, seasons strip, PB tags and podium squares. PB marks, the summary line and best-time card rows are withheld on flagged (shared-name) profiles. PB and podium derivations live in `src/lib/athleteProfileModel.ts` (`isCurrentPB`, `isPodium`, `seasons`).
- Race page podium (`RecordPodium` in `src/components/RacePageSections.tsx`, styles under `.podium*` in `src/styles/race-page.css`): the three fastest men's and women's performances on file per distance (an athlete can hold more than one place), from `race-insights` `top` lists. Sage step blocks; labelled "on file", never as course records.
- Breadcrumb bar: shared `.crumb-bar` in `src/index.css` (athlete profile, calculator). Centre group takes `.mid.hide-mobile`.
- Pace calculator (`src/pages/Calculator.tsx`, `src/styles/calculator.css`): breadcrumb, serif nameplate, inputs as an index card (sticky rail, terracotta "Driving" bar on the live input), projection band, splits and Riegel equivalents. The given distance in the equivalents table takes a sage square.

## Times

- Second published time (chip or gun): stored as `netSec`/`gunSec` by `scripts/lib/secondTime.mjs`; shown via `ResultTime` (hover/tap) and the gun/chip switch (`src/lib/secondTime.ts`, `useClockView`), only where ≥ 95% of rows have it. Chip order is labelled unofficial; PBs, records and podiums use the official time only.
- Race times display without leading zeros: `2:19:55`, `47:32`, never `02:19:55` or `00:47:32`. Render every time string through `fmtTime` and every seconds value through `fmtSec` (`src/lib/formatTime.ts`). Stored data keeps the time as published; sorting and maths use `sec`.
