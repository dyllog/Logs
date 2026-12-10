# Archive quality — running tally of follow-up work

Work found while carrying out the steps in `docs/archive-audit-2026-12.md` §7
that falls outside those steps, to be done once they are complete. Each item
says where it was found. Tick items off here; move anything that becomes a
step of its own into the audit report.

## From step 1 (tooling baseline)

- [ ] **Five React hook-dependency warnings** (`npm run lint`): `Calculator.tsx`
      132 and 180, `Compare.tsx` 1310, `TrailRaceProfile.tsx` 227. Each needs a
      look, because changing the dependency list can change behaviour.
- [ ] Five stale `eslint-disable` comments (`athleteProfiles.ts`,
      `searchIndex.ts`, `Calculator.tsx`, `Compare.tsx`). Remove them.
- [ ] **`chcToJson.mjs --batch` is broken**: it reads `Christchurch Marathon/`
      at the repo root, but the sources moved to `Race Files/`.
- [ ] **Christchurch output can't be reproduced**: re-running the converter adds
      `netTime`/`netSec` to all 36 files, which the committed files lack. Decide
      whether to regenerate (adds data, changes no position or time).
- [ ] **Hawke's Bay and Queenstown "16–19" bands are stored as "18–19"** (24
      files differ on re-conversion), apparently from the in-place
      `normalizeCats.mjs` pass. Store the band as published. This changes some
      identity flags, so regenerate and review together.
- [ ] Retire `normalizeCats.mjs`'s in-place rewrite of `public/data`; keep its
      `normalizeCat` function for the converters.
- [ ] README.md is Next.js boilerplate; replace it with the real project README.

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
      every other walk.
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
- [ ] `spotCheckAthleteCanon.mjs` and `emitClusterWorksheets.mjs` still carry
      their own file-key → metadata functions; move them onto `scripts/lib/archive.mjs`.
- [ ] `Race Files/_sources/DATA-SOURCES.md` (line 167) cites the retired
      `verifyMultiEventSplit.mjs`; reword to the audit's `edition.*` checks.

## From step 4 (corrections layer)

- [ ] **Emails are still public in the raw files.** The layer keeps the 11
      email addresses out of every page and every generated file, but they
      remain in `public/data/results-*.json` (served as static files) and in the
      source CSVs under `Race Files/`, and the GitHub repository is public, with
      history. Removing them means editing published data and rewriting git
      history. Needs Dylan's decision.
- [ ] **Unknown gender still merges on name alone** (decision 3). Step 5
      measured it: 2,892 results from whole files without gender (Kerikeri 2003,
      Wellington half 1996/2002, South Island 2017–22, Saint Clair, WUU2K) sit in
      2,573 gendered profiles. Stopping it splits each of those histories in two;
      the row keeps its "—" category either way, so it never counts in men's or
      women's records. Needs Dylan's decision. The canon now refuses any such
      merge that would create two finishes in one edition (none today). The canon
      re-attaches a `?`-gender cluster to the only gendered cluster of the same
      name. With the 52 corrections this moved, for example, Anna Stevenson's and
      Elizabeth Meanata's "X" results (Run21 2025) into their women's profiles,
      and Liam Kelly's and Hollie Brotherhood's "---" results into theirs.
      Probably right, but by name alone; change in step 5 and review the moves.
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
- [ ] **Nationality codes (decision for Dylan):** one country under two codes
      (DEU 323 / GER 49, NLD 167 / NED 29, CHE 59 / SUI 17, GBR / ENG 6) counts
      as two in national placings. Map IOC onto ISO everywhere, or leave as
      published? Also Queenstown "US2" (2016) and "DO2" ×2 (2019).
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
- [ ] `gunTime`/`gunSec` (Queenstown 2023) are stored but not shown; show the
      published gun time on hover, like `netTime`, if wanted.
- [ ] Converters with a broken input path found so far: `csvToJson`,
      `wellingtonToJson` (fixed). Check the rest when each is next run.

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
