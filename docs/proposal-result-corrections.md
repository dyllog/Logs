# Proposal: correcting and verifying single results

Step 3 of `docs/archive-audit-2026-12.md` §7. **Status: approved 9 Dec 2026
(see "Decisions" below); built in step 4.**

## The problem

The archive can't say anything about one result. Today the only ways to change
what the site shows are to change a converter (impossible for Waterfront, which
has none, and risky for the older families, whose converters no longer reproduce
the committed files) or to hand-edit the results JSON, which leaves no record of
what was changed, why, or on what evidence.

Three agreed decisions (9 Dec) need a mechanism:

1. Email and placeholder names stay as results, with the name withheld.
2. Doubtful results need verifying before they can be a record or a PB.
3. Missing gender is stored as unknown.

## The principle

**The results files stay exactly as published. Corrections and statuses are a
separate, small layer applied on top, everywhere the data is read, by one shared
function.**

- `public/data/results-*.json` remains the record of what the organiser
  published (as the CLAUDE.md "stored data keeps the time as published" rule
  already says). Nothing in this proposal rewrites it.
- Every change carries its evidence: what changed, why, the source, the date.
- Every change is reversible: delete the entry and the published value returns.
- The site never hides that a value was changed: the published value stays
  visible next to the correction.

## The pieces

### 1. `src/data/resultCorrections.json` — decisions made by a person

One entry per result, keyed by its recordId (the audit already prints these,
e.g. `cambridge-half-marathon:2022:10k:p1:2004`):

```json
{
  "recordId": "cambridge-half-marathon:2022:10k:p1:2004",
  "action": "verified",
  "reason": "Confirmed with the organiser: correct time and category",
  "source": "Email from Cambridge Half organiser, 12 Dec 2026",
  "date": "2026-12-12"
}
```

| Action | Value | Effect | Typical use |
|---|---|---|---|
| `verified` | — | A doubtful result may stand as a record and PB | Bernie Portenski 2010, if confirmed |
| `disputed` | — | Result shown as published but marked unverified; never a record or PB, even if no automatic check fires | Tarawera 2015 Clement Dumont; Cambridge 2022 Brands if not confirmed |
| `withholdName` | — | Name shown as "Name withheld" and kept out of profiles and search | An email-as-name the automatic rule misses; a privacy request |
| `setName` | the corrected name | Display name corrected; published name kept and shown on hover | Mojibake ("AURÚLIE" → "Aurélie"), "Ute Covell20" → "Ute Covell", with a source |
| `setCategory` | category, or `—` | Category corrected (`—` = unknown gender) | Waterfront rows with a time in the category field |
| `setTime` | time | Time corrected; published time shown on hover | Waterfront rows, only where the source shows the true time |
| `setBib` | bib number | Bib corrected (added 10 Dec, step 7) | Waterfront rows whose bib the split lost |
| `notAResult` | — | Row hidden from every view and count | A source row that is not a finisher at all (none known yet) |

`notAResult` is the only action that changes counts and placings, so it should
be rare and always cite the source.

### 2. Automatic statuses — rules, not entries

Applied by rule so no one has to list 51 placeholders by hand; a manual entry
always wins over a rule.

