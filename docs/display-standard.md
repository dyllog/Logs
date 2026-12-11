# LOGS display standard (draft for Dylan to mark up)

*Draft, 10 Dec 2026. Mark up anywhere: tick or strike the **Decide** boxes,
change the wording of any rule. Once agreed, each rule is enforced in code
and, where it can be, checked by the archive audit on every build.*

## How a result reaches the page

```
Source file (as the organiser published it)
  → Converter: reads the file, keeps what was published (public/data/results-*.json)
  → Logs rules: the rules below, applied whenever results are read
      (src/lib/resultStatus.mjs, src/lib/nationality.mjs, corrections file)
  → Display: race pages, athlete profiles, search, records
```

Three principles hold for every rule:

1. **The stored result stays as published.** Rules change what is *shown*,
   never the results files. Anyone can trace a shown value back to the source.
2. **A rule is mechanical or sourced.** It either applies the same way to every
   race, or it is a single correction with a reason and a source. Nothing is
   guessed.
3. **One look across races.** A runner's result reads the same whether it came
   from a 1996 Wellington export or a 2026 Tarawera CSV.

Each rule below is marked **Done** (in force today), **Partly done** or
**Decide**.

---

## 1. Position

| | |
|---|---|
| Rule | The organiser's overall position, unchanged. Men's and women's positions are counted from it. A tie is shown as a tie (both runners share the position). |
| Today | **Done** (since 10 Dec). Positions are never renumbered. Where walkers or relay teams were removed, positions can skip; the gap stays. The 10 Dec rules check found one converter that did renumber (Rotorua); fixed, see "Rules check" below. |
| Decided 11 Dec | [x] **A tied position shows "=" ("=12")** in the race tables, the full results and the athlete profile. Only where both share the position **and** the time (2,007 pairs); the 8 shared positions with different times are organiser errors and show as published. Both runners share the place and the next runner takes the place after both (12, 12, 14), counted within the field shown (overall, men or women). The chip/gun order view has no ties. |

## 2. Name

| | |
|---|---|
| Rule | Title case for display ("John O'Neill", "Aurélie Desjardins"), whatever case the source used. No stray quote marks or commas. Accents kept. |
| Today | **Done**, with 37 sourced name corrections (garbled characters, quoted commas). Emails and timer placeholders ("N.N. 664") are withheld and shown as "Name withheld · bib N". |
| Left as published | Apostrophes and spaces that belong to the name ("O' Neill", "Nur 'ain"), and nicknames in quotes ("Angela 'Flash' Gordon"). |
| Decided 11 Dec | [x] **Nicknames and notes are removed** from the shown name where the real name is there: "Wayne (nozz) Gillard" → "Wayne Gillard", "James 'dog' Musgrave", pacer labels. Not when the quotes hold a comma ('"cliff, Wing Chuen" Ng' carries given names) or a bracket is left open. A rule in the status layer (`tidyName`, src/lib/resultStatus.mjs); the published name shows on hover. |
| Decided 11 Dec | [x] **Digits are fixed where the name is clear:** digits on a name word or numbers before/after the name (ages, bibs, phone numbers) are dropped by `tidyName`; a digit typed for a letter ("Trusl0ve", "ELVIDG3") by a sourced `setName`. Left as published: names that are only codes ("SA MS112", "8769 Hala", "#1 Operator"). |
| Decided 11 Dec | [x] "O' Neill" is closed up to "O'Neill" (`tidyName`). |

## 3. Time

