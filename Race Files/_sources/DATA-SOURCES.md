# LOGS — Data Sources log

External data brought into the archive, recorded so that any published figure
can be traced back to the thing it came from. The principle is the same one the
archive applies to race results: keep the source file, don't trust a URL to
persist.

Each entry records what was taken, from where, which revision, when it was
accessed, the licence, and what in the repo derives from it.

---

## WMA / USATF road running age standards — 2025 revision

| | |
|---|---|
| **Source** | Age-Grade-Tables, compiled by Alan Jones for WMA/USATF |
| **URL** | https://github.com/AlanLyttonJones/Age-Grade-Tables |
| **Directory** | `2025 Files` |
| **Files** | `MaleRoadStd2025.xlsx`, `FemaleRoadStd2025.xlsx` |
| **Revision** | 2025 — approved 2025-01-10 by the USATF Masters Long Distance Running (MLDR) Council |
| **Version stamp** | Male workbook: `Version 2025-07-27`. Female workbook carries no version stamp; both carry the same approval line. |
| **Accessed** | 2026-08-02 |
| **Licence** | CC0-1.0 (public domain dedication) — attribution given on `/methodology` as a courtesy, not a requirement |
| **Archived at** | `Race Files/_sources/wma-age-grading/` |
| **Derived file** | `src/data/wmaRoad2025.json` |
| **Derived by** | `scripts/buildWmaTables.mjs` |
| **Verified by** | `scripts/verifyAgeGrading.mjs` |

### What is consumed

The `AgeStdSec` sheet — the age standard in seconds, per single year of age,
per distance. Only the four distances the tables are natively developed for are
read: **5 km, 10 km, Half-Marathon, Marathon**. Every other column in the
workbooks is interpolated from those four; LOGS races exactly these four, so no
interpolated value enters the archive.

Age grade % = age standard seconds ÷ actual time × 100.

Standards and factors are taken as a matched pair from one revision. The build
refuses to proceed if the two workbooks disagree on their approval line or
revision year.

### Notes on the source

Recorded because they are surprising, and because a future re-run will hit them
again:

- **The two workbooks are not laid out identically.** The female file names its
  sheets `Age Facctors` / `AgeStanSec` (the typo is in the source) against the
  male file's `Age Factors` / `AgeStdSec`. The female factors sheet also carries
  a duplicated leading `Age` column, shifting every distance one column right.
  The parser resolves sheets by relationship id and columns by header label, per
  sheet — never by position.
- **One cell disagrees with itself.** In `FemaleRoadStd2025.xlsx`, age 100,
  10 km: the `AgeStanSec` value (12172 s) and the value implied by the factors
  sheet (11686 s) differ by 4.0%. Every other adult cell in both workbooks
  agrees exactly. The published `AgeStanSec` value is kept, and the exception is
  listed explicitly in `buildWmaTables.mjs` rather than hidden by a loosened
  tolerance.
- **Child ages diverge by design.** Below 18, the longer-distance standards are
  capped independently of the factor curve, so the two representations do not
  agree there. LOGS never grades those ages; the published values are stored
  unaltered regardless.
- **The female workbook's H:MM:SS sheet is titled "Proposed".** Its seconds
  sheet — the one consumed — is not, and both workbooks carry the same
  2025-01-10 approval line. Worth re-checking on the next revision.

### Replaced

This source replaced a hand-written approximation that derived female factors
as male × 1.10. The real female/male standard ratio varies between 1.073 and
1.364 across the table, so a constant multiplier was the wrong shape, not just
imprecise — worst at exactly the ages where age grading carries the most
meaning. No fallback to the approximation remains in the codebase.

---

## Race result sources — recorded provenance changes

Race results are archived as the organiser published them (`Race Files/`), and
the converters read those files rather than a live URL. Where a source changes
shape mid-history, the change is recorded here: a shift in what the source
records is not a data error to repair, but it does change what the archive can
honestly say about those years.

### Saint Clair Vineyard Half — timing provider changed at the 2022 edition

Three anomalies appear together in the 2022 exports, and they are one event
rather than three:

| | Before 2022 | 2022 onward |
|---|---|---|
| **Position column** | `Position` | dropped; only `Net Pos` |
| **Ranking basis** | gun order | net order — published positions follow the net column with zero inversions, against 28–135 for the gun column |
| **Category / gender** | `Category`, `Gender` | absent entirely |

The 2022 half and 12 km files therefore carry **414 rows with no category or
gender at all**. These are stored as `—`, and age grading declines to grade
them; no band is inferred from a runner's other results, because that would
assert a grouping the source never published.

From 2023 the `Category` and `Gender` columns return, but the net-ranked
positions do not revert. Saint Clair is consequently the one road family in
the archive recorded on **net** time rather than gun — see the note in
`ROAD_FAMILIES`, `scripts/roadToJson.mjs`. Its times read very slightly fast
against gun-timed families, on the order of a minute over the half.

### Saint Clair Vineyard Half — 2014 half is a partial publication

The 2014 source contains 157 finishers, positions 1–157, between editions of
roughly 1,100 and 1,200. It is internally complete — no gaps in the position
sequence — so this is what the organiser published rather than a truncated
file or a parse failure. Recorded as-is; re-sourcing would be the only fix.

### Taupō Marathon — 2023 and 2025 halves recovered from PDF

The organiser shipped `Half Results - 2023.csv` and `Half Results - 2025.csv`
**byte-identical to that year's marathon file** — an export error, not a
publication gap. Ingesting either as a half would have credited a marathon
field with a half marathon they never ran.

Those two editions are therefore read from the family's own all-distance PDFs
(`All Results - 2023.pdf`, `All Results - 2025.pdf`), which are the sole
surviving source for them. Every other Taupō edition comes from its CSV, which
is the better source where both exist.

| | |
|---|---|
| **Recovered** | Half marathon 2023 (925 finishers), 2025 (1,817 finishers) |
| **From** | `All Results - {year}.pdf`, section "Half Marathon Run" |
| **Read by** | `scripts/lib/taupoPdf.mjs`, split by `scripts/lib/splitMultiEvent.mjs` |
| **Verified by** | `scripts/verifyTaupoPdf.mjs` |

**How the reader is trusted.** Six Taupō marathons exist in BOTH formats, so
the PDF reader is checked against the CSV-derived files already in the archive:
it reproduces 1,408 finishers across 2019–2024 exactly on position and time.
Without that gate the extraction mode would have shipped silently wrong —
`pdftotext -layout` interleaves this layout's two column blocks and pairs each
runner with a *different* runner's time, rendering the 2023 winner beside
2:54:48 where he ran 2:36:04. `-raw` pairs correctly, and `-enc UTF-8` is
required as well: the default drops diacritics, turning "Andris Pētersons"
into "Andris Ptersons".

**Known limits of the PDF text layer.** Three names in the 2023 half and nine
in the 2025 half are published without a surname in the PDF itself (position
286 of the 2024 marathon is simply "Sarah"). These are recorded as they appear;
the CSV is more complete wherever it exists, which is why it takes precedence.

**Walk sections are not ingested.** Each PDF holds eight tables — marathon,
half, 10 km and 5 km, each as Run and Walk. LOGS is a running archive, and
merging walkers into running fields would corrupt both the fields and the
course records. The walk headings are listed explicitly in the reader so they
are excluded by decision rather than by falling through.

**PDF-sourced distances, distinct from the CSV years.** The 10 km and 5 km
fields were never shipped as CSV in most years, so they are read from these
same PDFs by the same verified path:

| Distance | PDF-sourced years | From CSV |
|---|---|---|
| Half marathon | 2023, 2025 | 2019–2022, 2024 |
| 10 km | 2020–2024 | 2025 |
| 5 km | 2020–2025 | none — no CSV exists in any year |
| Marathon | none | 2019–2025 |

All of it passes the archive audit (`npm run audit`): no bib appears in two
distances of one edition (`edition.bib-shared`), every winning time is
plausible for its distance (`edition.winner-implausible`), and no field size
departs from its series (`series.field-size-outlier`).

**Known-incomplete records.** 45 results are published without a surname in
the PDF text layer — position 286 of the 2024 marathon is simply "Sarah". They
are stored as published, but a name without a surname canonicalises as its own
athlete and can never be matched to the rest of that person's results, so they
are listed in `public/data/incomplete-records.json` with their recordId rather
than left to look like ordinary data. That file is written by the converter,
not maintained by hand, and is the natural feed for a contribute page.

### Whanganui Three Bridges — distance label varies by year

The quarter marathon is published as `105K` (10.5 km) in 2018, 2020 and
2023–25, and as `10K` in 2017, 2019 and 2022. It is one event at 10.55 km —
one lap of the four-lap marathon course — and is stored under a single
`quarter` distance key. See `ROAD_FAMILIES` in `scripts/roadToJson.mjs`.

### Huntly Half Marathon — the archive holds 6 of ~45 editions

Huntly has run since 22 February 1981 and bills itself as New Zealand's
longest-running standalone half marathon; 2026 was the 46th. The archive holds
2019 and 2022–2026.

The organiser publishes a year-by-year history with winners and race stories
back to the first running — 150 starters outside the Huntly Police Station, won
by John Graham in 66:38 with Alison Roe 15th, and John Walker winning in 64:45
the following year from 540 runners. That is roughly 39 editions of a
nationally significant event, with the record in the organiser's own hands.

Its **10 km is missing entirely**, and this one is an export error rather than
an absence: the 10 km has run since 1996, but every `10K Results - YYYY.csv`
supplied is byte-identical to that year's half marathon file and its own
`Course` column reads "Half marathon". Re-requesting those exports would close
the gap.

Both are recorded in `public/data/coverage-gaps.json`, alongside the other
editions known to exist but not held — see `scripts/buildCoverageGaps.mjs`.
That register is authored rather than derived, because a gap cannot be computed
from the data that is missing.

### Hamilton Half Marathon — chip-timed; PDFs confirm the CSVs

2024–2026, half / 10 km / 5 km, one CSV per distance per year in a single
consistent layout. Each year also ships an all-distance PDF ("Finisher List").
The two were compared row by row on position, bib and time: **4,142 rows, 0
mismatches**, and each PDF's "Number of records" footer equals that year's
three CSVs combined, so the PDFs hold no walk or other tables the CSVs omit.
The CSVs are the source; the PDFs are kept as provenance.

The organiser states results are "based on participant's mat time" — chip
(net) time. Published positions follow the single `Time` column with zero
inversions. Hamilton is therefore the second road family, after Saint Clair,
recorded on **net** time rather than gun.

One disqualification (2024 half, position "DSQ") is excluded. The 2024 women's
half winner ran 1:38:06, 12–17 minutes slower than the other two years; that is
what both the CSV and the PDF publish, not a parse error.

First held in 2024 (Dylan, 6 Dec 2026), so the archive holds every edition.

