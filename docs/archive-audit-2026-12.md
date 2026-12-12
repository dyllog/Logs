# LOGS — Archive quality audit, baseline report

Date: 9 Dec 2026 · Branch `claude/dreamy-carson-xz13o5` @ `db05ad2` · Read-only audit: no data or code was changed in producing it.
Method: read every script in the generate chain and the standalone checkers; ran `npm run generate`, every verifier, `tsc`, `eslint` and `vite build` on a **scratch copy** of the repo; profiled all 726 `public/data/results-*.json` files (517,203 rows) with throwaway read-only scripts.

---

## 1. Inventory of existing checks

### 1a. Run on every `npm run generate` (and so every `npm run build`)

| Script | What it checks | Output / meaning | Blocks build? |
|---|---|---|---|
| `scripts/buildWmaTables.mjs` | Parses the WMA 2025 road age-grading workbooks; cross-checks 332 cells per sex against the age-factor sheet | `src/data/wmaRoad2025.json`; lists known source discrepancies | Only on parse failure |
| `scripts/checkCategoryDistributions.mjs` | Per file: (A) implausible modal age band, (B) one narrow band >60% of a sex, (C) big field with <4 bands, (D) any category string not in `KNOWN_CAT_SHAPES` | Console warnings. **Today: 25** (Old Ghost "Vet/Super Vet", Nelson "70 plus", Waterfront times in the category field, Buller "0–19", CHC "M??", Ring of Fire concentration) | **No** (warn only) |
| `scripts/buildAthleteCanon.mjs` | Identity resolution: exact `nameKey` + gender blocks; registry aliases; manual `merge`/`splits`; stable slugs; fuzzy candidate pairs (Jaro-Winkler ≥0.92 or first-name prefix) with plausibility notes; nationality coverage and malformed codes | `src/data/athleteCanon.json` (committed), profile shards, `athlete-review-queue.csv` and `athlete-canon-report.json` (gitignored). **Today:** 229,290 athletes, 89,470 multi-race, **25,614 fuzzy pairs**, **61.0 % single-result**, 13 malformed nationality values | No |
| `scripts/flagInconsistentClusters.mjs` | Every multi-race cluster: same-edition-twice (impossible), same-year disjoint age bands (Tier 1), birth-window incompatibility, performance gap >1.6×, nationality mismatch (Tier 2). Stamps `knownMultiPerson` + `conflictBands` onto profiles | `athlete-split-review-queue.csv/.json`, `public/data/flagged-slugs.json`. **Today: 633 same-edition-twice, 2,001 Tier 1, 9,236 Tier 2**; 124 bad-band rows excluded from inference | No |
| `scripts/buildRaceInsights.mjs` | (Builder) records, progression, masters marks, most finishes; excludes `knownMultiPerson` from "most finishes" | `public/data/race-insights/*.json` | No |
| `scripts/auditRaceRegistry.mjs` | Every results file has a registered event; road events ↔ `RACE_META`; insights exist; search-by-year label; map position | Exits 1 with a fix list. **Today: pass** (28 road + 8 trail) | **Yes** |
| `scripts/build-search-index.mjs` | (Builder) search shards; applies `NAME_DISAMBIGUATION` | `public/data/search/`, `search-detail/` | No |
| `scripts/buildCoverageGaps.mjs` | (Authored list, no checks) 10 known missing editions | `public/data/coverage-gaps.json` | No |
| `scripts/computeSiteStats.mjs` | Derives homepage figures; excludes `sec = 0` rows | `src/data/siteStats.ts` | No |
| `scripts/verifyAgeGrading.mjs` | WMA tables vs world bests; monotonic by age; male/female independence; distribution of every grade in **profile shards**; warns on mid-pack >100 % | Exits 1 on table errors. **Today: pass**, 2 grades >100 % (both top-decile) | **Yes** (tables only) |

### 1b. Standalone (not in any npm script except `check:encoding`)

| Script | What it checks | How to run | Today |
|---|---|---|---|
| `scripts/checkEncoding.mjs` | Source CSVs under `Race Files/`: valid UTF-8, BOM, mojibake patterns, macron presence | `npm run check:encoding` (exit 1 on failure) | **Fails: 26 source files with mojibake** (TODO says 22) |
| `scripts/verifyMultiEventSplit.mjs` | Road only: bib reused across distances in one edition; winning time outside a per-distance envelope; field size <¼ or >4× series median (with `EXPLAINED_FIELD_SIZES` allowlist) | `node scripts/verifyMultiEventSplit.mjs` (never exits 1) | 2 to review: Omaha 10k 2015, Tamaki half 2021 |
| `scripts/verifySlugContinuity.mjs` | 25 legacy slugs in `athleteRegistry.ts` still resolve to the same person (name + `pbAnchor` time) | `node scripts/…` (exit 1 on name mismatch) | 25/25 OK |
| `scripts/verifyTaupoPdf.mjs` | Taupō PDF reader reproduces the CSV-sourced marathons 2019–24 exactly | `node scripts/…` (exit 1) | Pass |
| `scripts/spotCheckAthleteCanon.mjs` | Prints 30 random/single/largest athletes' histories for eyeballing | `node scripts/…` | Manual |
| `scripts/emitClusterWorksheets.mjs` | Per-cluster evidence worksheets for manual split decisions | `node scripts/…` after canon + flag | Manual |

