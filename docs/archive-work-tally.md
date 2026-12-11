# Archive quality — running tally of follow-up work

Work found while carrying out the steps in `docs/archive-audit-2026-12.md` §7
that falls outside those steps, to be done once they are complete. Each item
says where it was found. Tick items off here; move anything that becomes a
step of its own into the audit report.

## From step 1 (tooling baseline)

- [x] **React hook-dependency warnings**: resolved 11 Dec. Compare and
      TrailRaceProfile keep their effects keyed on the slug / file name (now
      plain locals); Calculator's splits follow the whole distance, so a custom
      distance's label updates. A sixth, in `RaceResultsBlock.tsx`, was a real
      gap: switching between two road races with the same year and distance
      didn't reload. It now does.
- [x] Stale `eslint-disable` comments removed 11 Dec (six, `InlineSearch.tsx`
      included). `npm run lint` now reports only fast-refresh warnings.
- [x] **`chcToJson.mjs --batch` is broken**: it reads `Christchurch Marathon/`
      at the repo root, but the sources moved to `Race Files/`. *Fixed 10 Dec.*
- [x] **Christchurch output can't be reproduced**: re-running the converter adds
      `netTime`/`netSec` to all 36 files, which the committed files lack. Decide
      whether to regenerate (adds data, changes no position or time). *Done 10 Dec
      with the chip-time work: net times added, every other field unchanged.*
- [ ] **Hawke's Bay and Queenstown "16–19" bands are stored as "18–19"**.
      Since step 6 the converter applies `normalizeCat` itself, so a
      re-conversion matches the committed files; storing "16–19" means
      changing `normalizeCat`, which is the youth band clamp question under
      step 6 (decision for Dylan). Folded into that question.
- [x] `normalizeCats.mjs`'s in-place rewrite of `public/data` retired 11 Dec;
      the module only exports `normalizeCat`.
- [x] README replaced 11 Dec.

## From step 2 (archive audit)

- [ ] **Verify the 5 unverified results** (`npm run audit -- --check result.age-grade-over-100`).
      Each needs a decision from Dylan. Since step 4 they are shown with an
      "Unverified" mark and kept out of records and PBs. Record each verdict in
      `src/data/resultCorrections.json` as `verified` or `disputed`, with a source:
      · Heather Brand, Cambridge 10 km 2022, 33:24, W 70–74 (130%): course record + W70+ mark
      · Richard Brand, Cambridge 10 km 2022, 33:27, M 75+ (120%): M70+ mark
      · Sally Gibbs, Wellington half 2024, 1:22:38, W 60–69 (106%): W60–69 mark
      · Bernie Portenski, Christchurch half 2010, 1:24:56, W 60–69 (103%): W60–69 mark
      · Sarala Meenken, Kerikeri half 2008, 1:46:07, W 75+ (102%): W70+ mark
      Gibbs and Portenski are plausible world-class masters times: the band is
      graded at its midpoint (65), so a 60-year-old would grade under 100%.
- [ ] **Mt Maunganui walkers**: 12 of the 13 age grades under 15% are
      Mt Maunganui finishers (11 in the 5 km at over 1:36, one 10 km at 4:17:59).
      Confirm whether those fields include walkers and, if so, exclude them like
      every other walk. (11 Dec: the CSVs have no walk marker. The same
      organiser's Hamilton race offers every distance as "Run/Walk" and its
      fields run as slow, so this is a question for both races: see TODO §4.)
- [ ] **Old Ghost "Vet / Super Vet / Veteran" categories** make up 1,185 of the
      1,206 `row.category-shape` findings. Needs Dylan's answer on the ages
      (TODO §2), then a shape or a mapping.
- [ ] `row.bad-age-band` flags youth bands written with a leading zero
      ("M 01–11") because the sanity rule rejects a lower bound under 5. Check
      whether these are real youth bands and adjust the rule if so (it is shared
      with the identity flagger, so re-check Tier 1 counts after).
- [x] ~~`row.gender-inferred` can only see families whose converter kept `catRaw`.~~
      Superseded in step 4: the check was wrong (see below) and is retired.
      `csvToJson.mjs` (Auckland) still turns any gender other than exactly
      "Female" into M with no trace; only re-conversion (step 6) can find those rows.
- [ ] Four files with two different times at one position (South Island 2017,
      Whanganui half 2025, WUU2K 21k 2021 and marathon 2017): check against the
      sources.
