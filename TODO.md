# LOGS — working to-do list

Last updated 2026-12-12. Tick items off here as they land, so the next session
starts from this file rather than from the commit history.
For what's needed to add a new race, see `docs/ADDING-A-RACE.md`.
Archive quality work: plan and findings in `docs/archive-audit-2026-12.md`,
follow-ups in `docs/archive-work-tally.md`, live counts from `npm run audit`.

## 0. Launch list (going live mid-January 2027)
Everything that has to happen at or before launch. Add to this whenever
something is built "switched off until launch".

**Hosting**
- [ ] Renew the domain / hosting (Dylan — outside the repo). Build is healthy:
      `npm run generate` and `vite build` both pass as of 2026-12-06.
- [ ] Pick the hosting plan. `vercel.json` points at Vercel, whose free Hobby
      plan is for non-commercial use: check the current terms, and move to Pro
      (or Cloudflare Pages / Netlify) before any sponsorship or paid product.

**Analytics** (built and switched off, 2026-12-12; steps in `docs/ANALYTICS.md`)
- [ ] Choose Plausible or Umami and create the site.
- [ ] Set `VITE_ANALYTICS_PROVIDER` and `VITE_ANALYTICS_SITE_ID` in the host's
      Production environment variables, then redeploy (they're baked in at build).
- [ ] Plausible only: add the Goals `Search`, `Search Result`, `Calculator Used`,
      `Compare`, `Compare Shared`, `404`.
- [ ] Check the provider's live view while clicking round the live site.
- [ ] Add a line to the Methodology page: cookieless analytics, no personal data.

**Trust and privacy**
- [ ] Clear the remaining P0 launch blockers in `docs/archive-audit-2026-12.md`.
- [ ] Give people a way to ask for a correction or removal (a contact address
      or form). Methodology explains how corrections are kept but not how to ask.

**Sharing**
- [ ] Social preview tags (`og:title`, `og:description`, `og:image`) in
      `index.html`: links shared in Facebook and Strava groups show a bare URL
      without them.

**Launch day**
- [ ] `npm run generate`, `vite build` and the derived-figures audit all pass
      on the commit being deployed.
- [ ] Spot-check on the live domain: home, a race page, an athlete profile,
      search, calculator, compare, a 404.

## 1. Data you've supplied — ingest
- [x] **Saint Clair 2007 half** — 123 runners from PDF (walkers excluded; no
      gender/category in the source). Done 2026-12-06.
- [x] **Whanganui 2016, all distances** — 283 runners from PDF. Published per
      gender only, so overall order is derived from time. Done 2026-12-06.
- [x] **Hamilton Half Marathon (new race)** — 2024–2026, half / 10 km / 5 km,
      4,141 results, race page live at `/races/hamilton-half-marathon`.
      Chip-timed (recorded in DATA-SOURCES). Still open: year first held and
      number of editions (needed for the /races index — see section 2).
- [x] **Kirikiriroa Marathon (new race, from Drive)** — marathon 2016, 2018–20,
      2023–26 and half 2026; 1,431 results; page live at `/races/kirikiriroa-marathon`.
      Page has location only: the organiser's site couldn't be read (see section 2).
- [x] **Buller Gorge Marathon (new race, from Drive)** — marathon & half
      2023–26, 10 km 2023; 2,572 results; page at `/races/buller-gorge-marathon`.
      2023 read from the all-event file (the 2023 "Marathon" file lost its hours).
- [x] **Cambridge Half Marathon (new race, from Drive)** — half & 10 km
      2011–18, 5 km 2012–18 (all from PDF), half & 10 km 2022, half & quarter
      2025; 3,896 results; page at `/races/cambridge-half-marathon`.
- [x] **South Island Half Marathon (new race, from Drive)** — half 2017–19 and
      2021–22 (runners' field, from PDF) and 2023–25 (CSV); 2,217 results; page
      at `/races/south-island-half-marathon`. 2020 not ingested (virtual mixed in).
      The race chart now skips values a source can't give (no gender in a PDF)
      instead of plotting them as 0:00, and labels missing years "not in archive".
- [x] **Nelson Half Marathon (new race, from Drive)** — half & 10 km 2017, 2018,
      2022–25 from the Sportscore PDFs; 2,370 results; page at
      `/races/nelson-half-marathon`.
- [x] **North Shore Marathon (new race, from Drive)** — 2007 half & 10 km (CSV),
      2019 half/quarter/5 km and 2022–25 marathon/half/quarter/5 km (PDF);
      5,221 results; page at `/races/north-shore-marathon`.
- [x] **Kaikōura Marathon (Whale Run, new race, from Drive)** — half 2019 and
      2022–25; 416 results; page at `/races/kaikoura-marathon`.
- [ ] **Dunedin Marathon (new race)** — ~100 MB of PDFs, all with a text layer:
      - Marathon 1979–2025 (no 2020–21)
      - Half 1984–2025
      - 10 km 2018–2025, plus **11.7 km** 2015–2017 (a different distance — keep separate)
      `scripts/dunedinPdfToJson.py` already exists but layouts change across eras
      (1985, 2005 and 2024 all differ), so expect several parsers. Do it in eras,
      modern first. Decide whether 100 MB of PDFs goes into git.
      Race page needed afterwards.

## 2. Questions for Dylan
- [x] **Taupō 10 km 2020–2024** — keep (Dylan, 2026-12-06).
- [ ] **Queenstown 2017 & 2018 — which ranking is official?** (Files are on
      hand for both years, marathon and half — the question is which order.) The main
      `Position` column follows neither time in the file. In 2017 the only time
      is net and it matches the secondary "Net Pos"; in the 2018 marathon the
      time matches "Gun Pos". Check the official results (or the organiser) for
      which order is the published leaderboard and which time it shows.
- [ ] **Tarawera 2015 100 km — Clement Dumont, 18th in 11:21:41?** Listed
      between 9:40 and 9:54 finishers; looks like a typo for ~9:4x. Check the
      official result.
- [x] **Hamilton: year first held.** Established 2024 (Dylan, 2026-12-06) —
      the archive holds every edition; coverage gap removed.
- [x] Remaining high-priority road races (from the Phase 1 inventory in Drive):
      Kirikiriroa Marathon, Tauranga Marathon, Buller Gorge Marathon, plus Dunedin.

- [ ] **Kirikiriroa page details.** kirikiriroamarathon.co.nz didn't resolve
      from here. Needed: the race website/entry link, start/finish venue, course
      description, next date, year first held. Also: were there editions in
      2017, 2021, 2022, and a half marathon before 2026?

- [ ] **Buller Gorge.** (a) The 2025 finish splits say "21.5km" and "42.5km" —
      does the course run long, or is that just the split label? (b) Race page
      details from bgm.nz: venue, course, date, entry link.

- [ ] **Cambridge 2022 10 km winners.** Heather Brand (70–74) 33:24 and
      Richard Brand (75–79) 33:27 — far beyond anything at those ages. Wrong
      course, wrong category, or a timing error? Kept as published for now.
- [ ] **Cambridge:** were 2019–2021 held? Is 2025's "Quarter Marathon" the
      same course as the old 10 km? Race page details (venue, course, website).
- [ ] **Nelson 2019–2021.** Drive's 2019 half CSV is men only and 2020's is
      women only (gender places, so not used); the two "10K" CSVs are a copy of
      the 2019 half and a 2020 5 km. Can you get full 2019/2020 results (half
      and 10 km), and was 2021 held? Also: 2025 half 6th, Conor Tarrant, is
      published as female (F20-39). Correct? Kept as published. The 5 km fun
      run is in the PDFs if you want it.
- [ ] **North Shore:** which years 2008–2021 were held, and are there results
      (Drive has nothing for 2008–18 and no 2019 marathon file)? Race page
      details (venue, course, website). Also, is the "quarter marathon" 10.5 km?
- [ ] **Kaikōura:** Drive has the half only. Are there marathon (or other
      distance) results? Race page details (course, website).
- [ ] **South Island Half — two questions.** (Hybrids: bundled into every
      year, as asked — 2018–22 places now derived from time.) (a) **2020**
      mixes virtual and on-course entrants. Is there an on-course-only list
      (Race Roster might mark virtual entries)? (b) The 2017–22 PDFs have no
      gender, so those years have no men's/women's winners. Race Roster may
      have gender. The 7 km is in the PDFs too, if you want it archived.

- [ ] **Kepler Challenge — four questions.** (a) 2004, 2019 and 2020 Challenge
      times are far inside the course record (4:33:37), so they are marked as
      the alternate (bad-weather) course and set no records. Right? What
      distance was the alternate course? (b) The 2025 Challenge file on Drive
      stops at 300th (9:19:26), probably truncated; is there a full copy?
      (c) Grunt results before 2014, if you have them. (d) 2021 was run on
      15 January 2022 and is archived as 2021. OK? Also check the next-edition
      date and the Grunt's distance (drafted at 27 km).

- [ ] **Motatapu — three questions.** (a) 2021 and 2022: held, cancelled or
      missing? Drive has nothing. (b) The 2005–2014 "All Results" PDFs are
      sorted by surname with no places, and their categories don't match the
      names ("Bike Open Female … Darren Blackhurst"), as if a column was sorted
      on its own. Is there a better source? The 2015 marathon/ultra PDFs look
      clean and can be read. (c) Walkers are excluded from the marathon (as on
      road); 2018's 8th (3:40:05) is in the Walker category and goes with them.
      Distances drafted at 42 km (marathon) and 51 km (ultra).

- [ ] **Old Ghost Ultra:** 2022 — held, cancelled or missing (nothing on
      Drive)? First held 2015 — are there 2015 results? Categories carry no
      ages (Open / Vet / Super Vet; Masters added 2025): what ages are they?
      Distance drafted at 85 km.

- [ ] **Northburn 100 — parked.** Drive's files are thin and messy: 2015 50 km
      and half and 2016 half CSVs (no gender, times in tenths); 2021 and 2022
      "All Results" PDFs; 2024 and 2026 xlsx that are PDF-to-Excel conversions
      whose columns shift from row to row (an Age column present on some rows,
      not others). Nothing for 2017–20, 2023, 2025. Six distances (100 mi,
      100 km, 50 km, marathon, half, 10 km). Copied to `Race Files/Northburn
      100/`, not ingested. Is there a better source (the timer's own pages)?

- [ ] **Taupō Ultramarathon — parked.** Drive has only a "normalised" folder
      (earlier tooling, 13 Sep 2026): no categories in any year and no gender
      in 2022–2025. Copied to `Race Files/Taupo Ultramarathon/`, not
      ingested. Are the timer's original exports anywhere? If not, publish
      2017–2019 only, or all years with 2022–25 ungendered?

- [ ] **Shotover Moonlight — parked.** No CSVs: PDFs for 2012–2020 and 2025,
      saved web pages for 2023 and 2026, xlsx for the 2024–25 vertical km.
      Worth building readers for, or is there a CSV source (the timer's
      pages)?

- [ ] **Ring of Fire:** 2023's PDF is raceresult's "LIVE" list printed
      1 April 2023 at 10:44 — final or a mid-event snapshot? If final, its 73 km
      and 50 km can be read (overall ranks printed). 2026's PDF (100 km, 60 km)
      has category places only: derive overall from time, or leave it out?
      Nothing on Drive for 2020–22 or 2024–25. 70K→72K drafted as one lineage.

- [ ] **WUU2K:** nothing on Drive for 2020 or 2023–2025 — held, cancelled, or
      missing? 2021 has only the 21K (was it the only race that year?). 2016's
      PDF has separate women's and men's tables with no overall place: derive
      the overall order from time (as for South Island's hybrids), or leave
      2016 out? Lineages drafted: 60/62/65 km ultra; 42/43/45 km marathon.

- [ ] **Race Tekapo:** no 32K file for 2024 — the register links the results
      (sportsplits `merrell-race-tekapo-2024/events/2`); can it be saved to
      Drive? In the 2024 16K, six finishers' "Run" time is 8–40 minutes slower
      than their "Time" (e.g. 13th: 1:28:05 vs 2:08:05); places follow Time,
      which is used. Penalties or a timing fix? Distances are the event names
      (50/32/21/16/12 km); real lengths to confirm.

- [ ] **Crater Rim:** 2021 — held, cancelled or missing? The 21K→22K and
      50K→53K changes are drafted as one lineage each; the 80K (2023 only) as a
      one-off. Drive also holds "All Results" PDFs for 2007–2016 — the same
      event? Worth reading?

## 3. Data you'll supply later
- [x] Taupō 2026 (all distances) — ingested from Drive: 535 / 2,040 / 1,031 /
      426 finishers (the "Marathon" file is the all-contest export; filtered).
- [ ] Huntly 10 km results (every "10K" file supplied was a copy of the half).
      Not available online — Dylan digging further (2026-12-06).
- [ ] Buller Gorge 10 km 2024–2026 — the Drive 10K folder is empty; the
      Register lists the OneTime / Barefoot Sport result pages.
- [ ] Huntly historical results, 1981–2018 and 2020–21 (organiser holds them).

## 4. Data correctness fixes
- [ ] **Leaderboard time rule** (Dylan, 2026-12-06): the stored time is whatever
      the official standings are ranked on — that is what counts for PBs.
      Archive-wide check: every family already obeys it EXCEPT
      · Queenstown 2023 (marathon + half): positions follow the `Run` column
        exactly, but `Time` was stored (1,949 + 779 rows out of order). Switch to `Run`.
      · Queenstown 2017–2018: blocked on the question in section 2.
- [x] Taupō half 2025: 818 positions past 999 were truncated by the PDF — fixed.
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
- [ ] 14 pre-existing TypeScript errors (`Compare.tsx`, `SearchOverlay.tsx`; the
      trail config's 50 were fixed 2026-12-06).
      The build doesn't type-check, so these don't block deploys, but one of them
      was a real crash (fixed 2026-12-06: missing import in `InlineSearch.tsx`).

## 5. Athlete identity audit (biggest job)
- [ ] 1,782 Tier 1 profiles likely mixing two or more people.
- [ ] 22,542 fuzzy duplicate pairs awaiting a decision.
- [ ] 62% of athletes have exactly one result — indicates over-splitting.

## 6. Google Drive archive
- [ ] Inventory the Drive folder against `Race Files/`. Trail races ingested:
      Kepler (1988–2025), Motatapu (2016–2026, CSVs), Old Ghost (2016–2026),
      Crater Rim (2017–2025), Race Tekapo (2022–2025), WUU2K (2017–2026),
      Ring of Fire (2018–19). Parked (see §2): Shotover, Taupō Ultra,
      Northburn, and the older PDFs of Motatapu, Crater Rim, WUU2K 2016 and
      Ring of Fire 2023/2026. Road races all done (South Island Half, Nelson,
      North Shore and Kaikōura added).
- [ ] Agree the archive layout (see proposal in chat 2026-12-06), then sync.
- [ ] Review the Race Register's Anomalies sheet (~2,100 rows from earlier tooling).

## 7. Housekeeping
- [ ] 12 stale branches from May 2026; recover the `CLAUDE.md` from
      `claude/add-claude-documentation-AG4zr`, then delete the rest.
