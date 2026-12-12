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
      `npm run generate`, lint, typecheck and tests all pass as of 2026-12-11.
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
      Chip-timed (recorded in DATA-SOURCES). First held 2024; next edition
      14 Mar 2027 (organiser's site, 11 Dec).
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
- [ ] **Dunedin Marathon (new race)** — page live at `/races/dunedin-marathon`.
      - [x] **Modern era, 2018–2019 and 2022–2025** (marathon, half, 10 km):
        10,191 finishers, extracted once from the PDFs to CSV
        (`scripts/dunedinPdfToCsv.py`) and converted as an ordinary road
        family. PDFs stay on Drive; provenance and quirks in DATA-SOURCES.
        Done 2026-12-11.
      - [ ] **11.7 km, 2015–2017**: its own series (a different distance).
      - [ ] **Older eras**: marathon 1979–2017, half 1984–2017. Layouts differ
        (1985, 2005 …), so one reader per era, each checked the same way.
      - [x] **2026 (the 46th, 13 Sep 2026)**: 2,274 finishers (marathon 487,
        half 1,289, 10 km 498) from the PDFs Dylan supplied. Wave start: the
        official time is net and places follow it, so 2026 stores net with gun
        as the second time. Done 2026-12-11.
      - [x] Next edition date: 12 Sep 2027 (Race Register).

## 2. Questions for Dylan
- [x] **Taupō 10 km 2020–2024** — keep (Dylan, 2026-12-06).
- [x] **Queenstown 2017 & 2018 — which ranking is official?** *Settled 11 Dec:*
      ranked on the published placing that follows the stored time (Net Pos for
      2017 and the 2018 half, Gun Pos for the 2018 marathon); tally. (Files are on
      hand for both years, marathon and half — the question is which order.) The main
      `Position` column follows neither time in the file. In 2017 the only time
      is net and it matches the secondary "Net Pos"; in the 2018 marathon the
      time matches "Gun Pos". Check the official results (or the organiser) for
      which order is the published leaderboard and which time it shows.
- [ ] **Tarawera 2015 100 km — Clement Dumont, 18th in 11:21:41?** Listed
      between 9:40 and 9:54 finishers; looks like a typo for ~9:4x. Check the
      official result.
      *12 Dec:* three more 2015 rows have the same shape, a time 30 minutes to
      4½ hours slower than the runners placed either side: 100 km 174th
      (13:38:04 between 13:03 and 13:08) and 424th (18:41:28 between 17:30 and
      17:49); 60 km 152nd (13:44:55 between 9:10 and 9:12). The places look
      right and the times don't. Kept as published; if the official results
      agree, these could be queried (crimson) like the Brands.
- [ ] **Rotorua 2026 — gun times needed.** The 2024 and 2025 exports carry a
      second column ("Run", the gun time) and their places follow it; the 2026
      marathon and half exports have only "Time", which is chip time, while
      the places still follow gun (202 and 337 rows faster than the runner
      placed ahead, by a median 15 s and 45 s). So 2026 stores chip times
      where every other year stores the ranking time. Can you get the 2026
      results with the gun time (the same export as 2025)? Until then the audit
      keeps both files flagged.
- [x] **Hamilton: year first held.** Established 2024 (Dylan, 2026-12-06) —
      the archive holds every edition; coverage gap removed.
- [x] Remaining high-priority road races (from the Phase 1 inventory in Drive):
      Kirikiriroa Marathon, Tauranga Marathon, Buller Gorge Marathon, plus Dunedin.

- [x] **Dunedin — three source checks** (Dylan, 2026-12-11): (a) 2023 10 km,
      Jemma Tunoka, age 89 with 55:15: probably a typo but not checkable; kept
      as published and listed as `value-doubtful` in incomplete-records.json
      for the contribute page. (b) 2022 marathon, Dave McLean 5:14:24 and Josh
      Alexander 5:06:09: correct as published. (c) 2024 marathon, Emmett
      Cullen 7:01:00 "estimated": kept, he is on the official results.

- [ ] **Kirikiriroa page details.** kirikiriroamarathon.co.nz didn't resolve
      from here. Needed: the race website/entry link, start/finish venue, course
      description, next date, year first held. Also: were there editions in
      2017, 2021, 2022, and a half marathon before 2026?

- [ ] **Buller Gorge.** (a) The 2025 finish splits say "21.5km" and "42.5km" —
      does the course run long, or is that just the split label? (b) Race page
      details from bgm.nz: venue, course, date, entry link.

- [x] **Cambridge 2022 10 km winners.** Heather Brand (70–74) 33:24 and
      Richard Brand (75–79) 33:27 — far beyond anything at those ages.
      *Settled as queried:* shown as published with the crimson "Unverified"
      mark, kept out of records, PBs and podiums, and listed in
      `docs/contribution-list.md` with what would settle them (likewise Sarala
      Meenken, Kerikeri 2008). Open only until someone supplies evidence.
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

- [ ] **2026 results still to come** (Dylan, 2026-12-12): Whanganui Three
      Bridges (held 6 Dec; not online yet), Kaikōura (not online yet), Nelson
      (held 1 Nov). Ring of Fire 2023 and 2026 are online but split by gender,
      not one overall list: waits.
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
- [x] **Leaderboard time rule** (Dylan, 2026-12-06): the stored time is whatever
      the official standings are ranked on — that is what counts for PBs.
      Archive-wide check: every family already obeys it EXCEPT
      · Queenstown 2023: switched to `Run` (step 6c).
      · Queenstown 2017–2018: still blocked on the question in section 2.
- [x] Taupō half 2025: 818 positions past 999 were truncated by the PDF — fixed.
- [x] Mojibake in published names: tidied in step 7a (the corrections layer).
      Lost characters ("?"): 105 restored 11 Dec where the same name is spelled
      in full elsewhere on file; 255 have no spelling anywhere and stay as
      published (`npm run audit -- --check name.lost-char`).
- [x] 4 Waterfront rows with a finish time in the category field: fixed with
      bibs in step 7b.
- [x] Confirm two short-looking files: Omaha 10k 2015 (71 vs ~436 median),
      Tamaki half 2021 (40 vs ~168). *Checked 12 Dec:* both complete as published
      (Omaha's overall and gender places are contiguous, and the 10 km grew
      every year after; Tāmaki 2021 ran on 12 Dec 2021, just after Auckland's
      lockdown, with 40 timed runners). Explained in `auditExceptions.json`.
- [ ] 45 results with no surname (Taupō PDFs) — `public/data/incomplete-records.json`.
- [x] **/races index**: now derived from the race pages (`src/data/raceIndex.ts`),
      so every race appears. Next dates taken from the Race Register
      (2026-12-12). Still blank or vague: Cambridge, Nelson and South Island
      (the register's date is the 2026 edition, already past), Kaikōura and
      Kirikiriroa (none given), and Whanganui ("2027"; the register's 6 Dec
      2026 is past). Coatesville 14 Feb and Maraetai 14 Mar 2027 confirmed by
      Dylan from the race sites (the register had 4 Feb and 4 Mar).
- [ ] **Course records not set** for Whanganui, Saint Clair, Taupō, Huntly and
      Hamilton — pages now say "not yet confirmed" instead of an empty section.
      Set them where the organiser publishes records or the archive holds every
      edition on the current course. Hamilton holds every edition (2024–26), but
      the organiser's 21 km GPX is labelled "2025", so the course may have
      changed after 2024. Was it the same course all three years?
- [ ] **First Tier walkers (Hamilton and Mount Maunganui).** Hamilton's site
      offers every distance as "Run/Walk"; neither race's results mark walkers,
      and both fields run to 4 h (half), 3 h (10 km) and 1 h 20+ (5 km). Every
      other race leaves walkers out. Leave these as published, or exclude
      past a cut-off time? *Mount Maunganui decided 11 Dec:* the 5 and 10 km are
      open to all, so those finishers stay. Hamilton: same question, open.
      Evidence (12 Dec, hamiltonhalfmarathon.co.nz/information.html): "Walkers
      are welcome to enter in the 21km", with no separate walk category, and
      awards go on mat time; so the same reasoning as Mount Maunganui would
      keep them.
- [x] Mount Maunganui chip timing: *checked 12 Dec.* The 2026 results as the
      timer publishes them (raceresult event 402858, read through RacetimeNZ's
      results feed) carry one time column, no gun/chip pair and no walker
      marker, so there is no second time to add. Finishers match the archive in
      all three distances (2,161 / 1,484 / 549; the feed adds one DSQ or DNF
      row each, which the archive leaves out).
- [x] TypeScript errors: none left (`npm run typecheck` is clean).

## 5. Athlete identity audit (biggest job)
- [ ] 2,181 profiles flagged as possibly more than one person (12 Dec, after
      the Dunedin and 2026 data); 637 of them hold two finishes in one edition.
      203 were split on age evidence 11–12 Dec (`scripts/proposeAgeSplits.mjs`);
      the rest need evidence other than age. Flagged profiles withhold PB marks.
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
- [x] Stale branches: gone (only `main` on the remote); `CLAUDE.md` is in place.
- [ ] Code follow-ups are tracked in `docs/archive-work-tally.md`.