| | |
|---|---|
| Rule | No leading zeros: `2:19:55`, `47:32`. Whole seconds. The time shown is the one the published positions were decided on (gun for most races; net where the organiser ranked on net: Saint Clair, Hamilton, Queenstown 2023). |
| Today | **Done.** Where a source publishes the other time as well, it is kept in the data (`netSec`, or `gunSec` where the other time is the gun). One shared rule decides which it is (`scripts/lib/secondTime.mjs`): 159 result files, 168,558 rows. |
| Decided 10 Dec | [x] **Hover:** a row with a second time shows it on hover or tap ("Chip 3:10:26", "Gun 3:12:04"). |
| Decided 10 Dec | [x] **Gun / chip switch:** shown on a results table only where at least 95% of rows have both times. Chip view orders by chip time, says plainly that it is not the official placing, and keeps the official position visible. Rows without a chip time are listed after, not mixed in. The official view is the default; the switch is reset on every page (chosen by hand each time, never remembered). |
| Decided 10 Dec | [x] **PBs, records, podiums and profiles use the official time only.** A chip time never counts as a PB. |
| Decided 11 Dec | [x] **Fractions of a second are not shown.** Tenths and hundredths that some sources publish (Buller, Hawke's Bay 2024, Kaikōura, Nelson, Old Ghost, Saint Clair, Whanganui) are truncated to whole seconds, as on road, so "45:17.74" shows as 45:17. (First decided to show them, reversed the same day.) |

## 4. Gap

| | |
|---|---|
| Rule | Time behind the winner of the table being viewed (overall, men or women), from the shown times. |
| Today | **Done.** |

## 5. Gender

| | |
|---|---|
| Rule | Gender comes only from the source (a gender column, or a gender letter in the category code). Never assumed. A result with no recorded gender shows "—" and never counts in men's or women's tables or rankings. |
| Today | **Done.** Converters no longer default to male. A no-gender result joins the one athlete of the same name only when the evidence fits (decision 10 Dec; Methodology explains it). |

## 6. Category

| | |
|---|---|
| Rule | One style: gender letter, space, band with an en dash: `M 40–44`, `W 70+`, `M Open`. Unknown gender: just the band (`40–44`) or "—". |
| Today | **Partly done.** The style is consistent. Bands differ by race because organisers use different bands (5-year, 10-year, `18–34`). |
| Decided | [x] Youth bands are shown as published ("M 16–34", "M 0–19"), never raised to 18 (11 Dec). |
| Decided | [x] Old Ghost: 2025 on, mapped to the organiser's ages (Open 18–39, Masters 40–49, Vet 50–59, Super Vet 60–69, Legend 70+). 2016–2024 (Open / Vet / Super Vet, an older scheme with no published ages) inferred 11 Dec from the same runners' bands in other races that year: Open 18–39, Vet 40–54, Super Vet 55+ (evidence in DATA-SOURCES.md). Kepler: Vets 40–49, Classic 50–59, Legend 60+ (stored "40–49", "50–59", "60+"; before Legend existed, "50+"). |
| Decided | [x] "Elite" stays a category (`M Elite`) (11 Dec). |
| Decided | [x] A bare "Open" with no gender shows "—" (11 Dec). |

## 7. Nationality

| | |
|---|---|
| Rule | One three-letter ISO code per country. Olympic and home-nation codes are shown as the ISO code (GER → DEU; ENG, SCO, WAL, NIR → GBR). A value that names no country is shown as not recorded (blank). |
| Today | **Done** (`src/lib/nationality.mjs`). |
| Decide | [ ] Check the table below, especially "mapped by evidence" and "not recorded". |

**Olympic or home-nation code → ISO** (exact, official equivalents):
TPE→TWN, GER→DEU, MAL→MYS, NED→NLD, RSA→ZAF, SIN→SGP, SUI→CHE, DEN→DNK,
PHI→PHL, FIJ→FJI, LAT→LVA, UAE→ARE, SAM→WSM, SLO→SVN, MAD→MDG, POR→PRT,
ZIM→ZWE, BER→BMU, NEP→NPL, EQG→GNQ, ZAM→ZMB, GRE→GRC, VIE→VNM, IRI→IRN;
ENG, SCO, WAL, NIR→GBR.

**Mapped by evidence** (not an official code; the same timing systems use the
official code for the same country in the same races):

| Published | Shown | Rows | Note |
|---|---|---|---|
| SNG | SGP Singapore | 48 | Singapore also appears as SGP and SIN in these races |
| FRP | PYF French Polynesia | 13 | |
| VTN | VNM Vietnam | 4 | |
| THI | THA Thailand | 5 | |
| LTH | LTU Lithuania | 2 | |
| ICE | ISL Iceland | 2 | |
| LEB | LBN Lebanon | 1 | |
| PRU | PER Peru | 1 | "Perú" |
| IRA | IRN Iran | 1 | |

**Shown as not recorded:**

| Published | Rows | Why |
|---|---|---|
| ATA (Antarctica) | 19 | Valid code, no resident population: a mis-picked list entry |
| VAT (Vatican City) | 4 | As above, almost certainly |
| HMD, SGS | 1 each | Uninhabited territories |
| ANT | 1 | Netherlands Antilles (dissolved) or Antigua: ambiguous |
| CON | 1 | Either of two Congos |
| MLD | 1 | Moldova or Maldives |
| PNM, NIA, VIB, SAR, REN, US2, DO2 | 1–2 each | No country matches |

## 8. Bib

| | |
|---|---|
| Rule | Shown where it helps find someone (search by bib, a highlighted result, a withheld name). Leading zeros dropped. |
| Today | **Done.** |

## 9. Club / team

| | |
|---|---|
| Rule | Not shown. Some sources publish a team field, but it is entry-form text (company names, years baked in), not club membership. |
| Today | **Done** (kept in the data, not shown). |
| Decided 11 Dec | [x] **Hidden.** No results table shows a club or team column. |

## 10. Which results appear

| | |
|---|---|
| Rule | Finishers with a position and a time. Not shown: DNF, DNS, DQ, walkers in a separate walk category, relay and team entries. |
| Today | **Done.** |
| Decided 11 Dec | [x] Yes: where a race has no separate walk category (e.g. Mt Maunganui 5 km and 10 km), its field is everyone who finished. |
| Decided 11 Dec | [x] No DNF count, and no DNF, DNS or NYS rows in results. |

## 11. Doubtful and corrected results

| | |
|---|---|
| Rule | A result faster than the world best, or with an age grade over 100%, is shown with an "Unverified" tag and kept out of records, PBs, masters marks and top lists until verified with a source. A corrected value shows the published one on hover. |
| Today | **Done.** 5 unverified results await your verdict. |

## 12. Profiles

| | |
|---|---|
| Rule | A result links to an athlete profile by name and gender. A profile that may combine several runners says so and withholds PBs, totals and summaries. |
| Today | **Done**, pending the identity review (step 8). |

---

## Rules check (10 Dec)

Re-converting nine converters to keep second times was used to check that each one applies the rules above. Every result file was rebuilt on scratch and compared row by row with what is published.

| Finding | Status |
|---|---|
| **Rotorua renumbered positions** (re-sorted by time): 2014 marathon shifted from 166th on, after a finisher with no category ("Unknown Partic. 4051") was dropped; 2025 marathon renumbered after removing walkers. | **Fixed.** Published positions kept; the 2014 finisher restored (name withheld as a placeholder). |
| **Rotorua 2024 (both) and 2025 half ranked on the gun time**, but the chip time was stored and positions renumbered to match it, so the archive's placings were not the organiser's (e.g. 2024 half winner). | **Fixed** by the leaderboard rule: gun stored, chip kept as the second time. |
| Rotorua 2014 and 2019 files have award tables pasted under the results. | Already skipped; now by an explicit rule (numbering style changes, or position restarts at 1). |
| Youth bands raised to 18 by the archive-wide band pass (Christchurch 2026 half "15–19" stored as "18–19"; Rotorua 2019 "M 11–34" as "18–34"). | **Open**: same decision as §6 "Youth bands". Converters now apply the pass themselves, so re-runs reproduce what is published. |
| No-gender rows stored with category "Open": Kerikeri half (916 rows), Wellington half (973). §6 says unknown gender shows "—". | **Open.** Suggest the display layer shows "—" for a bare "Open" with no gender. |
| Names title-cased and times reformatted (`02:24:41` → `2:24:41`) at conversion in some converters (Wellington, Kerikeri, Run21, Rotorua, road), so stored data is not exactly as published. | **Open, low risk.** Display is unaffected (both go through the display rules). Changing it would rewrite every row for no visible gain; suggest leaving it. |
| A second time that runs against the file's direction (a "chip" time slower than the gun, 20 rows) is not kept. A `Run` column that copies the official time (most trail files, Queenstown 2022/2024) is not kept. | Rule, in `secondTime.mjs`. |

## Not yet covered (suggestions)

- [ ] **Race names and distances:** one naming pattern ("Auckland Marathon",
      "Auckland Half"), and distances shown as `42.2 km`, `21.1 km`, `10 km`.
      Mostly consistent today; worth writing down.
- [ ] **Dates:** race day shown as `9 Nov 2025` everywhere.
- [ ] **Empty values:** one symbol for "not recorded" (today some fields show
      "—" and some are left blank).
