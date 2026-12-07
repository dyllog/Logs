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
8. **/races index.** One entry in `RACES`, `src/pages/Races.tsx`
   (needs year first held, number of editions, date, map position).
9. **Gaps and provenance.** Missing editions go in
   `scripts/buildCoverageGaps.mjs`; anything unusual about the source goes in
   `Race Files/_sources/DATA-SOURCES.md`.
10. **Rebuild and verify.** `npm run generate`, then
    `node scripts/verifyMultiEventSplit.mjs`,
    `node scripts/verifySlugContinuity.mjs` and `npx vite build`. Open the page
    and check every distance and year loads.
11. **Tick it off** in `TODO.md`.
