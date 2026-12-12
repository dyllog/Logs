# Adding a race to LOGS

What's needed to take a new race from raw files to a live race page. Part A is
what Dylan supplies; part B is the build work. A race page does not ship with
invented details: where something isn't known, the field is left out and the
page renders without it.

---

## A. Information required from Dylan

### A1. Results files — REQUIRED

| | |
|---|---|
| **What** | One file per distance per year, as the organiser published it. CSV preferred; PDF accepted. |
| **Naming** | `{Distance} Results - {YYYY}.csv`, e.g. `Half Results - 2025.csv`, `10K Results - 2025.csv`. All-distance files: `All Results - {YYYY}.pdf`. |
| **Where** | `Race Files/{Race Name}/` — one flat folder per race. |
| **Also send** | Any all-distance PDF the organiser publishes even when CSVs exist: it's the cross-check that catches export errors (Taupō and Huntly both shipped duplicate files under the wrong distance). |
| **Tell me** | Any year you know is missing, cancelled (e.g. COVID), or had a different course/distance. |

Columns the converter needs: position, name, time. Strongly wanted: bib,
gender, category/age group. Nice to have: net/chip time alongside gun time,
club, nationality, exact age.

### A2. Race page details

| Field | Required? | Example (Hamilton) | Notes |
|---|---|---|---|
| Official race name | **Required** | Hamilton Half Marathon | Plus any sponsor/former names, used as search aliases ("Harcourts Half Marathon") |
| Race website / entry URL | **Required** | hamiltonhalfmarathon.co.nz/enter-here.html | If the site blocks automated reading, paste the course and history text |
| City and region | **Required** | Hamilton, Waikato | Drives the eyebrow and location rows |
| Distances currently offered | **Required** | 21.1 km, 10 km, 5 km | Include walk-only events so they're excluded on purpose |
| Next edition date | Wanted | 14 Mar 2027 | A year alone is fine |
| Start/finish venue | Wanted | Hamilton Gardens | |
| Course description | Wanted | Riverside paths, flat with small undulations | The organiser's own words are best |
| Surface | Wanted | Sealed road and paved path | |
| **Year first held** | Wanted | *unknown for Hamilton* | Needed for the /races index ("Est.") and for spotting missing early years |
| **Number of editions** | Wanted | *unknown for Hamilton* | Needed for the /races index |
| History / character | Optional | Founding story, notable winners | |
| Timing basis | Wanted | Chip ("mat") time | Gun vs chip affects cross-race comparison; the archive records which |
| Course records (men & women) | Optional | — | Only if the organiser publishes them, or the archive holds every edition on the current course. Otherwise the page says "not yet confirmed" |
| Elevation profile | Optional | — | Only from a GPX or official profile. Never estimated |
| Course changes over the years | Optional | — | Tells us whether one record or profile covers every year held |
| Organiser | Optional | First Tier Sports Productions | |

---

## B. Build checklist

**Automatic on every `npm run generate` (and so on every deploy):** the
Auckland conversion, athlete pages (new athletes created, existing ones
re-linked to their new results, PBs and starts), search, race insights, the
home page figures (results, races tracked, athletes, course records), the home
page boards and featured athlete (`scripts/buildLandingFigures.mjs`), the home
page "Recently added" panel (`scripts/buildResultsLedger.mjs`; commit
`src/data/resultsLedger.json`) and the
`/races` index and its hero figures. **Checked:** the build fails if a results
file, race page, search entry or map position is missing for any race
(`scripts/auditRaceRegistry.mjs`), or if a hand-kept figure has fallen behind
the results on file (`scripts/auditDerivedFigures.mjs`, see part C).

Done in this order; each step has a check.

1. **Sources in place.** Files in `Race Files/{Race Name}/`, named per A1.
   `npm run check:encoding` reports no new problem files.
2. **Profile the files.** Row counts, column headers, category spellings,
   non-numeric positions (DNF/DSQ), duplicate files (`md5sum`), appended
   top-10 tables. If an all-distance PDF exists, compare it row by row against
   the CSVs (position, bib, time).