| Rule (shared with the audit, `scripts/lib/archive.mjs`) | Status |
|---|---|
| Name contains an email address | name withheld |
| Name is a placeholder (N.N. ####, Unknown …, Competitor ####, (#####)) | name withheld (decision 4) |
| Faster than the world best for the distance | unverified |
| Age grade above 100% | unverified |
| Category blank in the source but a gender was stored | gender unknown |

### 3. `src/data/resultStatus.json` — generated, never hand-edited

A new first step in `npm run generate` combines the rules and the corrections
into one compact table: recordId → status and corrected values. It's a few
hundred entries (about 200 today), small enough to ship with the app, and
committed like `athleteCanon.json` so a change to it shows up in review.

### 4. One function, used by the pipeline and the app

`applyResultStatus(rows, file)` in a shared `.mjs` (the pattern
`roadEvents.mjs` and `ageBand.mjs` already use). It returns the rows with the
status attached and corrected values substituted, keeping the published values
alongside.

- **Pipeline:** the canon, the race insights, the search index, the site stats
  and the audit call it after reading a results file.
- **App:** results tables load through `src/data/logsDataExt.ts`. Its 30
  near-identical per-race loaders get collapsed into the existing generic
  `loadRoadResults`, and the function is applied there, once.

## What each status does on the site

| | Results table | Placings and field size | Course records, masters marks, top lists | PBs, age-grade bests | Profiles and search |
|---|---|---|---|---|---|
| **unverified** (automatic) or **disputed** | Shown, with an "unverified" mark explained on the Methodology page | Counted | Withheld: the next verified result stands | Not a PB: the next best result is | Shown in history, unmarked as PB |
| **verified** | Shown normally | Counted | Eligible | Eligible | Normal |
| **name withheld** | "Name withheld · bib 754" | Counted | Shown as "Name withheld" if it is one | — | No profile, not searchable |
| **gender unknown** | Category "—" | Overall only, no gender place | Not in men's or women's lists | Not graded (no sex to grade against) | Not merged into a gendered athlete on name alone |
| **setName / setTime / setCategory** | Corrected value, published one on hover | Counted (by published position) | Uses corrected value | Uses corrected value | Uses corrected name |

Positions never change: they are the organiser's. A corrected time does not
re-rank the field.

## What this does NOT cover

- **Queenstown 2017/2018/2023 (wrong time column).** The `Run` times were never
  stored, so no overlay can supply them; the fix is re-converting from source
  (step 6). The audit already flags those files.
- **Email addresses in the source files themselves.** Withholding takes the
  email out of everything the build generates (profiles, search, records), off
  every page and, since the publication boundary (`docs/public-data-privacy.md`),
  out of the results files the production build publishes. The source
  `public/data/results-*.json` and the CSVs under `Race Files/` still hold it,
  and both are public in the GitHub repository and its history. Removing it
  there means editing published data and rewriting history: a separate
  decision (see the work tally).
- **Identity** (merging and splitting athletes) stays in
  `athleteIdentityOverrides.json`. The two files answer different questions:
  "is this result right?" vs "who ran it?".
- **Audit noise** (an accepted field-size outlier, say) stays in
  `auditExceptions.json`. If you approve option B below, verifying a doubtful
  result moves to `resultCorrections.json` instead.

## Safeguards

- The audit checks the corrections file: an entry whose recordId no longer
  exists, an unknown action, or a missing reason or source is an error.
- A correction that conflicts with a published fact the archive can check
  (e.g. `setTime` on a row whose published time already parses cleanly)
  is reported for a second look.
- `npm run audit` reports how many results each status covers, so the numbers
  are visible in every build.

## Decisions (agreed 9 Dec 2026)

All six recommendations were accepted, with one change to 4: a withheld name
is shown as "Name withheld" and the person is referred to by bib number only
("Name withheld · bib 1025"). The same applies to placeholder names, so there
is one wording, not two.

### As proposed

1. **Overlay vs rewrite.** Approve the overlay above (published files never
   change), rather than writing corrected copies of the results files.
   *Recommended: overlay.*
2. **Where "verified" lives.** (A) in `auditExceptions.json`, as now, or
   (B) in `resultCorrections.json`, so every decision about a result lives in
   one file and the audit reads it. *Recommended: B.*
3. **Unverified mark on results tables.** Show a small "unverified" mark on the
   row (explained on Methodology), or show nothing in the table and only
   withhold from records and PBs. *Recommended: show the mark. It is honest,
   and invites corrections.*
4. **Wording.** "Name withheld" (emails) and "Unnamed finisher" (placeholders).
   *Alternatives: initials only; bib number.*
5. **Recovering names from emails.** Several emails contain an obvious name
   (a first name followed by an address built from the full name). Show a recovered name only
   with a `setName` entry and a source (e.g. the runner or organiser
   confirming), never by inference. *Recommended: yes, source required.*
6. **Who may verify.** Only you, and every `verified`, `disputed` or `set*`
   entry cites a source. *Recommended.*

## As built (step 4, 9 Dec 2026)

Built as planned, with these differences:

- **One wording for withheld names** (decision 4): "Name withheld · bib N",
  for emails and placeholders alike.
- **Ties.** An exact published tie (same position and time) is common: 1,876
  pairs in 102 files. Rule statuses are keyed per row ("p369:6580#1"); a hand
  correction must match exactly one row, or the build fails.
- **Gender.** The 110 "gender inferred" findings were mostly false (the source
  had a Gender column). The real cases, 52 rows whose source gender is "---" or
  "X", are `setCategory` corrections to unknown, each citing its CSV line.
- **App loaders** were not collapsed: each now calls one `fetchResults()`,
  which applies the layer, so it is applied in one place either way.
- **Tests:** `npm test` (node:test) covers ties, withheld names, corrections
  and hidden rows.

## Build plan once approved (step 4)

1. Shared rules and `applyResultStatus` in `.mjs`; generate step writing
   `resultStatus.json`; audit validation of the corrections file.
2. Pipeline consumers: canon (PBs, profile exclusion), race insights (records,
   masters, top lists), search index, site stats.
3. App: collapse the per-race loaders into `loadRoadResults`; apply the status;
   "unverified" mark, "Name withheld", "Unnamed finisher", hover for published
   values; Methodology copy.
4. Seed `resultCorrections.json` with your verdicts on the 5 unverified results
   and the 4 Waterfront rows.
5. Verify: every generated file changes only where a status applies (diffed and
   listed), lint, typecheck, build, audit counts drop as expected.