Walkers: the organiser's entry page (hamiltonhalfmarathon.co.nz, read 11 Dec
2026) offers each distance as "Run/Walk" and asks 21 km walkers to start at the
back. The results do not mark walkers, so they are in the fields as published.
Next edition: Sunday 14 March 2027, start and finish at Hamilton Gardens. The
same organiser (First Tier) runs Mount Maunganui, which has the same question
(`docs/archive-work-tally.md`).

### Saint Clair Vineyard Half — 2007 recovered from PDF

`Half Results - 2007.pdf` is the organiser's spreadsheet ("Final Vineyard Half
Times.xls") printed to PDF on 14 May 2007. It holds two tables — 93 walkers
(bibs 5xx, "Walk Place") and 123 runners (bibs 6xx–7xx, "Run Place") — and
only the runners are ingested. There is **no gender, category or age column**,
so all 123 are stored without one; nothing is inferred from first names.

Columns are surname, first name, town. Surnames can be several words and two
towns are two words ("Wairau Valley"; "Palm North", Palmerston North truncated
in the source), so the reader (`scripts/lib/saintClair2007Pdf.mjs`) matches
towns against an explicit list and stops on any it does not know. Published
places run 1–123 with no time inversions. Town is not stored.

123 runners against roughly 1,100 a year from 2008 is a small first field,
not a partial file: the places are complete and contiguous.

### Whanganui Three Bridges — 2016 recovered from PDF; overall order derived

`All Results - 2016.pdf` publishes **one table per race per gender**, with no
overall placing. The archive's position is an overall finishing position, so
each race's men's and women's tables are merged and ordered by time
(`scripts/lib/whanganui2016Pdf.mjs`). That order is **derived, not
published** — the only Whanganui edition where this is so. Each gender table's
own places are checked to run 1..n first; equal times keep read order.

| Ingested | Men | Women | Total |
|---|---|---|---|
| Marathon | 32 | 21 | 53 |
| Half | 55 | 52 | 107 |
| Quarter (10.5 km — the heading says "10km … (10.5km) 1/4 Marathon") | 37 | 50 | 87 |
| 5 km fun run | 18 | 18 | 36 |

Not ingested: every walk table; the corporate relay (team results); Damien
Wood's "All Distances 80.0km" in 11:32:16 (unplaced, across every event); and a
bare "1:20:35 422" line with no place or name after the 10 km women's table.

The PDF must be read with `pdftotext -layout`: `-raw` bunches several headings
together away from their tables, which would attribute rows to the wrong race.

### Kirikiriroa Marathon — first race taken from the Drive archive

Files copied unchanged from the Google Drive archive
(`Kirikiriroa Marathon/Race Data/…`) on 2026-12-06. The Drive file is the
master copy; the sha256 below lets anyone confirm the repo copy is the same file.

| File | Drive file id | Source (Race Register, Data Sources) | sha256 |
|---|---|---|---|
| Marathon Results - 2016.csv | 1qv_SkqrJd9g-kiuqucXykttBIMfYbSZv | webscorer.com/racealldetails?raceid=64771 | cf66e8b7…0db82 |
| Marathon Results - 2018.csv | 1LdQEzS1gEPFTGBtHLI0IN_bFx-LlMZbv | events.onetime.sport/event/192/results | 54e24508…ed168 |
| Marathon Results - 2019.csv | 1IR-1L7AP-vrZ4bzcmFC33llPyjDbTG-q | results.timingsports.com/list/kirikiriroamarathon/2019/42KM/ | 5f036767…679ba |
| Marathon Results - 2020.csv | 13tt2tpeyKURHFAAT6Vp0Qdak5UoBaTCa | …/2020/42KM/ | def2f589…a260d |
| Marathon Results - 2023.csv | 1RtMZ9m-Ggt8Ud7ep4J7kUzeBicRGWXBC | …/2023/42KM/ | d9ef4789…51a84 |
| Marathon Results - 2024.csv | 1sJDDN-6SmClgTe76D2IMsIUoDgmfoP_6 | …/2024/42KM/ | ecd976e8…f8d4 |
| Marathon Results - 2025.csv | 1ftivJ2a6hq-TXB5rUgDPQnf8UK7izfwh | …/2025/42KM/ | e5ce8159…54ac1d4 |
| Marathon Results - 2026.csv | 1WEZE82H9_vYtBXo2ZoRg3CjLqEW8RhLV | …/2026/42KM/ | 1e5c2317…bfbd4 |
| Half Results - 2026.csv | 1d-mCeKpkjKXFafDUpRMabE_9ye0EzBRL | …/2026/21KM/ | bfe93415…f6a46e |

Full hashes: `sha256sum "Race Files/Kirikiriroa Marathon/"*`.

- **2016 has no header row.** Columns are Position, Bib, Name, Gender, Time,
  declared in `ROAD_FAMILIES.kirikiriroa.assumedHeader` (the file is not edited).
  No category in the source.
- **2018 appends the club to the name** ("Gene Rand YMCA Auckland Marathon
  Club"), with the club repeated, cut to 30 characters, in its own column. The
  converter removes the club text from the name only where it finds it there.
  One junk line (position "8286006", no name) sits between places 96 and 97 and
  is dropped.
- **Timing.** Positions follow the single `Time` column in every year (gun).
  2019 and 2020 also carry Net Time, which positions do not follow; it is kept
  alongside.
- **2026 marathon** publishes three ties (places 123, 125 and 132 are shared
  by two runners on the same time). Kept as published.
- The Register's Data Sources row for 2025 points at the 2026 URL (a typo
  there); the 2025 URL above is the pattern the other years follow.
- No results have been found for 2017, 2021 or 2022, and no half marathon
  before 2026. It is not known whether those editions were held.

### Buller Gorge Marathon — 2023 read from an all-event file

Copied unchanged from Drive (`Buller Gorge Marathon/Race Data/{Marathon,Half Marathon}/…`)
on 2026-12-06. Full hashes: `sha256sum "Race Files/Buller Gorge Marathon/"*`.

| File | Drive file id | Source (Race Register) | sha256 |
|---|---|---|---|
| Half Results - 2023.csv | 1N_dzsrkcHk7Nmkj3YRTdd91L6nzW1Lgi | bgm.nz/results/2023-results/ | 420797f0…c9a3366ab |
| Marathon Results - 2023.csv | 1y3h9RPotH-Er4ueT5-6qD6U7BBqjVSjY | bgm.nz/results/2023-results/ | 3ba98334…de9f7551e |
| Half Results - 2024.csv | 1j2jEqz0UCswbP8AN2c_6fPfV2MNeYVPS | events.onetime.sport/event/1546/results?round=8905 | 856f04e0…41dff447e |
| Marathon Results - 2024.csv | 13SER2X3mNZzl6NiUZ55hBIo4kQtwxzIO | events.onetime.sport/event/1546/results | 49a610bb…ea9a0dd8b |
| Half Results - 2025.csv | 1AecbGWfwtKb3zYxWmonBzg0m9OvxVbXw | events.barefootsport.co.nz/event/964/results?round=2617 | 6d7851bd…8d971bbf2 |
| Marathon Results - 2025.csv | 1SC8SPIFJCOq1P-g6YAQFEYTKPjzOhzs6 | events.barefootsport.co.nz/event/964/results | 40f65c64…a62b5ddbc |
| Half Results - 2026.csv | 1pIxizBvdh8jp-7uy57X7NlrzdVbNpNF1 | events.barefootsport.co.nz/event/1284/results?round=3741 | 60058965…4461e6647 |
| Marathon Results - 2026.csv | 11nDa31MmjwTE_51lIOXC0FBEA5TT719o | events.barefootsport.co.nz/event/1284/results | 89f9c2f2…32d3900e3 |

- **"Half Results - 2023.csv" holds every 2023 event**, one per row in a
  Contest column, positions restarting per event: Marathon Run 133, Half
  Marathon Run 548, 10km 208, Marathon Walk 12, Half Marathon Walk 147,
  Relay 45, Wheelchair 2. The marathon, half and 10 km are each read from it;
  walks, relay and wheelchair are excluded.
