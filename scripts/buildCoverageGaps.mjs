#!/usr/bin/env node
/**
 * Editions the archive knows exist but does not hold.
 *
 * Distinct from public/data/incomplete-records.json, which lists results we DO
 * hold but know to be defective. This is the other half of being honest about
 * coverage: a race page showing 2019 and 2022-2026 looks complete unless
 * something says the event has run since 1981.
 *
 * AUTHORED, not derived — a gap is by definition absent from the data, so it
 * cannot be computed from it. Each entry records what is missing, how it is
 * known to exist, and where it might be recovered from, which is exactly what
 * a contribute page or an approach to an organiser needs.
 *
 * Run as part of `npm run generate`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(path.resolve(__dirname, '..'), 'public', 'data', 'coverage-gaps.json');

const GAPS = [
  {
    raceSlug: 'auckland-marathon',
    race: 'Auckland Marathon',
    missing: 'Half marathon 2026, finishers after 4,650th place (slower than 2:22:34), and all DNF/DQ rows',
    held: 'Half marathon 2026, places 1–4,650',
    evidence: 'The supplied "Half Results - 2026" file (and the matching tab in the Auckland Marathon '
            + 'workbook) stops at place 4,651 at 2:22:34 with no DNF, DNS or DQ rows. Every other '
            + 'year runs to the last finisher, past 3:30, and 2024–25 held 6,100–6,600 finishers. '
            + 'Its field size, median and average are therefore low for 2026.',
    lead: 'https://aucklandmarathon.co.nz/athlete-info/results-records/',
    note: 'An export cut-off, not a gap in the event. Re-exporting the full half results would close it.',
  },
  {
    raceSlug: 'huntly-half-marathon',
    race: 'Huntly Half Marathon',
    missing: 'Half marathon, 1981–2018 and 2020–2021',
    held: '2019, 2022–2026',
    evidence: "The organiser bills it as New Zealand's longest-running standalone half marathon, "
            + 'established 1981, with the 2026 running its 46th. Their history pages carry a '
            + 'year-by-year account back to the first race — 150 starters outside the Huntly '
            + 'Police Station on 22 February 1981, won by John Graham in 66:38 with Alison Roe '
            + '15th; John Walker won in 64:45 the following year from 540 runners.',
    lead: 'https://huntlyhalf.co.nz/history/',
    note: 'Roughly 39 editions of a nationally significant event, with the organiser holding the record.',
  },
  {
    raceSlug: 'huntly-half-marathon',
    race: 'Huntly Half Marathon',
    missing: '10 km, all years',
    held: 'none',
    evidence: 'The 10 km has run since 1996, when the Hamilton club took over organising. Every '
            + '"10K Results" CSV supplied is byte-identical to that year\'s half marathon file, '
            + 'and its own Course column reads "Half marathon" — the 10 km results were never '
            + 'actually exported.',
    lead: 'https://huntlyhalf.co.nz/',
    note: 'An export error at source, not a gap in the event. Re-requesting the files would close it.',
  },
  {
    raceSlug: 'taupo-marathon',
    race: 'Taupō Marathon',
    missing: '10 km and 5 km, 2019',
    held: '10 km 2020–2025, 5 km 2020–2025',
    evidence: "The 2019 all-results PDF contains a marathon table only, unlike 2020-2025 which "
            + 'carry all four distances. Whether the shorter events ran in 2019 is not '
            + 'established by the sources held.',
    lead: 'https://www.taupomarathon.co.nz/',
    note: 'Confirm first whether these distances were run in 2019 at all.',
  },
  {
    raceSlug: 'cambridge-half-marathon',
    race: 'Cambridge Half Marathon',
    missing: 'All distances, 2023 and 2024',
    held: '2011–2018, 2022, 2025',
    evidence: 'The Race Register lists 2023 and 2024 as missing years for this race.',
    lead: '',
    note: 'Not established whether 2019–2021 were held.',
  },
  {
    raceSlug: 'south-island-half-marathon',
    race: 'South Island Half Marathon',
    missing: 'Half marathon, 2020',
    held: '2017–2019, 2021–2025',
    evidence: 'The 2020 PDF\'s sections are "Virtual & Actual": virtual entrants are listed '
            + 'among those who ran the course with nothing to tell them apart, so it is not ingested.',
    lead: 'https://results.raceroster.com/v3/events/z5sj23muc4rtam5m/race/139418',
    note: 'The Race Register\'s Data Sources sheet links Race Roster pages for 2017–2023; '
        + 'they may mark virtual entries.',
  },
  {
    raceSlug: 'nelson-half-marathon',
    race: 'Nelson Half Marathon',
    missing: 'Half and 10 km, 2019–2021',
    held: '2017, 2018, 2022–2025',
    evidence: 'Drive holds 2019 men-only and 2020 women-only half marathon extracts (gender places, '
            + 'not the overall leaderboard); the "10K" files are a copy of the 2019 half and a 2020 5 km. '
            + 'No 2021 files.',
    lead: 'https://www.thenelsonhalf.co.nz',
    note: 'Needs the full (both-gender) 2019 and 2020 results; check whether 2021 was held.',
  },
  {
    raceSlug: 'north-shore-marathon',
    race: 'North Shore Marathon',
    missing: 'All distances 2008–2018; the 2019 marathon',
    held: '2007 (half, 10 km), 2019 (half, quarter, 5 km), 2022–2025',
    evidence: 'Drive holds no files for 2008–2018, and no marathon file for 2019.',
    lead: '',
    note: 'Not established which years between 2008 and 2021 were held.',
  },
  {
    raceSlug: 'kaikoura-marathon',
    race: 'Kaikōura Marathon',
    missing: 'Marathon (and any other distances), all years',
    held: 'Half marathon 2019, 2022–2025',
    evidence: 'Drive\'s Kaikōura folder holds only a Half Marathon subfolder.',
    lead: '',
    note: 'The Race Register lists 2020 and 2021 as not held.',
  },
  {
    raceSlug: 'buller-gorge-marathon',
    race: 'Buller Gorge Marathon',
    missing: '10 km, 2024–2026',
    held: '10 km 2023 only',
    evidence: 'The Race Register\'s Data Sources sheet lists the 10 km results pages for '
            + '2024 (OneTime Sport) and 2025–2026 (Barefoot Sport); the Drive 10K folder is empty.',
    lead: 'https://events.barefootsport.co.nz/event/1284/results?round=3743',
    note: '2024: events.onetime.sport/event/1546/results?round=8906; '
        + '2025: events.barefootsport.co.nz/event/964/results?round=2619.',
  },
  {
    raceSlug: 'buller-gorge-marathon',
    race: 'Buller Gorge Marathon',
    missing: 'Full fields, 1983–2022',
    held: '2023–2026',
    evidence: 'The Race Register records the race as first held in 1983; the race site '
            + 'publishes only each year\'s winning times for earlier editions.',
    lead: 'https://bgm.nz/results/',
    note: 'Winning times alone cannot populate a results page; full fields would need the organiser.',
  },
];

fs.writeFileSync(OUT, JSON.stringify({
  note: 'Editions known to exist but not held by the archive. Authored, not derived — a gap '
      + 'cannot be computed from the data that is missing. Each entry records how the edition '
      + 'is known to exist and where it might be recovered from.',
  authoredIn: 'scripts/buildCoverageGaps.mjs',
  count: GAPS.length,
  gaps: GAPS,
}, null, 2));

console.log(`\n   Coverage gaps      : ${GAPS.length} recorded → public/data/coverage-gaps.json`);