- [ ] `verifyAgeGrading.mjs` check 5's "mid-pack over 100%" warning is now
      covered row-by-row by the audit; reduce check 5 to the distribution report.
- [x] `spotCheckAthleteCanon.mjs` and `emitClusterWorksheets.mjs` now take file
      metadata and the corrections layer from `scripts/lib/archive.mjs` (11 Dec;
      worksheet output unchanged). The spot check now also covers trail rows.
- [x] DATA-SOURCES now cites the audit's checks instead of `verifyMultiEventSplit.mjs`.

## From step 4 (corrections layer)

- [ ] **Emails are still public in the raw files.** The layer keeps the 11
      email addresses out of every page and every generated file, but they
      remain in `public/data/results-*.json` (served as static files) and in the
      source CSVs under `Race Files/`, and the GitHub repository is public, with
      history. Removing them means editing published data and rewriting git
      history. Needs Dylan's decision.
- [x] ~~Unknown gender still merges on name alone~~ Decided 10 Dec: a
      no-gender result joins the one same-name athlete only when it is not a
      shared name, the edition is not already theirs (and no other no-gender
      finisher of that name ran it), the time is within 15% of their range at
      that distance and the year within 3 of their others. 2,220 joined, 672
      kept apart for evidence (491 years, 124 time, 53 shared name, 4 two in
      one edition); 1,185 more have no gendered athlete of that name. Slugs
      are now reserved before fresh ones are given, so no existing link
      changed person (0 of 229,259); 644 new no-gender profiles.
- [x] ~~Nationality codes~~ Decided 10 Dec: ISO alpha-3, home nations as GBR,
      applied when rows are read (`src/lib/nationality.mjs`). Review the
      "mapped by evidence" list in `docs/display-standard.md`.
- [ ] **"Danielle Hooper" with gender "---" in 11 races** (Auckland Half series
      2023–26, times 1:20 to 3:00). Looks like a sweeper or a timer's stand-in
      rather than one runner; now an unknown-gender profile of 13 results.
      Identity review (step 8).
- [ ] **Converters wrote a gender the source did not give.** Fixed in 6a for
      `categoryCodes.cjs` (Run21, Omaha) and `maraetaiToJson.mjs`; 29 of the
      52 gender corrections retired. The other 23 (Devonport, Waterfront)
      stay in the layer: those races have no converter. `csvToJson.mjs` never
      hit its default (every Auckland row has a gender). Converters still do
      not store the source gender (`genderRaw`), so `row.gender-inferred`
      stays retired.
- [x] ~~Waterfront's 4 corrected rows still have bib 0~~ `setBib` added (7b).
- [ ] The 48 digit names (`--check name.digits`) can be corrected with
      `setName` and a source, one by one. (Mojibake done in 7a.)
- [ ] Trail family stats (`public/data/trail/*-stats.json`, written by
      `trailToJson.mjs`) are built from raw rows, not through the layer. No
      trail result has a status today; route them through `readResults` before
      the first trail correction.
- [ ] `src/data/logsDataExt.ts` still has 30 hand-copied per-race loaders. They
      now all go through one `fetchResults`, so the layer is applied once;
      collapsing them into `loadRoadResults` is optional clean-up.

## From step 5 (canon hard constraints)

- [ ] **629 shared-name profiles** (two finishes in one edition) cannot be split
      without choosing where each other result goes. Splitting on birth-year
      windows is sound only when every result has a real band: it would settle 71
      of the 629, but the same rule would split 2,700 unflagged profiles where one
      category is probably mis-entered. Handle in the identity review (step 8),
      using the flagger's suggested groups (`athlete-split-review-queue.json`)
      as a starting point and recording each decision as a manual split.

## From step 6 (converters)

- [ ] **Youth band clamp (decision for Dylan).** Some converters (Auckland,
      Maraetai, Wellington) and `normalizeCat` raise a band's lower bound to
      18, while others store youth bands as published ("M 0–19", about 2,000
      rows). Wellington no longer clamps a band that ends below 18 (6c).
      Today: Auckland `M0034` and `M1634` (about 23,000 rows) and Maraetai `M0019` (about 400) are stored
      as "18–34" / "18–19", and `normalizeCat` maps "16–19" to "18–19". The
      published band is lost, though no wrong age follows for adults. Keeping
      the published band would rewrite bands on tens of thousands of rows and
      change which shape the audit and age grading accept. Leave, or store as
      published?