### 1c. Converter-time checks (only where the converter has them)

`scripts/roadToJson.mjs` (the newer families: Whanganui, Saint Clair, Taupō, Huntly, Hamilton, Kirikiriroa, Cambridge, South Island, Nelson, North Shore, Kaikōura, Buller) is the only converter with a proper gate: byte-identical source files skipped; required columns; the Course column overrides the filename; non-finishers excluded; times <10 min or >12 h rejected; duplicate positions (tie vs error); **>5 % position/time inversions warned**; appended tables; "Surname, First" inversion; incomplete names written to `public/data/incomplete-records.json`.

The legacy converters (`csvToJson.mjs`, `chcToJson.mjs`, `qtHbToJson.mjs`, `rotoruaToJson.mjs`, `wellingtonToJson.mjs`, `kerikeriToJson.mjs`, `maraetaiToJson.mjs`, `mountMaunganuiToJson.mjs`, `run21ToJson.mjs`, `convert-omaha.cjs` at the repo root) and `trailToJson.mjs` do **not** run these checks, and nothing re-applies them to the output files afterwards.

### 1d. Legacy / parked

- `scripts/buildSearchIndex.cjs` — old search builder with its own hard-coded registry; still writes `public/data/search-index.json` if run, not in generate.
- `scripts/generateReport.ts` — AI athlete reports, parked (`REPORTS_ENABLED = false`).
- `scripts/normalizeCats.mjs` — **rewrites `public/data/results-*.json` in place** when run directly. *(Retired 11 Dec: the module now only exports `normalizeCat`.)*
- `scripts/generateChangelog.mjs` — hard-coded race map, writes `src/data/recentlyAdded.ts`.

---

## 2. TypeScript / build / lint status

| Step | Result |
|---|---|
| `npm run generate` | **Pass**, 36 s. Deterministic: the committed outputs (`athleteCanon.json`, `siteStats.ts`, `flagged-slugs.json`, `nat-cohorts.json`, `coverage-gaps.json`, race insights, search shards) are byte-identical to a fresh build. |
| `vite build` | **Pass** (one chunk 622 kB, size warning only). |
| `tsc -p tsconfig.app.json` | **11 errors, all in `src/components/SearchOverlay.tsx`** (properties `slug`/`hit`/`count` on the `Match` union). `Compare.tsx` is now clean. Not part of the build. |
| `npm run lint` | **Broken.** `eslint.config.mjs` extends `next/core-web-vitals`, left over from a Next.js template (README.md is the same boilerplate). ESLint crashes before linting anything. |
| CI / tests / hooks | **None.** No `.github/`, no test runner, no git hooks. Only `auditRaceRegistry` and `verifyAgeGrading` can stop a deploy. |

**Update, 9 Dec — step 1 done.** `npm run typecheck` is added and passes; the 11 `SearchOverlay.tsx` errors are fixed with a type predicate. `eslint.config.mjs` is replaced with a Vite/React/TypeScript config that also lints the Node scripts, and `npm run lint` now finishes with 0 errors and 24 warnings: 14 fast-refresh notes, 5 hook-dependency warnings left for individual review, 5 stale disable comments. The script fixes don't change behaviour. Literal BOM and non-breaking-space characters in converter regexes became `\uFEFF` and `\u00A0` escapes, dead variables were removed, and two counters that were computed but never printed are now reported (`trailToJson` non-finishers, `roadToJson` total warnings). Verified by running every affected converter on the old and new code (outputs byte-identical apart from timestamps) and by `npm run build`, which reproduces every committed generated file.

---

## 3. Correction, exception and override mechanisms that exist