- **"Marathon Results - 2023.csv" is not used.** Same 133 runners, but every
  time has lost its hours ("46:46.5" for the winner's 2:46:46.5), giving a
  29-minute median. The Race Register's Anomalies sheet flagged the same.
- **The 2023 10 km is a single event** with no run/walk split (58 men,
  150 women, median 1:27:53), so it likely includes walkers. Kept as published.
- **2024 names carry the town** where one was given ("Steven Gibson
  Westport"): 54 rows, the town removed by `nameCarries`.
- **Categories.** 2023 lists most runners under a prize label ("Overall Male
  Runner: 1") rather than an age group; they are stored with gender only.
  2024 uses the organiser's prize groupings ("Vet Male Overall 40yrs+" → M 40+).
- **Distance.** The 2025 finish splits are labelled "21.5km" and "42.5km".
  Not established whether the course runs long; filed as 21.1 km and 42.2 km.
- Ties (2024 half 366, 456; 2025 half 259, 392; 2025 marathon 5) are published.
- The Drive 10K folder is empty; 10 km results for 2024–2026 exist at the
  providers (see coverage gaps).

### Queenstown Marathon — 2026

CSVs supplied by Dylan (12 Dec 2026), saved under the folder's naming
(`Queenstown Marathon - {Marathon|Half} Results - 2026.csv`), converted by
`scripts/qtHbToJson.mjs`, which now writes `src/data/qtData.ts` and
`hbData.ts` itself (Hawke's Bay regenerated byte-identical). Marathon 2,755
and half 5,592 finishers; places follow Time with no inversions. One Time
column only, so no second time.

- **DNS rows:** 729 marathon and 1,157 half entrants listed as DNS (names
  marked "(#)"), plus DNF and DQ; all excluded.
- **"Not disclosed" gender** (5 marathon, 5 half), printed with a counter on
  the next line ("Not disclosed (1)"): kept with category "—"; before this
  the converter filed them as men.
- **Withheld names:** finishers printed only as an entry number
  ("(#10438)"), handled by the status layer like earlier years'.
- **Same name twice, different runners:** e.g. Cyrian Zumstein (bibs 3430
  and 3431, 3:22:36 and 5:05:28), James Penman (AUS and NZL). Kept as
  published.
- **New half course record:** Oli Chignell 1:06:11 (previous 1:06:29,
  Taonga Mbambo, 2024).

### Cambridge Half Marathon — 2011–2018 from PDF; three layouts

Copied unchanged from Drive (`Cambridge Half Marathon/Race Data/…`) on
2026-12-06. PDFs are the sporty.co.nz downloads listed in the Race Register's
Data Sources sheet; 2022 from events.onetime.sport/event/1003; 2025 from
sportsplits.com/races/cambridge-half-marathon-2025. Full hashes:
`sha256sum "Race Files/Cambridge Half Marathon/"*`.

```
d28fe658…8b74e553  10K Results - 2022.csv
c47c800d…4ea61f39  All Results - 2011.pdf
4ba588bd…6f07144b  All Results - 2012.pdf
791ce9a4…e4b472b5  All Results - 2013.pdf
878b4ce3…2b7dab99  All Results - 2014.pdf
b88a2f52…951c5d9f  All Results - 2015.pdf
89c4d29b…774d4660  All Results - 2016.pdf
f73197dc…9333c38e  All Results - 2017.pdf
09a07018…e6e39124  All Results - 2018.pdf
51c4829b…13135924  Half Results - 2022.csv
ed21a5e1…5979a735  Half Results - 2025.csv
ffa1e9f6…320b1b98  Quarter Marathon Results - 2025.csv
8c7f146d…ec0b6267  5K Results - 2026.csv
d4f37c06…3115e2fd  Half Results - 2026.csv
684536cc…ec65fb93  Quarter Marathon Results - 2026.csv
```

Reader: `scripts/lib/cambridgePdf.mjs` (`pdftotext -layout`).

- **2011** is published per distance **per gender** with no overall placing
  (10 km and half only). Overall order is derived from time, as Whanganui
  2016. Times are printed with dots ("39.53", "1.20.38"). DNS/DNF lines
  carry no place and are not read.
- **2012** is one table with an Event column (half, 10 km, 5 km). Two rows
  print name and town single-spaced (town taken as the last word: Auckland,
  Whangaparaoa). One 5 km row wraps over three lines and reads "Alyssa NO
  SURNAME (Aspire Cambridge Gym)": stored as "Alyssa", listed in
  incomplete-records.json.
- **2013–2018** are one table with an Event column. Walks, the wheelchair
  entry and the 2 km kids' run are excluded. **2013 and 2014 publish the 10 km
  and 5 km as single "Run/Walk" fields**, which are the only fields for those
  distances and are taken whole, so they probably include walkers.
  2014 5 km place 88 (bib 636) has no name and is dropped.
  Grade codes (MM40, SW, YM U18, B14 …) aren't the archive's age bands, so
  rows carry gender only.
- **2022** appends the gym to the name where one is given (9 rows, removed).
  The 10 km is won by Heather Brand (70–74) in 33:24 and Richard Brand
  (75–79) in 33:27 — world-class times for those ages; kept as published and
  queried in TODO.md.
- **2025** files mix walkers into the run fields (Category "Walker"; 15 half
  and 33 quarter finishers excluded); runners keep their published places.
  Runner categories are just "Runner". The 2025 short course is a "Quarter
  Marathon", kept apart from the earlier 10 km.
- **2026** (supplied by the site owner, 11 Dec 2026; SportSplits layout as
  2025) adds a 5 km. Every row's category is "All Ages", so rows carry gender
  only. Non-finishers are marked DNF, DNS or NYS ("not yet started") and are
  excluded, including one DNS and one DNF that print a time. Two half rows
  carry a gender at odds with the name (James Medley, Tyler Thorburn: Female);
  kept as published.

- **2026** (CSV supplied by Dylan, 12 Dec 2026): Category "All Ages" for
  every row, read as no band (as 2025's "Runner"); half 292 finishers and
  quarter 218, with DNF rows excluded. No walkers in the files.

### South Island Half Marathon — 2017–2022 from PDF, 2023–2025 CSV

Copied unchanged from Drive (`South Island Half/Race Data/…`, folder
`11IHIzYIu5tSvKmjH3i1Q3QdSDnUuEsYE`) on 2026-12-06. The Race Register's Data
Sources sheet links Race Roster results pages for 2017–2023
(results.raceroster.com/v3/events/z5sj23muc4rtam5m). Full hashes:
`sha256sum "Race Files/South Island Half Marathon/"*`.

```
10dad385…7001961a  Half Results - 2017.pdf   (Drive 1x3C1JR-6Gd6ZQq5YAZlkZquQ7-6ffCy1)
263e163f…8289e532  Half Results - 2018.pdf   (Drive 1tA1XuDo29kXsRhosKXz-pO-1ekWf4lhw)
93122366…de521d46  Half Results - 2019.pdf   (Drive 1zI0m_7eC8M8suj1kaeZXRLak7f4o6H8J)
e7c43eeb…d762a41e  Half Results - 2020.pdf   (Drive 1ZsSs6iXgliz-p_hYqN29deUgRd94542a) — not ingested
f9323388…fa55021c  Half Results - 2021.pdf   (Drive 1qyIIG4BkPD9tYTVPWnE-LxbgN_zhdU4t)
c3f89865…84faa42a  Half Results - 2022.pdf   (Drive 1o9PukDXcQZwNlbUl7E9qr0pVWH5lWqRA)
13ef15d1…302aab16  Half Results - 2023.csv   (Drive 13Z6o5OFSnQM7Cm0SO8vEVWS15HQB3sQH)
73134a48…6049a5e4  Half Results - 2024.csv   (Drive 1nIKt_OZDjqrxhinRCVSBnJIKYoPfj1vZ)
0ede9505…70d8cae8  Half Results - 2025.csv   (Drive 16KI5gXDYJOiQt53yBQueFgYMwvdAiATu)
```

Reader for the PDFs: `scripts/lib/southIslandPdf.mjs` (`pdftotext -layout`).

- **PDFs (2017–2022)** are "Overall Results" with one section per field, each
  with its own places: half marathon Runners / Hybrid / Walkers, 7 km
  Runners / Walkers, and a kids' dash. **Half marathon Runners and Hybrid**
  are taken and bundled (Dylan, 2026-12-06): merged into one table in time
  order and placed again, equal times sharing a place. Those places are
  derived, not published. (2017 has no Hybrid field, so its places are as
  printed. 2021's Hybrid prints 2:06:39 in 2nd behind 2:08:54.) The PDFs have no gender or category, so those years carry no gender
  (no men's/women's winners or records for them). DNF / "No Time" rows carry
  no time and are not read.
- **2017** prints times as minutes:seconds ("74:57" = 1:14:57). Its places
  were set by hand: 144th is skipped, and "355th equal" is printed on 178:17
  and 179:12. Places are kept as printed (row order matches time throughout).
- **2020** is **not ingested**: its sections are "Virtual & Actual", virtual
  entrants listed among those who ran the course with nothing to tell them
  apart (see coverage gaps).
- **CSVs (2023–2025)** are one leaderboard for every 21.1 km entrant.
  2023–24 have an ordinal "Placing" column ("1st") and no Position. Walk
  categories (2023: 13; 2024: 16; 2025: 10) and virtual entrants (2024:
  category "… Virtual", 5; 2025: Race "21.1km Virtual", 4) are excluded;
  everyone else keeps their published place. Hybrid (run/walk) entrants are
  kept, as in every year.
- 2025 has one name with a lost character in the source ("Miranda B?chel"),
  kept as published.

- **2026** (CSV supplied by Dylan, 12 Dec 2026): the 2023–24 layout again
  (ordinal "Placing", no Position), 303 finishers. No walk or virtual
  categories appear in the file.

### Nelson Half Marathon — 2017, 2018, 2022–2025 from PDF

Copied unchanged from Drive (`Nelson Half/Race Data/…`, folder
`1guoD0TyR0B4RkmmP7oJ9PdCsvBu5fY1q`) on 2026-12-06. PDFs are Sportscore
printouts for Athletics Nelson ("The Nelson Half Festival of Running", Saxton
Field). Full hashes: `sha256sum "Race Files/Nelson Half Marathon/"*`.

```
83accebc…5376c71c  10K Results - 2019.csv   (Drive 1_NOogwwTzp-G54ClaK7BRG9NsynHgBGp) — not used
44e590f0…9791a980  10K Results - 2020.csv   (Drive 1s6-ki3jKeF0pDFMufV659HBOFvxRG1Br) — not used
feecdfe7…e5102a50  10K Results - 2022.pdf   (Drive 1RTbn7y54XXnbWI-bMd1eBP60EbL1pqLF)
26fece57…b0a47f5f  All Results - 2017.pdf   (Drive 1sRLwH5Yzffx_WHKA5jAv8Aqbt3AZfToM)
fcf3b650…df715587  All Results - 2018.pdf   (Drive 1J8akOnlJerOJ06CkpFdKNsaTfiiaYOFp)
f68a2720…a72b8aa2  All Results - 2023.pdf   (Drive 1Barzm_-7xRd2d1e923XB2MhXM3IWpYns)
31f82828…eeaee2df  All Results - 2024.pdf   (Drive 1wSaWZCuAfb2XngSUV2dYprBY2-h4DJzp)
7a04deee…d10fd630  All Results - 2025.pdf   (Drive 1niLEuOev3Mz-42ge5dhMYUYAWQ5eYzrt)
83accebc…5376c71c  Half Results - 2019.csv  (Drive 1eEmDz1wAX2ueEMN5acBy0rlUlPDyqoGT) — not used
fd512e65…386711a6  Half Results - 2020.csv  (Drive 1w3Y2hb1dJ9dK8-1aTZ5PpjyXhPzvkS89) — not used
2d57e6e4…15ecde0a  Half Results - 2022.pdf  (Drive 1Z6l4142glCX079ltzHsDci8R8XMPLW-j)
```

Reader: `scripts/lib/nelsonPdf.mjs` (`pdftotext -layout`).

- Each event is its own table under its name, repeated on every page. Only
  **Half Marathon Run** and **10km Run** are taken. Walks are excluded, and so
  are the 5 km and 2.5 km fun runs (a single "Fun Run & Walk" field from 2023).
- Columns: Place · Race No · Name · [Region, from 2024] · Gender · Division ·
  [DivP, not 2023] · Time. Each page's column header decides how its rows are
  split. A tie prints "=" for the place and shares the place above.
- The 2022 10 km prints hundredths ("38:35.74"), which are truncated.
- 2025 half place 6, Conor Tarrant, is published as Female / F20-39 and kept so.
- **Not used:** `Half Results - 2019.csv` is men only (109 rows, Gender "M",
  numbered as men's places) and `Half Results - 2020.csv` women only (92 rows).
  Neither is the overall leaderboard. `10K Results - 2019.csv` is byte-for-byte
  the 2019 half file, and `10K Results - 2020.csv` is a 5 km ("Running | 5km
  Event", Gender "Female" on every row including men's names).

### North Shore Marathon — 2007 CSV; 2019, 2022–2025 from PDF

Copied unchanged from Drive (`North Shore/Race Data/…`, folder
`1zJuRVHX9BKtZr7moGN_tpci7UmdbeOdx`; the 2007 and 2019 half files from its
`Half Marathon` subfolder) on 2026-12-06. Full hashes:
`sha256sum "Race Files/North Shore Marathon/"*`.

```
999f0b3d…6288c52f  10K Results - 2007.csv       (Drive 1GOA_rkq_r_q3mRdAyeBdEvh3pvNkigMU)
9593824e…aaf26db1  5K - 2019.pdf                (Drive 1Jv21x3Vxc_m-XfP8vkHw0pX0KU2fjtG-)
e4a11dac…bc5e6942  All Results - 2022.pdf       (Drive 1RMHZTaXR6O4965e9tjSGaJuA-f51FmK0)
d9d5b5bb…94758963  All Results - 2023.pdf       (Drive 1OsSUpRR6X7j5LVBpVOINByULDDjZPtRn)
c67e6bc4…e88155f6  All Results - 2024.pdf       (Drive 19_qNKDSCR0PqjLtsn-XGthCzuTFVa4bm)
07d0610b…039512ea  All Results - 2025.pdf       (Drive 129T4Vhih2EHL9vPrl2G7-pbHqbtWBID-)
96c6baf9…3616aaee  Half Results - 2007.csv      (Drive 1ud4ueHk7cgSHtjDvIX1_zouj4dbPgGSa)
c437ff5a…2f5b0528  Half Results - 2019.pdf      (Drive 1r8_csj_F7__dyvWrw2zwJhWGO5mOMrN3)
9ada0c22…c4360528  Quarter Marathon - 2019.pdf  (Drive 1kAYcwvrPUV2OueSEg8gEhmRupx0ndMwy)
```

Reader for the PDFs: `scripts/lib/northShorePdf.mjs` (`pdftotext -layout`).

- **2007** CSVs: half and 10 km, names in capitals. Rows with no place or time
  (140 half, 100 10 km) are entrants with no result and are not finishers.
- **PDFs** are RaceResult "Finisher List" printouts. Each event is its own
  table; Marathon, Half Marathon Run, Quarter Marathon Run and 5km Run are
  taken. Walks and the Kids Marathon Mile are not. 2019 has one file per
  event and no marathon file.
- **Time** is the Official (gun) column, which the places follow with zero
  inversions in every table. Net is kept alongside it, except in 2024 where
  the column is cut to one digit of seconds ("2:50:2"). The two columns
  appear in either order; each page's header decides which is which.
- **Pacers** ("Pacer 04:15:00", gender "Pacer") are ranked in 2023–24
  (2 marathon, 23 half rows) and are dropped; everyone keeps their
  published place.
- 61 entrants are published with a first name only, and are listed in
  incomplete-records.json.
- The quarter marathon is filed as 10.5 km, as at Cambridge and Whanganui.

- **2026** (CSV supplied by Dylan, 12 Dec 2026, saved as
  `All Results - 2026.csv`): one RaceResult export for every event, a
  Contest column naming each row's event; read once per distance
  (`courseFilter`). Marathon 193, half 517, quarter 227, 5 km 90; walks and
  the Kids Marathon Mile set aside. The 11 official pacers are entered as
  named rows ("1.30 Pacer Andrei Plechen", all filed as 45-49) and are
  dropped (`excludeName`), leaving gaps in the half's places. Three names
  carry a smart quote exported as UTF-8 and re-read as Windows-1252
  ("Oâ€™Sullivan"); the converter restores the apostrophe. The three files
  supplied (marathon, half, quarter) were byte-identical copies of this one
  export, so it is kept once.

### Kaikōura Marathon (Whale Run) — half marathon 2019, 2022–2025

Copied unchanged from Drive (`Kaikōura/Race Data/Half Marathon/…`, folder
`1BX9j9AAcrZTZFsDe8soz0X25CAbNHlMb`) on 2026-12-06. Full hashes:
`sha256sum "Race Files/Kaikoura Marathon/"*`.

```
23538f9b…fa667d4b  Half Results - 2019.csv   (Drive 1uGyQ-Chgjf0vtH1i9AAr-7qgJ2DKe8bu)
b70e4040…5606e27d  Half Results - 2022.csv   (Drive 1ETBb0jpzEbKz9El_xOwYHelBPRjit3I7)
094b427b…e2883c24  Half Results - 2023.csv   (Drive 150vDx4aKcBbTG9CAsjRss4TVG1In4UYy)
bdef8ded…70c517cf  Half Results - 2024.csv   (Drive 1lMVMkRKPI_kb2I8D1shsBANnE2X1jvbY)
f61dec7f…172e078e  Half Results - 2025.csv   (Drive 1nXZ0vT-9TtTW8VXwrWISGkvjhSHxE82r)
```

- **2019:** ordinal places ("1st"), no gender column. Categories "M 19-39",
  "F 40-99", "M  0-18" give the gender; the open "40-99" band is stored as 40+.
- **2022–2025:** Position, Bib, Time (to tenths, truncated), Category, Gender,
  Age. 2025's categories read "17 to 39" and are written as a range.
- Only the half marathon is in Drive; the marathon is a coverage gap.

### Taupō Marathon 2026 — RaceTime NZ, exported with scraper v34

Exported by Dylan from racetimenz.com/events/402859/results with the race
scraper (v34) and put in Drive on 2026-12-06; copied unchanged.

```
f40ec413…2e1100c3  Marathon Results - 2026.csv  (Drive 1hqzHKgKKpIP4bKc-GBaurw78n7rOF6Sf)
bcda6c27…67248b93  Half Results - 2026.csv      (Drive 1OztlD3f-O6i-lV2jTxU0PRqdphj6Ii7F)
7a6340b9…290a362e  10k Results - 2026.csv       (Drive 1LKp13NWz4dUSNeqx84SeuATYNQwHiViN)
687a2227…5a99de90  5k Results - 2026.csv        (Drive 1gKbaEJ1pSXnZCyCaWVfM55og8kvQ8Ope)
```

- `Marathon Results - 2026.csv` is the **all-contest** export: a Contest column
  on every row (Marathon / Half / 10 km / 5 km Run and Walk, and a kids' dash),
  places running per contest. The marathon is filtered from it by contest;
  walks and the kids' dash are excluded. Its Half Marathon Run rows (2,243)
  match the separate half file's count.
- The half, 10 km and 5 km files are single contests.
- RaceTime ranks non-finishers after the finishers, by furthest split; rows
  whose Last Split is not "Finish" are non-finishers. Finishers: marathon 535,
  half 2,040, 10 km 1,031, 5 km 426, matching the trial conversion.

### Kepler Challenge — first trail race from Drive (1988–2025)

From Drive's Kepler "Race Data" folder (`1CI_woYQKPHZbZsFmDxkZM6B1JGKz4sG8`):
the organisers' two combined all-years exports, and per-year Challenge and
Grunt files from 2014 (subfolders Challenge `1YuJutkvaNz0HLYAzMtUj3_qUqUMlyHHe`,
Grunt `1rP_2-pXuP5UQPpGEM7VrNCQeeBYrkgNr`). Copied unchanged; the per-year
files go under `{year}/` with their Drive names, the combined files under
`_combined/`. Drive's "normalised" copies were not used (they drop Nationality).

```
57dbd970…86bd4402  _combined/All Results - 1988-2007.csv  (Drive 14rL8TN_LAQdI00DnRGzOKC-Bpaujzvj9)
11a5f3d1…215f8270  _combined/All Results - 2008-2021.csv  (Drive 1JKpi3k2g097BV8BKbERnsC1M3kG6v7Bk)
6d3013b6…2b63d3d8  2014/Challenge Results - 2014.csv       (Drive 1Wu107D-brNpafPx8OCiK8RouP7rsuomP)
9b4a20b4…0790f6ec  2014/Grunt Results - 2014.csv           (Drive 1bNAh1rmJdUAAiEC-8y65_MntB_YasvuN)
3ae6a111…020b89c0  2015/Challenge Results - 2015.csv       (Drive 1x1rzrGc0wVWdRzelc-8kFPjujuJv1cWg)
0eacb8ad…00ddb7e6  2015/Grunt Results - 2015.csv           (Drive 1xrtoEwXmZC4oehQ6I8j8TmZqZE6bUZUR)
694c22ec…b078c2e9  2016/Challenge Results - 2016.csv       (Drive 170YcbcaFEgSt33kyDpFqSr4r1LJBfd1y)
b8ff10c5…a38a679a  2016/Grunt Results - 2016.csv           (Drive 1dDVbYoxK6vyeYNwvImNuQ_Da65PIyKGt)
b361c822…917b465e  2017/Challenge Results - 2017.csv       (Drive 1zjIqvK_4j01kMYJIl6XBPLisvyYsHuq8)
f0e068ba…921891ab  2017/Grunt Results - 2017.csv           (Drive 1TGQLyhC0ulZ3fEPvUe3rCFrulPmh-B0P)
f979840f…5cf8d722  2018/Challenge Results - 2018.csv       (Drive 1mJXukHxgY2f-DrT1AJv5e8S7iTOiITot)
8e28cf90…9e1e92fe  2018/Grunt Results - 2018.csv           (Drive 1zSs2CJwPD8MvrVnIEwQCeFFr9u1CVNM2)
c7c900d1…4b5b2ec8  2019/Challenge Results - 2019.csv       (Drive 1b2UvIuuCPkTErfNGAtb_PUQl0bVCE_7l)
216b075f…c52a2c10  2019/Grunt Results - 2019.csv           (Drive 18wB0aoCky3xBQ5IONPE6SuoJBZnWU2nV)
18624ed0…501eed78  2020/Challenge Results - 2020.csv       (Drive 1MuhQBd1vYT3S-s0I7JTh1_mfvGrGxOpn)
e52fa09e…08f275e6  2020/Grunt Results - 2020.csv           (Drive 1Tzt7o5KJcgHQji7CXWY371juGloEwXlH)
0f2cdcf9…26b96621  2021/Challenge Results - 2021 2022.csv  (Drive 1xmvpwVvW7YyUAfYxCyVA_eOMq5oPBycU)
d94192eb…4233433a  2021/Grunt Results - 2021 2022.csv      (Drive 1piD_vWFc2WhJyg46_g5aVttCDopYKa6z)
9faf1295…24a960fb  2022/Challenge Results - 2022.csv       (Drive 1UyjxJXEjMXa0egvBxJPewgj5o0-tP11h)
fff49141…0367b46e  2022/Grunt Results - 2022.csv           (Drive 1v27vFFDliVLygaZv9r4WjtypzzgO93XL)
6c5ca88d…93afc16f  2023/Challenge Results - 2023.csv       (Drive 1Ev1mH5Lu_qYw5giP6SDAiI58_-mb5-wq)
cf684f31…ab7a5386  2023/Grunt Results - 2023.csv           (Drive 1pJ4n90_EYAlNtSYUFP0wYV5wU-o8mhKT)
e0a74b1a…bbbc436c  2024/Challenge Results - 2024.csv       (Drive 1ANX7pxCMa6q4SX8okVwuOXnYBX4sBGL2)
606f4266…2e189153  2024/Grunt Results - 2024.csv           (Drive 1fmI_Ze0emt5VScn3dMj-JE6kpo7Bz3Vk)
0f314277…e839ba53  2025/Challenge Results - 2025.csv       (Drive 1XJyaTAKM1AQPhYrDrkWATdhSsy7894YB)
d2a09694…4867aa35  2025/Grunt Results - 2025.csv           (Drive 12tR-7kzr2_rx7cxV-5AoC90lkbBxhNm-)
```

- **Combined exports (1988–2013 used):** FirstName · LastName · Gender · City ·
  [BibNo] · Category · Date · Time · Overall. One row per entrant, all years;
  the converter takes one edition by its race Date. No age categories (the
  2008–21 file puts "Kepler Challenge" in Category), so these years are all
  Open. Bibs from 2008 only. Places run 1..n in every year; DNF/DNS rows
  (time "DNF") are numbered after the finishers and skipped. They hold the
  Challenge only — no Grunt before 2014.
- **Per-year files (2014 on):** Position · Name · Bib · Time · [Nationality] ·
  Category · … · [Run]. Categories Open / Veteran 40+ / Veteran 50+ / Legend
  60+ are stored as Open / 40+ / 50+ / 60+. Where both sources cover a year
  (2014–2021), the finisher counts agree; winners' times agree except 2017
  (4:49:59 per-year, 4:50:00 combined). The per-year files are used.
- **2021** was run on 15 January 2022; Drive's files say "2021 2022". Archived
  as the 2021 edition.
- **2024 Challenge:** Drive's download first returned the 2025 file under the
  2024 file's id (16,523 bytes against Drive's 27,790). Re-downloaded; the
  hash above is the correct 27,790-byte file.
- **2025 Challenge** stops at 300th (9:19:26), with no DNF rows and no final
  newline — probably truncated when it was saved. Taken as it stands.
- **Alternate course (assumed):** 2004, 2019 and 2020 Challenge winners and
  medians are far faster than the course record (Martin Dent 4:33:37, 2013)
  and the usual ~8:20 median, so these years are marked as the bad-weather
  alternate course and set no records. To confirm.
- `"O,Malley"` (2001) is kept as printed — probably O'Malley.

### Motatapu — Marathon and Ultra, 2016–2020 and 2023–2026

From Drive's Motatapu "Race Data" folder (`1gH5iplimE51YGoaClCGQ67B6H4V8vrXl`),
subfolders Marathon (`10ZsFDR8z9eQYk0UYlHJb0-l-GjU35nqx`) and Ultra
(`14irUnbdNbe_EVFx4LSuwAsWEEKe2fz6o`). Copied unchanged under `{year}/`.

```
53d20398…a2e16c22  2016/Motatapu Marathon Results - 2016.csv   (Drive 1o47lXieSIPHpLltOb7-UPZSw7oUlV74n)
40d3f28c…afea1e96  2016/Motatapu Ultra Results - 2016.csv      (Drive 1UcnZL9WZoIJ1nl7vpNSLgb0rzVEG6y7t)
12e93a6d…1bb8232e  2017/Motatapu Marathon Results - 2017.csv   (Drive 1EeTks4Yt9hL1ztyd1Yb2GojDEL0ho9NX)
03aa533c…014a234c  2017/Motatapu Ultra Results - 2017.csv      (Drive 1CT14TTjbQ4G1pluBz66gZhkwT3kHZXx9)
ec6c75bf…ab2e730a  2018/Motatapu Marathon Results - 2018.csv   (Drive 1niOvvwnAS2B5dosOZvf53WB42RH-dAOH)
79bf9c16…52768d39  2018/Motatapu Ultra Results - 2018.csv      (Drive 1-YjqzBJSzLVmqjnsAa8HUxwapPMmWNVu)
23677681…18927a1c  2019/Motatapu Marathon Results - 2019.csv   (Drive 19u3io76VcrhP4EdFIxSwYLukMp-LHElL)
4de87181…56ca16df  2019/Motatapu Ultra Results - 2019.csv      (Drive 1_FufKCV8KYPKXwmGgPhkbIG-1bLTwY-A)
31fd8173…a02c9cf6  2020/Motatapu Marathon Results - 2020.csv   (Drive 1j6x0ctQhoFmtjYt8Auzgkaw9pRcLGprP)
e6e602f9…9e8c599f  2020/Motatapu Ultra Results - 2020.csv      (Drive 1zV6MZCaTA9rJczDi64VU-uE3oEgVGwkx)
7e2397e9…db55de59  2023/Motatapu Marathon Results - 2023.csv   (Drive 1bpLmHbLCJAbpkJVY-oBunixJ8M4m6A44)
cc9c0f8b…1fa128aa  2023/Motatapu Ultra Results - 2023.csv      (Drive 1KV-qpV-h_rEdAMZwjP6C0xQ7MR7vD2V1)
c50da0d3…582ed60c  2024/Motatapu Marathon Results - 2024.csv   (Drive 1CMX5xOqKWZs550upHJtmf5JBgLGxKffb)
fcfd3f3a…8a575d0c  2024/Motatapu Ultra Results - 2024.csv      (Drive 1S_0Oeat2nANCjp7EeFQgMraGWUrXoeki)
1e26dbd9…6b4ebfe5  2025/Motatapu Marathon Results - 2025.csv   (Drive 17rMv1cYxvhuc6aDfNfvt13zQS8s5WD98)
6f0d00eb…baae8f5f  2025/Motatapu Ultra Results - 2025.csv      (Drive 1h0lNPg4ZDml4LTNoPYRxJER90wWWutYf)
18f1ea8f…f6ec7596  2026/Motatapu Marathon Results - 2026.csv   (Drive 1c8kKZtqQ9E9QblgVWlJ-NAg6hO6qKmlu)
6ee46782…d6d0b1b5  2026/Motatapu Ultra Results - 2026.csv      (Drive 1uPG-XgbNJQZnQWg15o5cYzZeB7l9sRRq)
```

- Places are the published overall order, 1..n (2016 shares places on equal
  times). Non-finishers ("DNS", "DNF", "Withdrawn during race", "Not yet
  started", "Started and running") have no place and are skipped.
- **Walkers** are ranked among the marathon runners, in a "Walker" (2016:
  "Walk") category. They are excluded, as on road; the runners keep their
  published places. 2018's 8th place (3:40:05) is in the Walker category —
  probably a runner entered as a walker; excluded with the rest. 2019 and 2020
  have no Walker category, so any walkers those years are not told apart.
- Categories as printed: "Run Male 18-39" (2016), "40-49yrs" (2017–18), "18+"
  (the 2017–18 ultra), a category of just "Male"/"Female" (2016 ultra) — the
  band is kept, the last as Open.
- **Not ingested:** `Motatapu Marathon Results - 2015.pdf`, `Motatapu Ultra
  Results - 2015.pdf` and `All Results - 2005…2014.pdf` in the Race Data
  folder. The 2015 marathon PDF is a clean ranked table. The All Results PDFs
  (2005, 2010 checked) are unranked lists sorted by surname, mountain bike
  first, with categories that don't match the names ("Bike Open Female …
  Blackhurst Darren") — the columns look scrambled. See TODO.

### Old Ghost Ultra — 2016–2021, 2023–2026

From Drive's Old Ghost "Race Data" folder (`1A3Urg728MyjCbA4sg4SiGVkIjNXvL7J-`).
CSVs for 2018 on; 2016 and 2017 only as "All Results" PDFs. Copied unchanged
under `{year}/`. (The folder also has All Results PDFs for 2020–2026, which
duplicate the CSVs and are not used.)

```
90da6ad8…26bb8283  2016/All Results - 2016.pdf   (Drive 1jTYXLUqylP5OPt5UzQ9WQoEWEWC3HA-U)
4eb7687e…5d65214a  2017/All Results - 2017.pdf   (Drive 1di-YIIAmrAi4qItDBQsvhMRvV_RTs0JR)
13e68a27…21f0d3f3  2018/OGU Results - 2018.csv   (Drive 1rvtieKLyxqMee_50XmNCQF7U6EZF0NG0)
985522e1…b7251078  2019/OGU Results - 2019.csv   (Drive 1z--zQyqLk09d6vtEm07U4M-YHdqOscee)
271f52fe…b7ccf5d6  2020/OGU Results - 2020.csv   (Drive 11j6uiL9dDdsR1oPZG44ybd30JI8nX9gr)
65838f42…33d58fb7  2021/OGU Results - 2021.csv   (Drive 1pE2y6Is-pArtdkZ9GBD4mv3e9PAZbv6t)
2509f471…5557ff2c  2023/OGU Results - 2023.csv   (Drive 15kj9-MQ8JRtLmaWZrmo6UguJ2EiX1vcL)
ce021343…c74f07f9  2024/OGU Results - 2024.csv   (Drive 1Uc956eidx_4_YqLcgV92omaA7rHlFlkM)
d501c93d…97744735  2025/OGU Results - 2025.csv   (Drive 1ZD_B_JxMqnkm-rt5WjiiHgNpTODIxb1q)
7a984157…99115ed7  2026/OGU Results - 2026.csv   (Drive 1x2lnh38DCaUJpbNkhHIWJQStHIiIDKSN)
```

- **Age categories.** 2025 on, the organiser's race-info page gives the
  ages: Open 18–39, Master 40–49, Vet 50–59, Super Vet 60–69, Legend 70+
  (on day of race). 2016–2024 used three groups (Open / Vet / Super Vet) and
  no published ages. They were inferred on 11 Dec 2026 from the same runners'
  5-year age bands in other races in the same year: Open runners 20–39
  (17), Vet 40–54 (68; 3 aged 35–39, probably a birthday between races),
  Super Vet 55 and over (17), with no Vet at 55–59 and no Super Vet at 50–54.
  So Open → 18–39, Vet → 40–54, Super Vet → 55+. Two Vets of about 300 sit in
  a 60+ band elsewhere that year (e.g. Margaret Hazelwood, 2016), most likely
  runners who entered a younger category. The category names are in the
  source CSVs and PDFs; confirmation from the organiser would settle it.

- **2016–2017 PDFs** (`scripts/lib/oldGhostPdf.mjs`): split-timing reports
  grouped by category, each row ending Overall place · Overall time ·
  Category place. The overall place is taken; rows are put back in overall
  order. DNF and the 2016 relay section are excluded. 2016's 1st is shared by
  Ruby Muir and Ben Aynsley (7:53:21; there is no 2nd), and the relay team
  shared 20th (there is no 21st individual). 2017 prints "=" on six shared
  places.
- **2018–2019 CSVs:** times in tenths ("07:00:31.6"), truncated to seconds
  as on road. Shared places print as "T41"; read as 41.
- **Categories** have no ages: Open / Vet / Super Vet to 2024; Open /
  Masters / Veteran / Super Veteran ("SVeteran" in 2026) from 2025. Kept by
  name — no band is invented.
- **Time vs Gun Time** (2020 on) are identical in every row.
- 2022: no file on Drive.

### Northburn 100 — copied, not ingested

From Drive's Northburn "Race Data" folder (`1gGp0bjjCdq2k6P7owTeHUk3mEEKhUiVE`).
All seven files are here unchanged; none is ingested yet (see TODO §2).

```
139505b7…93ea46cf  2015/50K Results - 2015.csv   (Drive 1rFc5uzHcZdwr0V15LwozLHXNqKrh4apq)
0badc2ca…6302f58f  2015/Half Results - 2015.csv  (Drive 118CGnJTQ9XVDAOYbdoYoxf6GDOMWlQJe)
07aceda4…c7693914  2016/Half Results - 2016.csv  (Drive 1s9Sd-EMPMpqUpgIJwPJSLimQ1xIHDof6)
86ad28e7…ef396389  2021/All Results - 2021.pdf   (Drive 11WfNrpi202nOUiaKjWPgZjNtVSt97xey)
46a0a53e…66bd8623  2022/All Results - 2022.pdf   (Drive 1RVMwsvkcMt0laxmaoDMIZRmJK4NmF1l1)
85ef05b8…d28b4899  2024/All Results - 2024.xlsx  (Drive 1fs50xubcO1_s6suG59F7k00ezVNO4NHZ)
38f08fb1…77ae7877  2026/All Results - 2026.xlsx  (Drive 1afXY_DCJtpw9HGdRU3X-DCAFsmE6OktE)
```

- 2015–2016 CSVs: Position · Name · Bib · Time (tenths) · Category; the
  category carries the distance ("50km - 40-49yrs", "Half 18 - 39yrs") and,
  from 2016, a gender letter ("M 35-49yrs"); 2015 has no gender.
- 2024 and 2026 xlsx: conversions of the timer's PDF, one sheet, each event
  headed "100 km 23rd March 2024 - Overall" etc. The Age column is filled on
  some rows only, so the later columns shift; names carry stray text ("Matthew
  Gummer 2").

### Crater Rim Ultra — 2017–2020, 2022–2025

From Drive's Crater Rim "Race Data" folder (`1g3A8tQOW7St_rhSGGQvzpkZ1HuDZ_BBu`),
one subfolder per year. Copied unchanged under `{year}/`. The Race Register's
Data Sources sheet gives the original pages (sportsplits.com).

```
005af86f…ea1dc310  2017/50K Results - 2017.csv (Drive 10HABamyBbdauTImtmw6BaycgR2qqy3Th)
a4e49d49…80a5ef3e  2017/21K Results - 2017.csv (Drive 1jnIgXT0lxCRRt30W88-WjVzK1HSqNH9G)
883ec1a1…752a8764  2018/21K Results - 2018.csv (Drive 1CZzrQeqIOIngnUnP2eyMbtQcwD4etTt6)
706de10d…d6a79c7a  2018/30K Results - 2018.csv (Drive 1rwb3HLhfzSXu0Uw_kiw4NRJBz7iZ3SBj)
70485dd6…ff3ca365  2018/50K Results - 2018.csv (Drive 1I8l6HVyakbAIHZl14qI0NZoJ_oV_-Ga7)
8f6d3c66…8ad4c772  2019/53K Results - 2019.csv (Drive 1ZYfEsdx3R0VizXc2N1FElQY8h1zeKm58)
6af8ae8f…77375634  2019/21K Results - 2019.csv (Drive 18EEn6DsT3voToB7LFweFVgocrq4DtrFc)
52d07032…9f39e829  2019/30K Results - 2019.csv (Drive 1t2mnPpl0tzBk1z_5wIiT0n-VDQm2bqrY)
8d3e9979…5b7fa5a3  2020/53K Results - 2020.csv (Drive 1CRnm_8_zHgQdLJO_RO8CCoZKXSx9f3gt)
2653e7d7…9a1c92ba  2020/30K Results - 2020.csv (Drive 1ykql6V86Um0j22mB6uREU1BqtqtGF8WI)
a28836b2…e089dc72  2020/22K Results - 2020.csv (Drive 1fs2V9Z8PFiR1WKXiQh7zN2Xzakl0od1K)
2fd1424e…8cc12239  2022/53K Results - 2022.csv (Drive 1DiZ-BFqAwIndKiPhYSsMzQXrmpDPjMK5)
9f19b1df…c6da49f6  2022/30K Results - 2022.csv (Drive 1uIkjMTdQ4fUOKdF_Mqly5C6ljZO1MrwF)
45df9b06…f06c0613  2022/22K Results - 2022.csv (Drive 1VmxcsVKPnCuVhrYJYcc59J_1g9DX_8gr)
64acfd5b…09709c84  2023/80K Results - 2023.csv (Drive 1Hd9-j1U4TZoRZUjZMrQ1-aAuxwPmDgTz)
1e8dd820…fe571ed6  2023/53K Results - 2023.csv (Drive 1EgNlUIxIyx8o3REl57luewywevgY4uCb)
87f6a965…b24ddfed  2023/30K Results - 2023.csv (Drive 1SntdlnmY7UdrxWf4zJ7JIhX6eOUZX-Dx)
2af4fa02…c4e9e3b5  2023/22K Results - 2023.csv (Drive 1omn8xwGxBuEhfqYJ0A-kGDyscfDtoLsr)
455bc038…89dae3b3  2024/22K Results - 2024.csv (Drive 1DziCgM42DuFYVuBAy8pKFj8MWv-Cmgpq)
8d7b1ca5…6c9e5f51  2024/53K Results - 2024.csv (Drive 1zhwPWlW5sU0hLk7TXfB-3gqiLF7yc8N7)
22dcd092…03994e5b  2024/30K Results - 2024.csv (Drive 1uAkB7F3Eds-FdAmvPhPtzAquFleIagYe)
3bd40007…b0068b6c  2025/53K Results - 2025.csv (Drive 1jsp6_bMBjbjZ7GKZpjrUk3SpqOBEuUmZ)
c021fb33…b0298518  2025/30K Results - 2025.csv (Drive 13sBOQk3vYClplOUGQSZWTMgzED-Ddotx)
aa63aa37…900a93d5  2025/22K Results - 2025.csv (Drive 1T15OpjsoJaYr19eEEfqnM9-NRVPmXZfy)
```

- Places run 1..n in every file; non-finishers (DNS, DNF, DQ, NYS, "Not yet
  started", "Withdrawn during race", "Started and running") are skipped.
- Two-person teams (category "Team", gender "Mixed"; 2018 and 2019 long
  course) are excluded; the individuals keep their published places.
- 2017's category is "All Ages" throughout — stored as Open.
- Lineages drafted: 21K (2017–19) → 22K (2020 on); 50K (2017–18) → 53K (2019
  on); 30K from 2018; 80K in 2023 only. Each distance change starts a new
  course era, so records are per distance.
- **Not ingested:** `All Results - 2007…2016.pdf` in the Race Data folder
  (2007–2014 and 2016 seen; earlier era of the event). See TODO.

### Race Tekapo — 2022–2025

From Drive's Race Tekapo "Race Data" folder (`18k18lvsyjC5LrDJwVXu4ZGmEy1zrRj3A`),
one subfolder per distance (50K, 32K, 21K, 16K, 12K). Copied unchanged under
`{year}/`. The Race Register's Data Sources sheet gives the original pages
(sportsplits.com).

```
5656157a…c3ad1a64  2022/50K Results - 2022.csv (Drive 1w6KN0BAWHyNzHnwzOC7g8hZzStgWdPb7)
b3bd2df4…1ad9b61b  2023/50K Results - 2023.csv (Drive 1xAZsRKT0s3KGVFPx3d2n9XdJfw-zYVjz)
63f7ee3e…a5c4ed62  2024/50K Results - 2024.csv (Drive 18dvpPvBT-4rNZ2O9AUkDiIHQFOqVsic6)
978f13c8…34e69949  2025/50K Results - 2025.csv (Drive 1BnnrVjdHu4sf5nn3QileEir-qO9MSlzO)
b2d5ef4c…fd2be930  2022/32K Results - 2022.csv (Drive 10yzElHuE8a3Z8999A9O2Y3rRh1qRFJ5p)
604a2823…e7589bf4  2023/32K Results - 2023.csv (Drive 1NRENhHLpzZi9K7EcG9MzprVNz09H0x_k)
4a66212f…2ab8e5b7  2025/32K Results - 2025.csv (Drive 1qEi4h0Z8pLIgh4XvZDcXCH7qrl5rUvOL)
cfab087c…fc742b71  2022/21K Results - 2022.csv (Drive 1h3xopGEUynS8BfpUAgB0QAmbEbqKj5Er)
fc0173c8…8521f794  2023/21K Results - 2023.csv (Drive 1zFf_xTfgpZaRPBRAjadvb__gHRE-jvPa)
3e1501b6…c6356885  2024/21K Results - 2024.csv (Drive 1U5sEs58uAw8u35v9Ew2oxPIAZFUjUz_0)
cd5fdd84…6c3b9875  2025/21K Results - 2025.csv (Drive 1gxPxznPkTfGOrspaKUAqsDBj0Wzxp7Gm)
7877c995…caeeb3c7  2024/16K Results - 2024.csv (Drive 1LCW3-r2BTXijP-4u_ITJsIJz1AU_llWC)
6c4a8f40…8268706f  2025/16K Results - 2025.csv (Drive 1albMHjYXewqU685eF6mr0n4FUE8SiKiJ)
76874c6e…f29cd8a0  2022/12K Results - 2022.csv (Drive 11binwtM2s6MfqPVQ6bp90QDHw2sOtu0H)
46887f12…2cc28c32  2023/12K Results - 2023.csv (Drive 1PT_bbNxbN-xZHRjI8K8JufvxaLFLtAfH)
6e0cad90…9258740f  2024/12K Results - 2024.csv (Drive 1_oQo4stS4PvtOBCKAdJ2oMR69zIn9BHF)
d47c0b80…130e4258  2025/12K Results - 2025.csv (Drive 1qtXDQBrckOqQhy_B1jpmmcsiZiRUa_8b)
```

- Places run 1..n in every file; non-finishers (DNS, DNF, "Started") are
  skipped. The places follow the Time column.
- 2022's 12K and 21K rank walkers (category "Walker") among the runners: 87
  walkers excluded, the runners keep their published places.
- 2022–2024 carry a "Run" column. It equals Time except on 16 rows: 10 have
  Run 00:00:00, and 6 in the 2024 16K differ by 8–40 minutes (e.g. place 13,
  Time 1:28:05, Run 2:08:05). Time is used; see TODO.
- 2025 adds Nationality and splits the age bands by decade.
- **No 32K for 2024.** The register links its results (sportsplits
  `merrell-race-tekapo-2024/events/2`, mislabelled "50K Results"), but no CSV
  was saved to Drive.
- Drive's listed sizes for the 2023 and 2024 12K files are each other's (20,430
  / 20,356); two downloads gave the same content, and the bib ranges match
  their years (2023: 2xxx, 2024: 3xxx).

### WUU2K — 2017–2019, 2021–2022, 2026

From Drive's WUU2K "Race Data" folder (`1mr2mefyDC4CvdO9SyCzeZ6L_XjRjTr_k`), flat.
Copied unchanged under `{year}/`. The Race Register's Data Sources sheet gives
the original pages (onetime.sport; barefootsport.co.nz for 2026).

```
5bc68ddc…3a224396  2016/All Results - 2016.pdf (Drive 1xBDDCbbtytFwjrs480mCz8EQXcsLB5yY)
c3261a4c…def278ad  2017/All Results - 2017.pdf (Drive 1qro4agtMkh3EzXQsSZacXTIdJAdzPM0Q)
2131daab…302a89ea  2018/43K Results - 2018.csv (Drive 1exZz9stp4mCeJ_98GVq3unlSg2nf-NGS)
1b808bd9…79c5d802  2018/62K Results - 2018.csv (Drive 11gE4PIe8p4OZR2XE0WiQZK_t4kkn1Pf9)
7b2ef6c1…4df8672c  2019/43K Results - 2019.csv (Drive 1VckHusbjKF2oxlgSAZTqib9NvsxCox10)
de726a00…1caad47b  2019/62K Results - 2019.csv (Drive 1NPd5QyTqAxV9Ry4rB-7StrTeOczmmZtm)
4010aa9d…60ba6ae1  2021/21K Results - 2021.csv (Drive 1Sk3Cfpxm8lOFSlANlJeEqZyKm1ckYMc9)
7d1727cd…8641fc02  2022/21K Results - 2022.csv (Drive 15hQV0TXlclFMWrFUsU1J70-p4bR2tkNM)
bc94c1fd…403e368f  2022/43K Results - 2022.csv (Drive 1G4iAQJBE4Iwdh_rxwMLD7oQXM19vGg7m)
3dc3c1be…7aac3e3a  2022/62K Results - 2022.csv (Drive 1ShZ1z-zdnvH5IkbFMlf4NWuY97all0I9)
24cb5ae6…51f46558  2026/21K Results - 2026.csv (Drive 1sSs3JCftIET7375SztCZ2WZ2T0eXzPPw)
9555fc80…21d2fb4c  2026/45K Results - 2026.csv (Drive 1ior7VUjlJFr0wgkH1CviIs1P73xxDewh)
19d51c9b…0af4286a  2026/65K Results - 2026.csv (Drive 1Ka_QWWuir98DxPyTUWRcRNQqRb4vsfGn)
```

- 2017 has only the "All Results" PDF, read by `scripts/lib/wuu2kPdf.mjs`:
  each row carries its event ("62km Ultra Marathon", "42km Trail Marathon")
  and its Overall Place, which is used. The relay is excluded. 82 + 94 rows,
  matching the event column counts.
- **2016 not ingested:** the PDF (Sportscore, 17 Jul 2016: "WUU2K 60km" and
  "42km") prints women and men as separate tables with gender places only; no
  overall place is published. See TODO.
- Categories print the gender and a named band ("Male Open 18-39", "Almost
  Golden 50-59yrs", "Super Duper Vets 70+"); the band is kept.
- Rows with no gender and category "-" (64 in the 2021 21K; 1–4 in 2022 and
  2026) are kept with category "—", as on road.
- Places are as published. 2019 43K: 106th shared (tie, 6:26:40). 2021 21K:
  places 20, 202, 237 and 335 are each printed twice, one second or more apart
  (2:01:30 and 2:01:31 both 20th), and the next place is skipped.
- Rows with a place but no time ("-": 2019 62K 172nd, 2021 21K 107th) are
  skipped as non-finishers.
- Nothing on Drive for 2020 or 2023–2025; 2021 has only the 21K.

### Ring of Fire — 2018–2019

From Drive's Ring of Fire "Race Data" folder (`1CxTmI3l69-pB-Uq731fN33Ubi41JOiAB`),
flat. Copied unchanged under `{year}/`. The Race Register's Data Sources sheet
gives the original pages (sportsplits.com; raceresult.com for the PDFs).

```
e356a370…fd9c9e63  2018/50K Results - 2018.csv (Drive 1rLZyg93yqNm9HhNV1IP36_vTL3ku8Mtb)
b36fac1a…ea205df6  2018/70K Results - 2018.csv (Drive 1yyzM-Tn6cPiY59jInuhKmpRqNBVCiYhO)
22304c73…4a2c3d77  2019/24K Results - 2019.csv (Drive 1euJvkeFRdkFdKN6YXrTcM-e0q6PR9ZFl)
304a6bed…35e3df10  2019/50K Results - 2019.csv (Drive 1KYZh766ahXKp3K1ZLigmIPXhUUg75daW)
5fa509ad…d89846c7  2019/72K Results - 2019.csv (Drive 1AFuVpXdQyP4I6pBHOK4f18aKxDB79J-D)
87a28592…16ce57d8  2023/All Results - 2023.pdf (Drive 1OntYBeSyrjMn54S7NBa_5zNWULUSo0XA)
5fa1a9bb…78a01420  2026/All Results - 2026.pdf (Drive 1GAn6q_YNWu9D9BPDrRMbtp9wCpJc1uQ5)
```

- Places run 1..n; "Withdrawn during race" and "After cutoff" rows are
  skipped. 2019 carries a "Run" column a few seconds slower than Time on most
  rows (gun vs chip, it seems); the places follow Time, which is used.
- Categories ("Open Men", "Masters Women 40-49", "Masters Men 60 plus",
  "Junior Men 18-21 years") are kept as their band; "Open" stays Open.
- **2023 not ingested:** the PDF is raceresult's "LIVE" list printed
  2023-04-01 10:44, with ETA and Status columns, so it may be a mid-event
  snapshot. It also holds the Tussock Traverse events (32/21/12/6 km run and
  walk). Its 73 km and 50 km "Finish" sections carry overall ranks.
- **2026 not ingested:** the PDF ("02-Results", 100 km and 60 km) prints
  places within each age category only; no overall place is published.
- Nothing for 2020–2022 or 2024–2025.

### Taupō Ultramarathon — copied, not ingested

Only a "normalised" folder exists on Drive (`1xKe3GRKUPSBGs8-rg0_LNC1JmE1R-_NO`,
all files modified 2026-09-13 by earlier tooling); no raw Race Data folder was
found. The runner files are copied unchanged under `{year}/`; walk and relay
files (24K/50K Walk, 14K Walk 2017, Relay 2017–25) are not copied.

```
a274e2c2…622e65cf  2017/100K Results - 2017.csv (Drive 1gErS5hhxz0WWhLPZRfnrxmOttfLLviEB)
ac97f161…51b45424  2018/100K Results - 2018.csv (Drive 1Sg5k1CR5_McJDvymHgxh8E9F7AGgQaCM)
60c4c573…8a63fff0  2019/100K Results - 2019.csv (Drive 1BEl0eJuxwTR1XecUKu5ptNTCUHcQiHT_)
60ea6020…a54ef517  2022/100K Results - 2022.csv (Drive 1krxexsbMmvo39ikuUg7s-7EpDefNUvIr)
e495a52d…4e659e19  2023/100K Results - 2023.csv (Drive 14vJinv1vs5Q2vLNIzrdgFjm5FJ_QA6PG)
29cca7f6…2f79606d  2024/100K Results - 2024.csv (Drive 1p_SwT738gUYDY6xG6XHN6C61Ky3yiIF1)
1fc9c70f…3c6e0f1f  2025/100K Results - 2025.csv (Drive 1dc3Hj1Cp9E44RNy-Mpqa23ZjnQXDYCVk)
fdce0865…497f695c  2017/74K Results - 2017.csv (Drive 1tgH2V4lo9MKtoiC8qAVm8TZ1hv8a70vj)
7f41818b…46e481d8  2018/74K Results - 2018.csv (Drive 1hAHHn5hF5FN4SBGOB2WGKy6YdpZnmDn1)
1b26c7d0…a8c9de33  2019/74K Results - 2019.csv (Drive 12XnHiPK4HXJm3U2smKiJnoIikpvkcTlm)
61b803b6…ee8a654f  2022/74K Results - 2022.csv (Drive 1lno3wAAkmZdLWxGl8a4QcleUi2uktz5R)
8a713193…33ea1fde  2023/70K Results - 2023.csv (Drive 1S5vSEQXYeXO4UuYsuGeKQ51Bre-hxV3h)
7d90a54e…522e1399  2024/70K Results - 2024.csv (Drive 1CaP58YcefAk9DrYm-x-mRc03dYYZ1gQe)
a9c320f2…b938fb6c  2025/70K Results - 2025.csv (Drive 1hmlbFUx3NCiZmylPTgWuvKWUV4RrBif1)
6dee7d24…e55a3f57  2017/50K Results - 2017.csv (Drive 1NSuRqB9eqUjsi5-JWTgz1VRLSmFid8u-)
e75b82ef…2d2ccefa  2018/50K Results - 2018.csv (Drive 16aVdv4gHagoh79x4GDmSlXcR0RCIaAgD)
abb9617f…f3ccda3f  2019/50K Results - 2019.csv (Drive 1_EqvwV_KRjdJ7VHg8EkSVWOP5jNrTYeM)
b5001a66…d6bdb0ab  2022/50K Results - 2022.csv (Drive 1XevJA_pkHh3VtXAPf7gpMkHYoeZaEGWy)
96519926…f376b65d  2023/50K Results - 2023.csv (Drive 10ulSk5DE2EQWQba88a3CufIPc9Y88pl4)
a2e0ee3c…23cb969c  2024/50K Results - 2024.csv (Drive 1H05tA4aBq-OBaGtwnutPXVipbOExZHLJ)
a38d6b48…d9cbc936  2025/50K Results - 2025.csv (Drive 1UOXPwtSYza1-0QgLpxDJFQrSY_Pzuuq8)
662c0e6a…2ee4d603  2017/24K Results - 2017.csv (Drive 10XBJna88T5d3VHjwn5ArUZl1D2Vx1Y5C)
6deb9dca…9e472007  2018/24K Results - 2018.csv (Drive 127AeNmVSy75iGCRRf8S6xagkCbitxNTL)
35be6262…dcce24b1  2019/24K Results - 2019.csv (Drive 1Xmt_MrzlOlUVWYX9fM-nWQJ6PrT7_1lr)
c1f108f8…8956429f  2022/24K Results - 2022.csv (Drive 1pBbnVQaBbZv3rU-vMFBrnrLjK6Be2m67)
a362b2f7…bae419cc  2023/24K Results - 2023.csv (Drive 11ufq2aPqycyPQhcNqxBhHIlkEWAEAm8b)
a20b362b…ebe1ddb7  2024/24K Results - 2024.csv (Drive 1Gaj_LvXHNTP698MA1aVAXGU6pSgDTrXC)
258973c5…5466de02  2025/24K Results - 2025.csv (Drive 12-_PcTC7QieQihHLHjxAZZ4kZ0yMB6uL)
44ff12aa…2d6a707b  2017/14K Results - 2017.csv (Drive 136CN039_YR5OrP4i__-qUsrgYQ3p3j8i)
```

- Distances: 100K, 74K (2017–19, 2022) → 70K (2023–25), 50K, 24K; 14K in 2017
  only. Nothing for 2020–21 or 2026.
- Every file has an empty Category column. 2017–2019 carry gender; **2022–2025
  carry none** (one row in 2025). Places run 1..n and no non-finisher rows
  remain, so the files have already been filtered.
- Not ingested: derived files, not the timer's, and four of seven years would
  show no gender, categories or winners. See TODO.

### Shotover Moonlight Mountain Marathon — not copied, not ingested

Drive's Race Data folder (`1BeP1PnRePmuEOyBCkVT32bBC822r3CHx`) holds no CSVs:
"All Results" PDFs for 2012–2020 and 2025; 2020 per-event PDFs (Marathon,
Half, 37K, 30K, Moke Lake Run); "All Results - 2023.html" and "- 2026.html"
saved web pages with their `_files` folders; and "Verticle Kilometre Results"
xlsx for 2024 and 2025. Each format needs its own reader. See TODO.

## Email addresses removed (11 Dec 2026)

Eleven name fields published an email address (nine in the archive's
results, two on rows it doesn't keep: an Auckland 2025 DNS and a Taupō Ultra
2018 50 km row). Each field was replaced with "Unknown", in the source file
and the stored results, on the site owner's instruction; the result is
shown by bib only ("Name withheld · bib N"). Nothing else in those files
changed. Hashes recorded above for these files are of the files as
received:

- Auckland Marathon - Half Results - 2014.csv, 2025.csv
- Christchurch Marathon - Half Results - 2026.csv
- Queenstown Marathon - Marathon Results - 2014.csv, 2020.csv; Half Results - 2019.csv, 2025.csv
- Taupo Marathon/10K Results - 2025.csv, Marathon Results - 2026.csv
- Taupo Ultramarathon/2018/50K Results - 2018.csv
- Waterfront Half - Half Results - 2026.csv (and results-wf-half-2026.json,
  which no converter rebuilds, edited in place)
- Taupo Marathon/All Results - 2025.pdf: the address on page 75 overwritten
  with "x" characters of the same length, so the file's layout is unchanged.

Two names that carry a stray "@" but no address ("KIRSTY@ MORAN",
Christchurch half 2025; "Shazia@ Khan", Wellington marathon 2025) are kept as
published and corrected by `setName` in src/data/resultCorrections.json.

The git history was rewritten the same day, on the site owner's instruction,
so no earlier commit holds the addresses either: in every version of every
file on all 23 branches, the part of each of the 30 address spellings before
the "@" was replaced with "x" characters of the same length (git filter-repo
`--replace-text`). Nothing else changed: each branch's latest files are
identical apart from those characters. The site's own contact addresses and
a test fixture were left alone.

### Dunedin Marathon — 2018–2019 and 2022–2026, extracted from PDF

The organiser (Caversham Harrier and Athletic Club) publishes results as PDFs
only. The CSVs in `Race Files/Dunedin Marathon/` are **extracted by us**, not
exported by the organiser: `scripts/dunedinPdfToCsv.py` read each PDF once
(11 Dec 2026; the 2026 PDFs were supplied by Dylan the same day). The PDFs stay on Drive (`Dunedin Marathon/Race Data/`, folder
`1DWebAPV8qYPua1zAk5poXLPAnO8xJZw8`, subfolders Marathon, Half Marathon and
10K) and are not in git. To re-extract, download them into a folder and run
`python3 scripts/dunedinPdfToCsv.py <folder>`; the output should match the
committed CSVs exactly. SHA-256 of the PDFs read:

```
7e7cb4cf…fc18e8a4  Marathon Results - 2018.pdf        (Drive 1LoRfFuD26OpJbAknGk4ysDULuN2WbN4A)
36d7b750…5cdc5f6a  Marathon Results - 2019.pdf        (Drive 1q-HDkM5wN1n0NFO1_xAHgKioralsPT1J)
d573fd85…cbf3e0f0  Marathon Results - 2022.pdf        (Drive 1ym_vyb5eibRZGD5UVPVftd7C9Wc6ydX4)
02ad5e75…65ebdd21  Marathon Results - 2023.pdf        (Drive 1N_HusmrFleF_2tL3Q_Z3kM4PGyT7f45r)
fa827973…faaeb0b9  Marathon Results - 2024.pdf        (Drive 1LSXPO5VADtZOL3vXtLlYbAJe0v6cMr-G)
44833148…8d97a8e4  Marathon Results - 2025.pdf        (Drive 1h5GC44pPAteppe774-naTXhC_J3j67g7)
9204c9c5…570ba9f8  Half Marathon Results - 2018.pdf   (Drive 1Ff1i_rsccX2qzSZgVOQqpNSVlUrPbM1w)
84d8aa58…777263f0  Half Marathon Results - 2019.pdf   (Drive 1W6LxpfwC5zNX-vGyH8K9EBlxKamNM_oS)
64784591…f111b44b  Half Marathon Results - 2022.pdf   (Drive 19gKPP8HapsRj8E8hc6Kgb-XKuun13ee0)
ded1a21c…0f3380bf  Half Marathon Results - 2023.pdf   (Drive 1XW_YsgZVTwG8XTO1U1eJtL8DxecrWTbE)
c433e568…c4a85845  Half Marathon Results - 2024.pdf   (Drive 18GAbFWDC3NQnKBdg7edq05v5Aty4WXBB)
a05e6745…d93b1fc1  Half Marathon Results - 2025.pdf   (Drive 1mTD3fkDzZVatFFriqqv08g-v2k-Tu-3n)
32aae91b…f8397811  10K Results - 2018.pdf             (Drive 1RvR93sc-PZCd2C9ca89rpvKMUCbBothJ)
3f31cc5c…a4dd7dcf  10K Results - 2019.pdf             (Drive 1TD1R3nwkpn4tl3pHxpQpD44eXaN2kzra)
5594d9c6…d061fc81  10K Results - 2022.pdf             (Drive 16I6b3YgMFL7WhDK3sq6qYVt2wMCFRWsc)
4651a068…f6e4da0e  10K Results - 2023.pdf             (Drive 1-64TUdqeKc0Lsneao4XTfI2eN_pWbQx9)
0cff14c8…3e6557a2  10K Results - 2024.pdf             (Drive 1VnGv8h4Lg2Pqi8Wx7v_Sm9p2nqd1axWz)
996df20c…322dfe79  10K Results - 2025.pdf             (Drive 16z329FmU7iI3cozYD4XJcl-YGrhgF6Nv)
635e5597…4299bca46d  Marathon Results - 2026.pdf      (supplied by Dylan, 11 Dec 2026)
02190abc…b25322cbe   Half Marathon Results - 2026.pdf (supplied by Dylan, 11 Dec 2026)
7ca11687…12d7cdf8a   10K Results - 2026.pdf           (supplied by Dylan, 11 Dec 2026)
```

Drive also holds a second "Dunedin Marathon" folder of CSVs from earlier
tooling (13 Sep 2026). They carry no category, age, club or net time, and
their origin is not recorded, so they are not used.

**What the extraction does.** Each PDF holds the main list (finish order,
gender place, prize-category place, age, club, city; from 2023 a net time;
in 2025 splits), the same finishers again in age-group views by gender, and
from 2023 a clubs-and-teams view (ignored). Every row comes from the main
list. The published five-year band ("<35", "35-39", … "70+") is joined from
the age-group views on bib and surname. Columns are kept as printed; only
Gender (which of the Men / Women place columns is filled) and Name (first and
last joined) are composed. "<35" is stored as the band "0–34", as published
(no lower age is given; the archive no longer raises youth bands to 18).

**Checks, all passing:**

- every main-list finisher appears in exactly one age-group view, and the view
  holds nobody else (12,465 finishers, 21 files);
- every row's surname, bib and gun time (2026: net time) appear together on
  one line of the PDF's text rendering (`pdftotext -layout`), an independent
  extraction path (2026: one exception, Giullia Gasparotto da Silva, whose
  surname wraps onto the next line; bib and time match);
- places follow the official time, with no gaps or repeats, except as below.

**Quirks, as published:**

- 2018–2025: places follow the **gun** time. 2023–25 also publish a net time,
  kept as the second time.
- **2026: wave start, net time official.** Each 2026 PDF opens with a note:
  "The race was started in waves … The official times are net times rather
  than gun times. Placings were generated from the net times. However prizes
  were awarded to whoever crossed the line first." So 2026 stores the **net**
  time (places follow it: 0 inversions in all three files) and keeps gun as
  the second time (family option `netOfficial`). The note's example: in the
  men's marathon Jordan Rose (2:47:10 net) is placed 2nd and Alistair
  Richardson (2:47:11 net, first across the line) 3rd, though Richardson was
  given the 2nd-place prize.
- **2026 layout:** the age-group views print one "Cat" column ("MU14",
  "W20-24", "M80-84") and a "Cat place" instead of a column per band, with
  finer bands than before (U14, U16, U18, U20, then five-year bands). Long
  text overruns its cell: in the age-group views bibs and surnames come out
  interleaved ("t2839" / "Schmidt-Gran" for 2839 Schmidt-Grant), so the join
  falls back to the bib's digits and a surname prefix; one Cat cell reads
  "oWn7 C5l-u7b9" (Charlotte Nasey, W75-79, age 76), and the band's own
  characters are kept; in the 10 km main list one name splits a letter early
  ("Urmeesha Pate" | "lNaginlal"), given back as Urmeesha Patel | Naginlal.
- **2025 half:** the age-group views print first names against the wrong
  runners (647 of 1,308; "Rod Griffin", bib 768, is Logan Griffin in the main
  list), as if one column was sorted separately. The main list is used; the
  join uses bib and surname only.
- **2018 half:** the age-group views come three times (combined field,
  championship field, Dunedin-only field). The combined set is used; it
  matches the main list. The championship women's view prints three
  runners' places one column left (age 60–63 under 55–59).
- **2018 and 2019 half:** combined with the Athletics NZ Half Marathon
  Championships. The championship places are kept in "NZ Champs …" columns
  and not otherwise used.
- **2023 half:** no runner is placed 33rd; the PDF goes from 32 to 34.
- **2022 marathon:** two finishers are placed among 3:56 runners with times
  over 5 hours (82nd Dave McLean 5:14:24, 148th Josh Alexander 5:06:09).
  Dylan checked (11 Dec 2026): these are the published times and are taken
  as correct; kept as published.
- **2024 and 2025 marathons:** "*" marks a manually recorded time and "**" an
  estimated one (2024, 370th Emmett Cullen 7:01:00). The mark is moved to a
  "Time Note" column. The estimated time is kept as published (Dylan, 11 Dec
  2026: he is on the official results).
- **2024:** DNF is printed in the gender-place column, overall place blank,
  once beside a time (half, bib 821); carried into Position as DNF.
- **Age-group views stop at 70–74 in some years:** runners aged 75+ have no
  band and are stored with their age (2023 10 km John Dew 80; 2025 10 km John
  Dew 82, Jeanette Aker 82; 2025 marathon Charlotte Nasey 75).
- **2023 10 km, Jemma Tunoka:** age 89 with 55:15, 43rd woman. Probably an
  age typo in the source, but not checkable (Dylan, 11 Dec 2026); kept as
  published and listed as `value-doubtful` in `incomplete-records.json`
  (family option `doubtful` in `scripts/roadToJson.mjs`) for correction.
- **2025 PDFs wrap long cells**, sometimes mid-word ("Christchurc|h"). The
  extractor rejoins them by rule; every rejoin was listed and checked, and
  "Andersons|bay" is settled by an explicit override.
- Walks are separate events with their own PDFs and are not part of these
  files. The 11.7 km run of 2015–2017 is a different distance and will be its
  own series.
