# LOGS

## Brand

- Design rules live in `docs/design-system.md`: tokens, type scale, components and interaction states. Read it before changing a page's look, and use its tokens (`--font-*`, `--fs-*`, `--accent-text`, `--sage-text`) over raw values.
- Brand colours are **terracotta** and **sage**. Use the tokens in `src/index.css`, never raw hex:
  - Terracotta: `--accent` (`#b9552a`); lighter on dark via `--mark-a` (`#d27c54`).
  - Sage: `--sage` (`#7f9a7b` light, `#93ad8f` dark).
- Logo (6b, Dec 2026): four-bar mark (terracotta, sage, ink, grey `--meta`; bars as thick as the gaps, widths 326/246/301/177, an inline SVG about the height of the caps) beside "LOGS" in Cormorant Garamond 700. Markup in `src/components/Nav.tsx`, styles under `.wordmark*` in `src/index.css`, favicon in `public/favicon.svg`.
- Results type (1d): IBM Plex Sans for athlete names and categories, IBM Plex Mono for figures, labels and controls, scoped by `.res-block` in `src/styles/race-results.css`. Names render in title case via `titleCaseName` (`src/lib/nameCase.ts`); stored data stays as published.
- Colour meaning: crimson (`--flag`) marks a **queried result** (unverified: a crimson rule down the row, a faint wash and an "Unverified" tag; open items in `docs/contribution-list.md`); never use it for anything else. Terracotta marks a **personal best**; sage marks a **podium** (1st–3rd) and **trail** (the trail surface tag has a sage border). Sage is for shapes only (bars, squares), never text: it is about 3:1 on the page background. One exception: "Running:" in the landing headline (`.lp-hero-run`) is set in `--sage-text`, the darker sage made for text (≥ 4.5:1).
- Athlete profile (`src/pages/AthleteProfile.tsx`, `src/styles/athlete-profile.css`): breadcrumb bar, nameplate with summary line and facts, index card, seasons strip, PB tags and podium squares. PB marks, the summary line and best-time card rows are withheld on flagged (shared-name) profiles. PB and podium derivations live in `src/lib/athleteProfileModel.ts` (`isCurrentPB`, `isPodium`, `seasons`). Type is 1c: Newsreader and Public Sans, no monospace, scoped to `.athlete-profile` (roles listed at the top of `athlete-profile.css`).
- Race page podium (`RecordPodium` in `src/components/RacePageSections.tsx`, styles under `.podium*` in `src/styles/race-page.css`): the three fastest men's and women's performances on file per distance (an athlete can hold more than one place), from `race-insights` `top` lists. Sage step blocks; labelled "on file", never as course records.
- Breadcrumb bar: shared `.crumb-bar` in `src/index.css` (athlete profile, calculator). Centre group takes `.mid.hide-mobile`.
- Pace calculator (`src/pages/Calculator.tsx`, `src/styles/calculator.css`): breadcrumb, serif nameplate, inputs as an index card (sticky rail, terracotta "Driving" bar on the live input), projection band, splits and Riegel equivalents. The given distance in the equivalents table takes a sage square.

## Times

- Second published time (chip or gun): stored as `netSec`/`gunSec` by `scripts/lib/secondTime.mjs`; shown via `ResultTime` (hover/tap) and the gun/chip switch (`src/lib/secondTime.ts`, `useClockView`), only where ≥ 95% of rows have it. Chip order is labelled unofficial; PBs, records and podiums use the official time only.
- Race times display without leading zeros: `2:19:55`, `47:32`, never `02:19:55` or `00:47:32`. Render every time string through `fmtTime` and every seconds value through `fmtSec` (`src/lib/formatTime.ts`). Stored data keeps the time as published; sorting and maths use `sec`.

## Results data: every figure follows the files

Whenever race result files are supplied (a new race or a new edition), update every figure on the site that is counted or derived from results, by default and in the same change. Nothing is "results only". The order is in `docs/ADDING-A-RACE.md` (part C for a new edition). In short:

1. **Convert** the files (`node scripts/csvToJson.mjs` for Auckland, which also runs in `generate` and re-converts any year whose CSV has changed, so a corrected export is just dropped over the old one; `node scripts/roadToJson.mjs <family>` for the road families; the family's own converter otherwise). Profile them first: row counts against earlier years, last finisher's time, DNF/DQ rows present. A cut-off export goes in `scripts/buildCoverageGaps.mjs`, the race's averages note and `Race Files/_sources/DATA-SOURCES.md`, and is reported to Dylan.
2. **Run `npm run generate`**. It regenerates the year tables and stats, athlete profiles (new athletes, PBs, starts), search, race insights (editions, finishers, longevity), the home page scale strip (`siteStats.ts`), the home page boards and featured athlete (`landingFigures.ts`), the home page "Recently added to the record" panel (`scripts/buildResultsLedger.mjs`: one entry per new or changed results file, plus any course record set at that edition), and the `/races` counts. Commit `src/data/resultsLedger.json` with the results so the panel keeps its dates.
3. **Fix what `scripts/auditDerivedFigures.mjs` reports.** It fails the build when a hand-kept figure has fallen behind the files: a source year not converted, a year table missing a year or disagreeing on finishers, a course record beaten by a later finish on file, or a "next edition" date (race page, `/races` row) that is already on file. With that date, also raise the editions count (`INDEX_NOTES` in `src/data/raceIndex.ts`; `race` in `src/data/logsData.ts` for Auckland) and add the race day to `src/data/raceDates.ts`.
4. **Report to Dylan** what changed: finishers added, new course records (with the previous mark), and anything that needs confirming.

**Privacy.** `public/data/results-*.json` is restricted source: the build publishes it only through the projection in `scripts/lib/publicData.mjs`, which redacts withheld names, and `scripts/verifyPublicBuild.mjs` fails the build if `dist/` holds one (`docs/public-data-privacy.md`). Never print a withheld name in a log, message or generated file.

Never paste per-year stats, counts or leaderboards by hand: make the script that writes them derive them. Never add an entry to the audit's `BACKLOG`; a new problem is fixed, or goes in `ACCEPTED` with a reason someone can check.