| Mechanism | File | Scope | In use |
|---|---|---|---|
| Identity merges | `src/data/athleteIdentityOverrides.json` `merge` | Fold name variants together | 0 entries |
| Identity splits (by recordId) | same, `splits` | Peel records into a new athlete with a pinned slug | 8 entries, 9 groups, 19 records |
| Known multi-person flag | same, `knownMultiPerson` | Manual addition to the derived flag | 4 slugs (all already derived) |
| Registry aliases | `src/data/athleteRegistry.ts` | Legacy 25 slugs plus aliases | 17 records merged |
| Search-only split | `src/data/nameDisambiguation.mjs` | Splits one name's search pointer by race and year | 1 name (Kylie Brown); the canon doesn't see it |
| Field-size exceptions | `EXPLAINED_FIELD_SIZES` in `verifyMultiEventSplit.mjs` | Allowlist with a reason | 1 entry |
| Incomplete records | `public/data/incomplete-records.json` (written by `roadToJson.mjs`) | Name without a surname | 107 records, roadToJson families only |
| Coverage gaps | `scripts/buildCoverageGaps.mjs` | Missing editions | 10 entries |
| Converter config | `ROAD_FAMILIES` in `roadToJson.mjs`, trail config in `src/data/trailEvents.mjs` | `excludeCategory`, `courseMap`, `catMap`, `assumedHeader`, contingency (bad-weather) course eras with no record | Per family |
| Course records | `RACE_META` in `src/data/raceMeta.ts` (30 hand-entered road records); UI notes "a faster time is on file … not yet confirmed" | Display | — |
| WMA discrepancies | `buildWmaTables.mjs` | Known source cell kept | 1 |

**Missing:** there is no row-level corrections layer. The archive cannot say "this result is disputed, keep it but withhold it from records and PBs", "rank on the Run column", "redact this name" or "same person, different spelling" for one row. Today the only ways to correct a result are to change a converter or hand-edit the output JSON, and the second leaves no audit trail.

---

## 4. Findings

Severity: **P0** = launch blocker (accuracy, privacy or trust visible on the site), **P1** = fix before launch if feasible, **P2** = after launch / hygiene.

### 4a. Confirmed problems

