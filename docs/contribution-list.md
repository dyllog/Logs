# Contribution list

Items the archive can't settle from the sources it holds. This file is the
working list behind a future "Help the archive" (contribution) page. Each
entry says what's wrong, what evidence would settle it and where to send it.
Started 11 Dec 2026.

When an item is settled, record the fix where it belongs (a `verified`,
`disputed` or `setName` entry in `src/data/resultCorrections.json`, a new
source file, or a `raceMeta.ts` record) and move the entry to "Settled" with
the date.

## Queried results

Each is flagged in the results tables (a crimson rule and an "Unverified"
tag, `--flag`), still counted in its field, but never a record, PB, podium or
masters mark until checked. The published time is what's stored.

| Result | Why it's queried | What would settle it |
|---|---|---|
| Heather Brand, Cambridge 10 km 2022, 1st, 33:24, W 70–74 | Age grade ~130%: about 10 minutes faster than the W70 age standard. Won the race outright. Her only result on file. | The organiser (OneTime Sport, event 1003) confirming the right name, age group or time for bib 711. The likeliest cause is a wrong name or category on the entry. |
| Richard Brand, Cambridge 10 km 2022, 2nd, 33:27, M 75–79 | Age grade ~120%, 3 seconds behind Heather Brand. His only result on file. | As above, bib 712. |
| Sarala Meenken, Kerikeri half 2008, 1:46:07, W 75+ | Age grade ~102%. Her only result on file. | Her age on race day, or a second result. |

## Missing or incomplete sources

The race pages' coverage notes come from `public/data/coverage-gaps.json`
(`scripts/buildCoverageGaps.mjs`). These are the other items:

- **Wellington Marathon, marathon 1996–2004.** The half for those years is
  held; the marathon isn't.
- **Rotorua 2026 chip times.** The marathon and half files publish one
  `Time` column (gun), but places follow chip time. A file with both columns
  would let the archive store the official order.
- **Queenstown 2018 marathon chip times.** The organiser's site ranks on net
  time; the file holds only the gun time, so the archive ranks on the
  published Gun Pos.
- **Hawke's Bay women's half record.** The organiser's course-records page
  gives Camille French (2023) as 1:12:03; the 2023 results give 1:14:43.
- **Whanganui 2026.**
- **Race dates for the 2026 editions.**
- **Names that lost a character** (255 left of 360, e.g. "Ferenc Kert?sz"):
  the source printed a "?" for a letter it couldn't encode. 105 were filled on
  11 Dec where the same name is spelled in full elsewhere in the archive, or
  from an O' prefix. The rest have no spelling on file; a runner, club or the
  organiser can supply it (`npm run audit -- --check name.lost-char`).
- **Three garbled names** the bytes can't settle: "Emelie +str÷m" (Tarawera
  21 km 2020, first letter lost), "Mat·ü Karaffa" (same race) and "FRED Y·"
  (Queenstown half 2018).

## Settled

| Item | Settled | How |
|---|---|---|
| Sally Gibbs, Wellington half 2024, 1:22:38, W 60–69 (age grade ~106%) | 11 Dec 2026 | Verified by the site owner on the evidence on file: 17 consistent results 2013–2025. `verified` entry in `resultCorrections.json`; the result now counts for PBs and records. |
| Bernie Portenski, Christchurch half 2010, 1:24:56, W 60–69 (age grade ~103%) | 11 Dec 2026 | Verified by the site owner on the evidence on file: 13 consistent results 1996–2015. `verified` entry in `resultCorrections.json`. |