3. **Register the family.** Add an entry to `ROAD_FAMILIES` in
   `scripts/roadToJson.mjs`: one distance per event, and a comment recording
   anything surprising (timing basis, distance label changes, export errors).
4. **Convert.** `node scripts/roadToJson.mjs {key}` — must finish with
   "no warnings". Check the per-year winners and medians it prints look right.
5. **Register the events.** One line per distance in `src/data/roadEvents.mjs`
   (this makes search results link to the page).
6. **Search directory.** One line per distance in `src/data/raceDirectory.ts`,
   with aliases for former or sponsor names.
7. **Race page.** One entry in `RACE_META`, `src/data/raceMeta.ts`, plus its
   ids in `RaceResultsId`. Fill in only what part A supplied.
8. **Map position.** One line in `PLACE_OF`, `src/data/racePlaces.mjs`, plus a
   `PLACES` entry if the town is new. The `/races` row itself needs no edit:
   the index is derived from `RACE_META` (`src/data/raceIndex.ts`). Optional:
   an `INDEX_NOTES` entry there for the year first held, total editions held
   and a tagline. Without one, the row shows the first year on file, editions
   on file and the race's epithet.
9. **Gaps and provenance.** Missing editions go in
   `scripts/buildCoverageGaps.mjs`; anything unusual about the source goes in
   `Race Files/_sources/DATA-SOURCES.md`.
10. **Rebuild and verify.** `npm run generate`. It rebuilds athlete pages,
    search, race insights and the home page figures from every results file,
    and `scripts/auditRaceRegistry.mjs` stops it with a list of what to add if
    any step above was missed. The last step, `scripts/auditArchive.mjs
    --strict`, prints the archive audit and **fails the build** when any check
    counts more findings than `scripts/auditBaseline.json` allows. A new race
    that brings a new finding therefore stops `npm run build` until it is dealt
    with (`npm run audit` prints the same report without failing).
    Explain any genuine oddity in `src/data/auditExceptions.json` rather than
    raising the baseline. A wrong or doubtful single result is corrected or
    verified in `src/data/resultCorrections.json`, with its source; never by
    editing the results JSON (see `docs/proposal-result-corrections.md`). Then `node scripts/verifySlugContinuity.mjs` and
    `npx vite build`. Open the page and check every distance and year loads.
11. **Tick it off** in `TODO.md`.

---

## C. A new edition of a race already on the site

The same rule as a new race: every figure derived from results moves with the
files, in the same change.

1. **Files in place**, named per A1, in the race's folder. Profile them against
   the previous year: row count, last finisher's time, DNF/DQ rows, duplicates.
   A file that stops short (an export cut-off) is kept, and recorded in
   `scripts/buildCoverageGaps.mjs`, the race's `averagesNote` in RACE_META and
   `Race Files/_sources/DATA-SOURCES.md`.
2. **Convert.** Auckland: nothing to do, `generate` runs `scripts/csvToJson.mjs`,
   which converts any year without a results file or whose CSV changed since
   it was converted (hashes in `Race Files/_sources/converted-auckland.json`),
   and rewrites `src/data/aucklandData.ts`. Road families: `node scripts/roadToJson.mjs {key}`.
   Others: the family's converter, and its data file's year list and stats.
3. **`npm run generate`.** Then fix everything `auditDerivedFigures.mjs`
   reports. It covers the figures a person has to confirm:
   - **Course records** beaten by a finish on file: update the record, its
     `previous` and its progression (Auckland: `DISTANCE_OPTIONS`,
     `recordsMen`/`recordsWomen` in `src/data/logsData.ts`; others: RACE_META).
     Confirm a big jump against the organiser before publishing.
   - **Next edition** dates now on file: set the next one (a year alone is
     fine), raise the editions count in `INDEX_NOTES` (and `race.editions` for
     Auckland), and add the race day to `src/data/raceDates.ts` with its source.
   - **Year tables** missing the year or disagreeing on finisher counts.
4. **Verify**: `node scripts/verifyMultiEventSplit.mjs`,
   `node scripts/verifySlugContinuity.mjs`, `npx vite build`; open the race page
   and check the new year loads at every distance.
5. **Report** finishers added, new records (with the old mark) and anything
   left to confirm.
