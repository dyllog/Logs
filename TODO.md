# LOGS — working to-do list

Last updated 2026-12-06. Tick items off here as they land, so the next session
starts from this file rather than from the commit history.
For what's needed to add a new race, see `docs/ADDING-A-RACE.md`.

## 0. Get the site back up
- [ ] Renew the domain / hosting (Dylan — outside the repo). Build is healthy:
      `npm run generate` and `vite build` both pass as of 2026-12-06.

## 1. Data you've supplied — ingest
- [ ] **Saint Clair 2007 half** — `Race Files/Saint Clair Vineyard Half/Half Results - 2007.pdf`
      (already in repo; upload is byte-identical). ~210 rows. No gender/category
      columns. Has a "Walk Place" column: walkers must be separated out, not ingested
      as runners. Close the gap in `scripts/buildCoverageGaps.mjs` afterwards.
- [ ] **Whanganui 2016, all distances** — `Race Files/Whanganui Three Bridges Marathon/All Results - 2016.pdf`
      (already in repo; upload identical). Tables headed "Race N - … Run/Walk - Men/Women";
      needs a heading map. Walk tables excluded. Close the coverage gap afterwards.
- [x] **Hamilton Half Marathon (new race)** — 2024–2026, half / 10 km / 5 km,
      4,141 results, race page live at `/races/hamilton-half-marathon`.
      Chip-timed (recorded in DATA-SOURCES). Still open: year first held and
      number of editions (needed for the /races index — see section 2).
- [ ] **Dunedin Marathon (new race)** — ~100 MB of PDFs, all with a text layer:
      - Marathon 1979–2025 (no 2020–21)
      - Half 1984–2025
      - 10 km 2018–2025, plus **11.7 km** 2015–2017 (a different distance — keep separate)
      `scripts/dunedinPdfToJson.py` already exists but layouts change across eras
      (1985, 2005 and 2024 all differ), so expect several parsers. Do it in eras,
      modern first. Decide whether 100 MB of PDFs goes into git.
      Race page needed afterwards.

## 2. Questions for Dylan
- [ ] **Taupō 10 km start year.** You said the 10 km started in 2025, but Taupō's
      own all-results PDFs carry a "10km Run" table every year 2020–2024
      (186 finishers in 2020, 935 in 2024, plausible times). The archive currently
      holds those. Keep them, or is something else going on?
- [ ] **Hamilton: year first held / number of editions.** The organiser's site
      doesn't say, and only publishes results from 2024. Were there earlier editions?
- [ ] Which races (if any) make up the rest of "Wave 1" beyond Whanganui,
      Saint Clair, Taupō, Huntly, Hamilton, Dunedin?

## 3. Data you'll supply later
- [ ] Taupō 2026 (all distances).
- [ ] Huntly 10 km results (every "10K" file supplied was a copy of the half).
- [ ] Huntly historical results, 1981–2018 and 2020–21 (organiser holds them).

## 4. Data correctness fixes
- [ ] Mojibake in published names (9 names, 6 files — e.g. "Gareth Oâ€™neill",
      "Ã‰tienne"). `npm run check:encoding` flags 22 source files.
- [ ] 4 Waterfront rows with a finish time in the category field
      (`results-wf-10k-2019`, `wf-10k-2024`, `wf-half-2019`).
- [ ] Confirm two short-looking files: Omaha 10k 2015 (71 vs ~436 median),
      Tamaki half 2021 (40 vs ~168).
- [ ] 45 results with no surname (Taupō PDFs) — `public/data/incomplete-records.json`.
- [ ] **/races index is missing five races**: Whanganui, Saint Clair, Taupō,
      Huntly, Hamilton (`src/pages/Races.tsx` is hand-written). Each needs year
      first held, number of editions, next date and map position.
- [ ] **Course records not set** for Whanganui, Saint Clair, Taupō, Huntly and
      Hamilton — pages now say "not yet confirmed" instead of an empty section.
      Set them where the organiser publishes records or the archive holds every
      edition on the current course.
- [ ] Mount Maunganui is run by the same organiser as Hamilton (First Tier), and
      Hamilton is chip-timed. Check whether Mount Maunganui is too.
- [ ] 64 pre-existing TypeScript errors (mostly `Compare.tsx`, `SearchOverlay.tsx`).
      The build doesn't type-check, so these don't block deploys, but one of them
      was a real crash (fixed 2026-12-06: missing import in `InlineSearch.tsx`).

## 5. Athlete identity audit (biggest job)
- [ ] 1,782 Tier 1 profiles likely mixing two or more people.
- [ ] 22,542 fuzzy duplicate pairs awaiting a decision.
- [ ] 62% of athletes have exactly one result — indicates over-splitting.

## 6. Housekeeping
- [ ] 12 stale branches from May 2026; recover the `CLAUDE.md` from
      `claude/add-claude-documentation-AG4zr`, then delete the rest.