- [x] ~~12 recovered Auckland names carry the source's literal quotes~~ Tidied
      in 7a with the 23 garbled names. George "Cleland, V" (2015 marathon,
      3:33:41, now "George Cleland V") and George Cleland IV (3:34:30) are two
      finishers in one race: identity review.
- [ ] Names with "?" where an apostrophe was lost ("Patrick O?sullivan",
      Auckland 2018–19) are not caught by `name.mojibake`; extend the check.
- [ ] Converters now honour `OUT_DIR` (run21, Omaha, Maraetai) so a
      re-conversion can be diffed on scratch; give the rest the same switch
      as they are touched.

- [ ] **Queenstown 2017 and 2018** still invert on `Time` (38–45%); they have
      no `Run` column but do carry "Net Pos" / "Gun Pos" columns. The
      converter now reports them on every run. Needs Dylan's answer.
- [ ] **Trail files whose positions do not follow time** (no second time
      column to settle it): Tarawera 2015 100K (19.5%), 60K (20.7%), 85K
      (8.1%); WUU2K 21K 2021 (17%), 62K 2019 (8.2%), 2022 43K/21K, 2026 45K/21K,
      42K 2017. Check each source (mixed courses? net-ranked?) before any change.
- [x] `gunTime`/`gunSec` (Queenstown 2023) are stored but not shown; show the
      published gun time on hover, like `netTime`, if wanted. *Decided 10 Dec:
      hover on every second time; see "Chip times" below.*
- [ ] Converters with a broken input path found so far: `csvToJson`,
      `wellingtonToJson` (fixed). Check the rest when each is next run.

## Chip times and rules check (10 Dec)

Decisions (Dylan): hover shows the second time; a gun/chip switch on tables
where at least 95% of rows have both; chip order is labelled unofficial and
keeps the official position; the switch resets on every page; PBs, records and
podiums never use chip. Recover second times from the sources and use the
re-conversion to check the results rules (findings in
`docs/display-standard.md`, "Rules check").

- [x] Shared rule `scripts/lib/secondTime.mjs`, used by chc, Wellington,
      Kerikeri, Run21, Rotorua, Queenstown/Hawke's Bay, road and trail
      converters. 29 → 159 files with a second time (47k → 168,558 rows).
      Every file rebuilt on scratch: all rows identical apart from the
      second time, except Rotorua (below).
- [x] `OUT_DIR` added to chc, Kerikeri, Rotorua and road (road's stats
      modules go to `OUT_DIR/ts`); chc and Kerikeri input paths fixed.
- [x] **Rotorua**: published positions kept (were renumbered); 2024 marathon,
      2024 and 2025 half stored on the gun time the positions follow; 2014
      "Unknown Partic. 4051" restored (withheld). 5 files, about 5,500 rows'
      positions and 3,300 rows' times change. Stats in `logsDataExt.ts`,
      one identity override (p1909 → p1910) updated.
- [ ] Auckland (`csvToJson`) is not on the shared rule; its data already
      conforms (net on every row, none against direction). Move it when next touched.
- [ ] Bare "Open" category with no gender (Kerikeri 916, Wellington 973 rows):
      show "—"? See display standard.
- [ ] North Shore quarter 2024: 19% of rows have a net time (the PDF lists it
      for few runners), so it gets hover but no switch.

## 2026 results ingested (10 Dec)

Source files uploaded by Dylan (one zip, 27 CSVs), filed under `Race Files/`
in each race's naming. Every converter was first re-run on a scratch copy and
reproduced every committed file before 2026 was added.

- [x] Rotorua marathon / half, Wellington marathon / half, Kerikeri half,
      Onehunga / Orewa / Tamaki half and 10k, Mount Maunganui half / 10k / 5k,
      Devonport 10k, Crater Rim 53K / 30K / 22K, Race Tekapo 50K / 32K / 21K /
      16K / 12K, Kepler Challenge and Grunt. Stats modules and year lists updated.
- [x] Mount Maunganui 2026 is one export for all three distances
      (`All Results - 2026.csv`); the converter splits it by Contest. Its
      Windows-only input path is fixed and it now honours `OUT_DIR`. One row
      per distance has a time but no position and is left out, as before.
- [x] Devonport had no converter (I9). New `scripts/devonportToJson.mjs`
      reproduces every committed file except the 7 "---" rows the corrections
      layer already fixed; those 7 corrections are retired.