| # | Sev | Finding | Evidence | Files / scripts | Existing check? |
|---|---|---|---|---|---|
| C1 | **P0** | *Fixed 11 Dec.* Nine of the name fields replaced with "Unknown" in the source and stored files and withheld (shown by bib); the other two were a stray "@" after a real name, corrected by `setName`. Git history rewritten so no commit holds an address; the build publishes results through a projection that redacts withheld names, checked by `verifyPublicBuild.mjs` in CI. **Email addresses published as athlete names** (privacy). | 11 rows: `half-2014`, `qt-2014`, `qt-2020`, `qt-half-2019`, `qt-half-2025`, `chc-half-2025`, `chc-half-2026`, `taupo-10k-2025`, `taupo-mar-2026`, `wellington-mar-2025`, `wf-half-2026`. Each is a genuine finish (official position, time, bib) whose name field holds the runner's email. Searchable and on results tables. | `public/data/results-*.json`; converters `chcToJson.mjs`, `qtHbToJson.mjs`, `roadToJson.mjs` | **None** |
| C2 | **P0** | *Fixed (steps 4 and 7a).* Placeholder names are withheld by the status layer and never become profiles (68 rows); digits, pacer labels and notes are tidied for display; the rest is listed by `name.digits` and `name.annotation`. **Placeholder names become fake athletes.** "N.N. 664" (slug `n-n-355`) is a profile with **28 races**: every "N.n. ####" in Hamilton, Mt Maunganui and North Shore collapses to nameKey `nn`. Also "Unknown Partic. 1179" (8 races), two "Unknown Unknown" (2 and 3), "Unknown Entrant" (2). | Canon dump. 124 name anomalies in all: 105 contain digits (age or bib glued on, e.g. "Sheena Langguth29", "Nick 211428086"; these split one person into several), pacer labels ("Wade Pacer 1:30 Maurice"), "Melissa Hughes (10km)", "Emily Richardson (born 1996)", "COMPETITOR 3009", "620 620". | `scripts/normalizeAthleteName.mjs`, `buildAthleteCanon.mjs` | **None** |
| C3 | **P0** | *Fixed 9 Dec (6c).* **Queenstown 2023 stores the wrong time.** Positions follow `Run` exactly (0 inversions in 1,833 rows); `Time` has 779 inversions. Matches TODO §4. 2017/2018 show 38–45 % inversions (blocked on Dylan's question). PBs, records, progression and the gap column use the stored time: 6,139 rows for 2023, 18,482 across all six files. | Source `Race Files/Queenstown Marathon/*2023.csv`; profiler | `scripts/qtHbToJson.mjs` (no inversion check) | Only `roadToJson.mjs` has an inversion check, and QT doesn't use it |
| C4 | **P0** | *Fixed.* The Brand results are queried (crimson, "Unverified", listed in `docs/contribution-list.md`) and kept out of records, PBs and podiums until verified. The audit now grades every row (`result.age-grade-over-100`), so single-result athletes are covered. **Suspect results are published as course records.** Cambridge 2022 10 km: Heather Brand (W 70–74) 33:24 is the **women's 10 km record on file** and the W70+ masters mark; Richard Brand (M 75+) 33:27 is the M70+ masters mark. Would grade at about 140 %+. | `public/data/race-insights/cambridge-half-marathon.json` | `buildRaceInsights.mjs` | `verifyAgeGrading.mjs` **misses it**: it grades only multi-race profile shards, so single-result athletes (61 %) are never graded. |
| C5 | **P0** | *Reduced 11–12 Dec.* 203 flagged profiles were split on age evidence (`scripts/proposeAgeSplits.mjs`); the rest keep the shared-name notice, with PB marks, the summary line and best-time rows withheld. 637 profiles still hold two finishes in one edition: they need evidence other than age to split. **Same-edition-twice over-merges.** 633 profiles contain two finishes in one race edition, so they are certainly at least two people. 763 names appear twice within a single results file. Tier 1 has grown to **2,001** (TODO: 1,782). Profiles carry the shared-name notice but still list both runners' results. | `flagInconsistentClusters.mjs` output | `buildAthleteCanon.mjs` (no rule against merging two rows of one edition) | Detected and disclosed, but not prevented |
| C6 | **P1** | **Legacy converter invents gender and age.** `csvToJson.mjs` `parseOldCat`: a blank category becomes `M Open`; any gender not exactly "Female" becomes `M`; youth bands are clamped to 18, which produces the inverted "M 18–17" / "W 18–17" bands (16 rows; *corrected in 6b: 33 rows, all Wellington half 2007, from `wellingtonToJson.mjs`; fixed in 6c*). About 110 rows with an empty `catRaw` were given a gender (Omaha, Orewa, Tamaki). **Corrected 9 Dec (step 4):** that figure was wrong. A blank `catRaw` is a blank *age category*, and 90 of the 110 rows took their gender from the source's Gender column. Checking every source CSV found 52 rows across 8 races whose Gender column says "---" or "X": 45 were stored as male (`scripts/lib/categoryCodes.cjs:60` defaults to M) and 7 as female (Devonport). They are now corrected to unknown in `src/data/resultCorrections.json`, and `row.gender-inferred` is retired until converters keep the source gender. Example: Omaha 10k 2023, Oliver Johnson 41:07 is stored as `M Open` with `catRaw ''`, while hand-kept `omahaData.ts` lists 41:07 as the **women's** winner. | `scripts/csvToJson.mjs:33-44, 106` | — | `checkCategoryDistributions` can't see a valid-looking "M Open" |
| C7 | **P1** | *Fixed 10 Dec (7a).* **Mojibake in published names: 23 names in 12 files** (TODO says 9 in 6). Includes a U+FFFD replacement character ("Anders Tr�ck-Nielsen", Old Ghost 2019) and DOS-codepage names in QT/HB 2017–22 ("STÚPHANIE FORTÚ"). | Profiler | `checkEncoding.mjs` | Source files only, not in generate, and never run on the published JSON |
| C8 | P1 | *Fixed (step 4 and 7b).* **Waterfront: 4 rows with a finish time in the category field and `sec = 0`** (`wf-10k-2019`, `wf-10k-2024`, `wf-half-2019` ×2). Still shown in results tables and in the canon. | Profiler; TODO §4 | no converter left | `checkCategoryDistributions` (warn), `computeSiteStats` excludes them from the count |
| C9 | P1 | *Ring of Fire 2019 fixed and the converter now reports the rest (6c).* **Trail files with high position/time inversion rates**: Tarawera 2015 T102 19.5 %, T60 20.7 %, T85 8.1 %; WUU2K 21k 2021 17 %; Ring of Fire ultra 2019 14.7 %. The Clement Dumont question (TODO §2) is likely one symptom of a file-wide problem. | Profiler | `scripts/trailToJson.mjs` | **None** for trail |
| C10 | P1 | *Fixed 10 Dec (7b), except 3 rows.* **Malformed nationality values**: NEW ZEALAND ×1,311, AUSTRALIA ×173, UNITED STATES ×12 … DO2, US2. National placing and filters treat them as different countries. | Canon report | `buildAthleteCanon.mjs` | Reported, not gated |
| C11 | P2 | *Fixed 11 Dec.* 0 TypeScript errors, 0 lint errors (14 fast-refresh warnings); CI (`.github/workflows/checks.yml`) runs generate, a clean-tree check, typecheck, lint, tests, the build and the published-build check on every push. **Lint broken; 11 TS errors; no CI** (see §2). | — | `eslint.config.mjs`, `SearchOverlay.tsx` | — |
| C12 | P2 | *Fixed 10 Dec (7b).* Hand-maintained per-race stat modules disagree with the results in 3 of 274 year-rows: Omaha 10k 2023 women's winner (C6), Wellington half 2010 finishers 1,687 vs 1,688, Wellington marathon 2005 186 vs 187. Fourteen modules are hand-kept; `roadToJson` families are generated. | Drift script | `src/data/{chc,coatesville,devonport,hb,kerikeri,maraetai,mtm,omaha,onehunga,orewa,qt,tamaki,waterfront,wellington}Data.ts` | **None** |

### 4b. Potential problems requiring investigation

| # | Finding | Files |
|---|---|---|
| I1 | **Duplicate positions in 105 files.** Some are ties; legacy-converted files are never checked to tell ties from errors. `recordId` (`raceSlug:year:distId:pPOS:sec`) collides only on an exact tie, but splits warn when they hit one. | legacy outputs; `buildAthleteCanon.mjs:90` |
| I2 | **Highest position ≠ row count in 61 files.** Mostly walkers/DNFs removed (expected), but some gaps are large: Cambridge quarter 2025 (186 vs 155), Crater Rim 53k 2018 (118 vs 111). Need sorting into explained and unexplained. | profiler |
| I3 | **Silent dedupe** in `roadToJson.mjs:936`: rows with the same name and time are dropped with no count, which could remove a genuine same-name tie. | `scripts/roadToJson.mjs` |
| I4 | **Whole files without gender**: Kerikeri 2003, Saint Clair 2007/2022 + 12k 2022, South Island 2017–22, Wellington half 1996/2002 (about 3,900 rows). The canon attaches `?`-gender rows to the only real-gender cluster with the same name, a merge made on name alone. | `buildAthleteCanon.mjs:261-281` |
| I5 | 54 road age grades under 20 %: possibly walkers inside run fields or the wrong distance. Not flagged by anything. | `verifyAgeGrading.mjs` |
| I6 | Field-size outliers still unexplained: Omaha 10k 2015 (71 vs median 436), Tamaki half 2021 (40 vs 168). | `verifyMultiEventSplit.mjs` |
| I7 | **Three identity models**: canon (nameKey + gender), search (title-cased display name, no gender split) and `NAME_DISAMBIGUATION` (search-only). Search counts and links can disagree with profiles. | `build-search-index.mjs`, `nameDisambiguation.mjs` |
| I8 | Hand-entered course records (30 in `raceMeta.ts`) aren't compared with the data at build time; only the UI notices a faster time. | `src/data/raceMeta.ts`, `RacePageSections.tsx:112` |
| I9 | **Committed data can't be reproduced from source for some families.** Waterfront has no converter left; `convert-omaha.cjs` sits at the repo root; `chcToJson.mjs --batch` fails (it looks for `Christchurch Marathon/` at the repo root, not under `Race Files/`). Re-running the converters (9 Dec) changes 60 committed files: all 36 Christchurch files gain `netTime`/`netSec`, which the committed files lack; 12 Hawke's Bay and 12 Queenstown files differ in category, where the source publishes "16–19" and the committed file says "18–19" (98 rows in QT half 2019 alone), apparently from the in-place `normalizeCats.mjs` pass. So the stored band is not the published one, and re-converting would also shift the identity flags (e.g. `parley-johnston`). | `scripts/chcToJson.mjs`, `scripts/qtHbToJson.mjs`, `scripts/normalizeCats.mjs`, repo root |
| I10 | Data questions already listed in TODO §2 (Kepler alternate course, Nelson's Conor Tarrant as female, Race Tekapo 2024 Run vs Time, Buller course length …) need answers from Dylan, not code. | TODO.md |

### 4c. TODO.md, checked against the code and data

| TODO item | Status found |
|---|---|
| §0 "Build is healthy" | Generate and vite build: **yes**. Lint: **broken** (not in TODO). |
| §4 Queenstown 2023 → `Run` | **Still open**, confirmed (C3). |
| §4 Mojibake 9 names / 6 files; check:encoding 22 files | **Understated**: 23 names / 12 files; 26 source files. |
| §4 Waterfront 4 rows | **Still open** (C8). |
| §4 Omaha 10k 2015, Tamaki 2021 | **Still open** (I6). |
| §4 45 no-surname results | Superseded: `incomplete-records.json` has **107**; 118 single-word names archive-wide. |
| §4 /races index missing five races | **Resolved in code.** The index is derived from `RACE_META` (`src/data/raceIndex.ts`) and enforced by `auditRaceRegistry`. Only optional `INDEX_NOTES` details (year first held, editions) remain. |
| §4 Course records not set (5 races) | The "not yet confirmed" fallback exists; the records themselves are still a data decision. |
| §4 14 TS errors (Compare, SearchOverlay) | **Partly done**: 11 left, all in SearchOverlay. |
| §5 1,782 Tier 1 / 22,542 fuzzy / 62 % single | **Stale**: 2,001 / 25,614 / 61.0 %. |
| §7 12 stale branches | `origin` still has 18 heads. |

---

## 5. Recommended approach: one repeatable quality check, no duplication

**Principle:** one read-only script, `scripts/auditArchive.mjs`, that checks the **published outputs** (`public/data/results-*.json` plus the profile shards) whichever converter produced them. Converter-time checks stay where they are as early warnings, but the archive-wide gate runs on what ships.

1. **Shared helpers first** (`scripts/lib/archive.mjs`): `toSec`, `recordId`, `ageRange`/`isBadBand`, `KNOWN_CAT_SHAPES`, the mojibake patterns, file-key→meta. Today these are copied between scripts with "must stay in sync" comments (`recordId` in canon and flagger, `KNOWN_CAT_SHAPES` in the category check, mojibake regexes in `checkEncoding`). The existing scripts import from here, which removes the duplication rather than adding to it.
2. **`auditArchive.mjs` checks** (each with a stable check id):
   - Row integrity: required fields, time↔sec agreement, `sec > 0`, `pos > 0`, category shape, gender present.
   - Ordering: inversion rate per file (the `roadToJson` rule applied archive-wide), duplicate positions with different times, highest position vs row count.
   - Plausibility: faster than the distance's world best; age grade on **every** row (not just profiles) above 100 % or below 15 %.
   - Names: emails, digits, placeholders (Unknown / N.N. / Competitor), pacer labels, single word, mojibake in published names.
   - Identity: placeholder-name clusters; same-edition-twice count; profiles carrying an email.
   - Records: every race-insight record and masters mark must pass the plausibility checks.
   - Nationality: malformed codes. Drift: hand-kept `*Data.ts` stats vs results.
   - Absorb `verifyMultiEventSplit.mjs` (bib reuse, winner envelope, field size) so it stops being a separate warn-only script.
3. **Exceptions file**, `src/data/auditExceptions.json`, replacing the one-off `EXPLAINED_FIELD_SIZES`. Each entry has check id, target (file or recordId), reason, source and date. Every flag is either fixed or explicitly explained.
4. **Baseline ratchet**: a committed `audit-baseline.json` of counts per check. Generate **fails only on new problems**; known ones stay listed and the counts can only go down. This lets the gate go into `npm run generate` on day one without fixing everything first.
5. **Output**: console summary plus `archive-audit.json` (gitignored), with the TODO-style counts produced by the tool rather than typed by hand.
6. **Scripts**: `npm run audit`, `npm run typecheck`, and a working `npm run lint`. Optionally a GitHub Action that runs `generate` (which then includes the audit) and `typecheck` on each push.
7. **Separate decision, needed before fixing data: a row-level corrections layer**, `src/data/resultCorrections.json` keyed by recordId, applied after conversion with a cited source. Actions such as `rankOn: Run`, `withholdFromRecords`, `redactName`, `disputed`. Source files and the published JSON stay as published; corrections stay visible and reversible. This is the honest way to handle C1, C3, C4 and C8.

---

## 6. Decisions (Dylan, 9 Dec 2026)

1. **Email and placeholder names are genuine results.** Every such row carries an official position, time and (usually) bib, and is counted in field sizes, placings and the finisher total. They stay as results: removing them would shift other runners' places. The name is what is wrong: emails are to be redacted from display, and placeholder names ("N.n. ####", "Unknown Partic.", "Unknown Unknown", "Competitor ####", "(#####)") are to be shown as unnamed finishers and kept out of identity clustering, so they never form a profile.
2. **Doubtful results and PBs need a verification step.** A result that fails a plausibility check (age grade far above world-class, faster than the distance's world best, out of finish order, or a question open with the organiser) is marked unverified. It stays in the results table as published, but is withheld from course records, masters marks and PBs until it is verified or explained in the exceptions file.
3. **Missing gender is stored as unknown.** Converters must not default to male. Unknown-gender results are kept out of men's and women's records and gender placings, and are not merged into a gendered athlete on name alone.

## 7. Recommended order of work

1. **Tooling baseline** (small, no data impact): fix `eslint.config.mjs` for Vite/React, add `typecheck`, fix the 11 SearchOverlay errors.
2. **Build `auditArchive.mjs` in report-only mode** with the shared helpers, exceptions file and baseline. No data changes. This gives the agreed numbers.
   **Done 9 Dec.** `scripts/auditArchive.mjs` runs at the end of `npm run generate` (report only) and as `npm run audit`. `--strict` fails on any count above `scripts/auditBaseline.json`; `--check <id>` lists one check's findings; full output goes to `archive-audit.json` (gitignored). Exceptions live in `src/data/auditExceptions.json`, the first being Saint Clair 2007 (moved from `verifyMultiEventSplit.mjs`, which the audit replaces). Shared rules now come from `scripts/lib/archive.mjs` and are imported by the canon, the cluster flagger, the worksheets, the encoding check and the category check; the generated outputs are byte-identical before and after. Baseline: 230 errors, 3,805 warnings, 6,187 info, and **5 unverified results**, which reach 5 record or masters entries (C4).
3. **Agree the corrections layer** (§5.7) and policies for redacting emails and placeholders, disputed results and unknown gender. *Approved 9 Dec: `docs/proposal-result-corrections.md` (names withheld and shown by bib).*
4. **P0 fixes through that layer:** redact emails (C1); stop placeholder names clustering (C2); Queenstown 2023 on `Run` (C3, already decided by the leaderboard rule); withhold the Cambridge 2022 Brand results and similar from records (C4).
   *Done 9 Dec, except C3.* Built: `src/lib/resultStatus.mjs` (applied by the app's loaders and by the canon, race insights, search index, site stats and audit), `scripts/buildResultStatus.mjs` (first generate step, writes `src/data/resultStatus.json`, fails on a bad correction), `src/data/resultCorrections.json` (64 sourced corrections: 52 unknown genders, 4 split Waterfront rows), `npm test`. Result: 62 names withheld (11 emails, 51 placeholders) and out of profiles and search; 5 unverified results shown with a mark but out of records, masters marks and PBs; `record.unverified` and `identity.placeholder-profile` 5 → 0; no email address in any generated file. Exact ties (1,876 pairs) are keyed per row. C3 is not possible through the layer: the `Run` times were never stored, so Queenstown needs re-conversion (step 6).
5. **Canon hard constraint:** never merge two rows from the same edition, and never cluster placeholder names (C5, C2). Expect Tier 1 to drop a lot from this alone.
   *Done 9 Dec, as far as proof allows.* `buildAthleteCanon.mjs` now refuses any merge it chooses to make (unknown-gender re-attachment, registry alias, manual merge) that would put two finishes of one edition into one athlete, and reports it; today that refuses **0** merges. Placeholder and email names can no longer seed an athlete even without the status layer. Tier 1 did **not** drop: all 629 same-edition profiles are exact-name blocks (two people sharing a name), and nothing in the data says which of the two any other result belongs to. Splitting on age bands would resolve 71 of them but would also split 2,700 unflagged profiles on category data the flagger rightly treats as soft (e.g. one "M 18–34" among three years of "M 40–49"). They stay disclosed as shared names (no PBs, no summary, out of Compare and most-finishes) for the identity review (step 8). Open decision: whether unknown-gender rows may still join the only gendered athlete of the same name (2,892 results in 2,573 profiles).
6. **Converter correctness:** stop `csvToJson` inventing gender and clamping youth bands, and record unknown as unknown (C6); add an inversion check to `qtHbToJson` and `trailToJson` (C3, C9).
   *6a done 9 Dec:* `scripts/lib/categoryCodes.cjs` (`mapRaceCategory`, used by `run21ToJson` and `convert-omaha.cjs`) and `maraetaiToJson.mjs` no longer default a missing gender to M: gender comes from the Gender column, or from a code prefix only when it is a gender letter; otherwise the row keeps a bare band, "Open" or "—". Each old converter was first checked to reproduce every committed file byte for byte (51 Run21/Omaha, 16 Maraetai); the new converters change exactly the 29 rows the corrections already fixed (16 files), so 29 corrections were retired (64 → 35) and every generated output is unchanged apart from timestamps. `buildResultStatus` now also fails on a correction that sets a value the file already has. The 23 remaining gender corrections are Devonport and Waterfront, which have no converter (I9), so they stay in the layer.
   *6b done 9 Dec:* `csvToJson.mjs` (Auckland Marathon) could not run: `parseCsvGrid` returns cells, and the header test still called `toLowerCase()` on them. Repaired, it reproduces 15 of the 24 committed files exactly. The other 9 differ only because the committed files were made with a naive comma split that **dropped 12 finishers** whose names contain a quoted comma (e.g. `"CLIFF, WINGCHUEN" NG`, 2018 and 2019 marathon; 5 in the 2017 half), and mangled 2 quoted names and 4 quoted clubs. Positions come from the source, so no existing row's id moved. The 9 files now carry those rows; the hand-kept `yearStats`/`halfStats` rows were recomputed with formulas that reproduce every existing row (7 rows change, finishers +1 to +5); the regenerated canon adds one profile and one result to another, and site finishers rise by 12. **C6 does not apply to Auckland:** every source row has a gender (M/F or Male/Female), so the M default never fires. The youth clamp does apply (source `M0034`/`M1634` stored as "M 18–34"), but it is the archive-wide band policy shared with `normalizeCat` and `wellingtonToJson`, so it is left for a decision (tally). The inverted "18–17" bands are Wellington half 2007 (33 rows, source `M00-17`/`F00-17`), not Auckland: 6c.
   *6c (road) done 9 Dec:* `wellingtonToJson.mjs` (path repaired; reproduces all 47 files) clamps a band to 18 only when it reaches 18, so Wellington half 2007's 33 youth rows read "M 0–17"/"W 0–17" as published instead of the inverted "18–17" (`row.bad-age-band` 124 → 91). `qtHbToJson.mjs` now applies `normalizeCat` and drops hundredths as the committed files do, so it reproduces all 38 QT and HB files, and it checks inversions: when `Time` inverts on over 1% of rows and `Run` does not, it ranks on `Run`, keeping `Time` as `gunTime`/`gunSec`; a row whose `Run` is "00:00:00" keeps `Time`, which is where the organiser placed it. That applies to **Queenstown 2023 only** (C3): 6,119 times change (1,833 marathon, 4,286 half), every one faster, by up to 29 minutes; both files now have 0 inversions (`file.order-inversions` 15 → 13). Queenstown 2017 and 2018 have no `Run` column and are reported, not changed (decision pending). Follow-on: hand-kept `qtStats` 2023 rows and two `allAthletes.ts` results updated (no PB changes); one manual split re-keyed (`queenstown-marathon:2023:mar:p1136:17783` → `…:17038`, since record ids carry the time); Methodology's time rule now says positions decide, which was already true of Saint Clair and Hamilton. Baseline lowered.
   *6c (trail) done 9 Dec:* `trailToJson.mjs` (reproduces all 187 result files and every stats file) now counts inversions per course and reports any file over 1%, changing nothing: 12 courses, including all of C9 (Tarawera 2015 100K/60K/85K, WUU2K 21K 2021, Ring of Fire 2019) and smaller WUU2K cases (2017, 2019, 2022, 2026). It applies the same `Run` rule as Queenstown. Only **Ring of Fire 2019** qualifies (72K: 20 inversions on `Time`, 0 on `Run`; 50K: 6 and 0). There `Run` is the slower time on every row, so it is the gun time: it is now stored (279 rows, slower by 0 s to 9.5 min) and the published `Time` is kept as `netTime`/`netSec`. Tarawera 2015 and WUU2K have no second time column; they need a look at the sources (C9 stays open for them). `file.order-inversions` 13 → 12.
7. **Hygiene:** mojibake (C7), Waterfront rows (C8), nationality normalisation (C10), stat-module drift (C12). Then switch the audit from report-only to gating.
   *7a done 10 Dec:* 37 sourced `setName` corrections. 23 garbled names reversed mechanically (DOS code page read as Windows text, e.g. "STÚPHANIE FORTÚ" → "STÉPHANIE FORTÉ"; UTF-8 apostrophes read as Latin-1, e.g. "Oâ€™neill" → "O'Neill"); 12 Auckland names with a quoted comma ("\"cliff, Wingchuen\" Ng" → "Cliff Wingchuen Ng", "'Hill,' Jarred" → "Jarred Hill" as in his other results); 2 tripled-quote nicknames. Apostrophes that belong to the name ("O' Neill", "Nur 'ain") and nicknames are left as published. The one name the source itself lost ("Anders Tr�ck-Nielsen", Old Ghost 2019) is an audit exception. `name.mojibake` 24 → 0. The canon's display casing (`normalizeName`) now treats accented letters as letters: 402 names stop reading "FréDéRic" or "SchöNe"; slugs are unchanged.
   *7b done 10 Dec:* **Nationality (C10):** Old Ghost 2020–26 published country names; `trailToJson.mjs` now maps a full country name to its three-letter code (11 names, 1,515 rows; nothing else in the files changes). `row.nationality-malformed` 1,518 → 3: Queenstown's "US2" and "DO2" ×2 stay as published, since what they stand for is not provable. The mix of ISO and IOC codes for one country (DEU 323 / GER 49, NLD/NED, CHE/SUI, GBR/ENG) is left for a decision: the canon deliberately does not map codes. **Stat drift (C12):** the 4 disagreements are fixed in the hand-kept modules, from the results files: Omaha 10k 2023's women's winner was the 41:07 of a runner the source gives no gender (now 44:09, with the women's top-10 and median that included him); Wellington marathon 2005 and 2012 and half 2010 each counted one finisher fewer than the file, whose positions run 1 to N without a gap (finishers and the affected average recomputed with the formulas that reproduce every other year). `stats.drift` 4 → 0. **Waterfront (C8):** new `setBib` action (validated, tested, shown nowhere new); the 4 split rows get their source bibs (9993, 5052, 2487, 3514), and their corrected names lose the comma as in 7a.
   *7c done 10 Dec:* `npm run generate` (and so `npm run build`) now ends with `auditArchive.mjs --strict`: any check that counts more findings than `scripts/auditBaseline.json` fails the build. Checked both ways on a scratch copy: the tree builds; one planted country name fails with "Above baseline: row.nationality-malformed: 4 > 3". `npm run audit` stays report-only. Baseline now: 17 errors, 2,244 warnings (from 230 and 3,805 at step 2).
8. **Identity review** (TODO §5): 2,001 Tier 1 and 25,614 fuzzy pairs, done last because steps 4–6 will shrink both and the audit will track progress.
   *Started 11 Dec:* 174 shared-name profiles split on age evidence alone (`scripts/proposeAgeSplits.mjs`); flagged 2,096 → 1,922. The rest need evidence the archive lacks (see the tally).
9. Answers to the questions for Dylan (I10, TODO §2) feed into the exceptions and corrections files as they come in.