- [x] Kepler 2026 Challenge ran on the alternate course (high winds); marked
      contingency, so the 4:03:28 is not a course record. "Over 50 / 60" →
      50+ / 60+; bare "Veteran" kept by name (no ages printed), as Old Ghost.
- [x] Trail: "Not disclosed" gender (Crater Rim 22K, 2 rows) kept with no
      gender; Tekapo "Unknown" category → Open.
- [x] Next editions: Rotorua 1 May 2027, Wellington 4 Jul 2027.
- [x] Omaha half 2026 (1,117) and Devonport half 2026 (654) ingested from
      full downloads; the first uploads stopped at 500 rows. One "---" gender
      row in each is kept with "—".
- [x] Omaha 10k 2026 ingested (671 finishers).
- [x] Editions bumped for races with a 2026 edition: Kerikeri 22, Mount
      Maunganui 10, Onehunga / Orewa / Tamaki 6, Rotorua 59, Devonport and
      Omaha 12 (Wellington 29 earlier).
- [x] Course records confirmed from the 2026 results (previous mark kept
      in `previous`): MtM half W Tippins 1:15:04; MtM 10k Oakley 31:03 /
      Gimenez 34:28; MtM 5k Kemp 15:12 / Pugh 17:16; Onehunga 10k W Lythe
      36:57; Tamaki 10k Loveday 34:15 / Thompson 37:25. Nationality left
      "—" where the results carry none.
- [x] Wellington marathon W 2:46:06 Burgess 2026 confirmed by the organiser
      (wellingtonmarathon.co.nz/categories-prize-pool lists it as the course
      record, 11 Dec). Previous mark kept. The same page gives Dan Lowry's
      2:22:43 men's record as USA; raceMeta says NZL.
- [x] Rotorua marathon records set from the 2026 results (Dylan's call, 11
      Dec): M 2:19:32 Balchin, W 2:43:44 Styblova, previous marks kept. The
      organiser publishes no course record (rotoruamarathon.co.nz/about/history),
      so these are fastest on file.
- [ ] Rotorua: coverage called Hicks's 2:21:49 the fastest in 22 years, so
      faster pre-2001 marks exist off file. Source them if the race page is
      to claim an all-time course record.
- [ ] Hawke's Bay marathon M/W records predate its 2026 results; review.
- [ ] Rotorua 2026: the file has only gun time, but places follow chip time
      (183 marathon / 296 half rows a few seconds out of order). Kept as
      published; in the audit baseline (order-inversions 12 → 14). A file
      with the chip column would let the leaderboard rule apply.
- [ ] Race dates for the 2026 editions are not added (no source yet).

## Merged with main (11 Dec)

This work met main's Auckland 2026, Hawke's Bay 2026 and the build check
`auditDerivedFigures.mjs`, which now runs in `generate` alongside the archive
audit.

- [x] Next edition set to "2027" (a year alone, no source for the date) for
      Devonport, Omaha, Kerikeri, Onehunga, Orewa, Tamaki River and Mount
      Maunganui halves, on the race page and the /races row.
- [x] Wellington BACKLOG entries for 2005, 2012 (marathon) and 2010 (half)
      deleted: the check no longer fails on them.
- [x] `auditArchive.mjs` stat drift treated Auckland Marathon's event key ""
      as no match. Hidden until now: the Auckland tables lived in
      `logsDataExt.ts`, which the `*Data.ts` scan skips; main generates them
      into `aucklandData.ts`. Both Auckland tables now agree with the files.
- [x] Audit baseline raised for Auckland 2026 as published: name.annotation,
      name.digits and name.single-word +1 each (one row each in the 2026
      files), edition.bib-shared 0 → 1 (2 bibs in both the 2026 half and
      marathon), identity.same-edition-twice 643 → 663 and
      identity.multi-person 2047 → 2118 (new names meeting the canon).

## Carried over from the audit (outside the step plan)

- [ ] Legacy `scripts/buildSearchIndex.cjs` and `public/data/search-index.json`:
      unused, delete both.
- [ ] `convert-omaha.cjs` sits at the repo root; move it under `scripts/` or
      fold it into `roadToJson.mjs`.
- [x] Waterfront has no converter: the 4 broken rows have to be corrected
      through the corrections layer (step 4) or by re-sourcing. *Done in step 4:
      name, time and category from the source CSV.*
- [ ] 18 remote branch heads (TODO §7).
- [ ] Main JS bundle is 622 kB (vite warning); code-split.
