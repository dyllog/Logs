# Public data privacy: the publication boundary

Batch A of the production-readiness remediation, from finding 10 of
`docs/independent-production-readiness-audit-2026-12.md`: *name redaction
happens after the release asset reaches the browser.*

## The problem

A withheld name (an email address, a timer's placeholder, or a name withheld
at a person's request) was hidden on screen by the status layer
(`src/lib/resultStatus.mjs`) but still sat in the results file the browser
downloads. Vite copies `public/` into `dist/` verbatim, so
`/data/results-*.json` in the production build carried every withheld value.
The archive audit counted the on-screen withholding as enough.

## Two kinds of data

| | Where | Who reads it | Holds withheld values |
| --- | --- | --- | --- |
| **Restricted source** | `Race Files/` (organiser files); `public/data/results-*.json` (the converted archive, as published); `src/data/resultCorrections.json` and the generated `src/data/resultStatus.json` | Converters, `npm run generate`, the audits, maintainers | Yes (the first two) |
| **Publishable** | The build output, `dist/`: the projected results files, everything `generate` writes (athlete shards, search, race insights, reports), the JS bundle | Anyone | Never |

`public/data/results-*.json` keeps its name and place: every converter,
generate step, correction and audit reads it there, and moving 756 files and
about 35 scripts would be a broad change with no privacy gain on its own (see
"Not covered" below). What changed is that it is no longer published as it is.

## The boundary

`vite build` no longer copies `public/` itself (`build.copyPublicDir: false`).
The plugin in `scripts/lib/vitePublicData.mjs` writes it to `dist/` through
`scripts/lib/publicData.mjs`:

- every file other than `data/results-*.json` is copied unchanged;
- every results file is written through `publicRows()`
  (`src/lib/resultStatus.mjs`). A row whose name is withheld in
  `resultStatus.json`, or whose name is an email address whatever that file
  says, gets `name: "Name withheld · bib N"` and `withheld: true`. Every row is
  kept, in order, with its position, bib, time, seconds, category and every
  other field, so row keys and recordIds are unchanged and the client's status
  layer applies to the projected rows exactly as before.
  One exception: a name with a stray "@" that a sourced `setName` corrects to
  a name without one ("KIRSTY@ MORAN" → "KIRSTY MORAN") is published
  corrected, not withheld (`cleanCorrectedName`); the release check expects
  the corrected name there.

The raw file is never written to `dist/`. The dev server answers
`/data/results-*.json` with the same projection, so local testing sees what
production serves.

The generated files were already safe: the canon, search and race insights
read results through `readResults()` (status applied) and skip withheld rows.
The release check confirms it on every build.

## The release check

`npm run build` is now `generate`, then `vite build`, then
`scripts/verifyPublicBuild.mjs` (also `npm run verify:public`). It reads the
restricted source and the actual `dist/`, and fails the release when:

1. a source results file is missing from `dist/`, or a row was dropped, moved
   or changed in any field other than the name;
2. a withheld row is not published as "Name withheld · bib N" with
   `withheld: true`, or a row that is not withheld lost its name;
3. a published results row has an email address as its name;
4. an email-shaped withheld value, or the address inside it, appears in any
   built file, case-insensitively (data, search, athlete shards, JS, HTML);
5. anything shaped like an email address appears in `dist/data`.

A name withheld at a person's request is checked at row level (2), not by
searching every file, because a namesake's own results are public.

Messages name the file and row key, never the value. The archive audit
(`scripts/auditArchive.mjs`) now counts a withheld-name finding as handled
only when the public projection redacts it, and prints neither email nor
withheld names.

## Corrections and provenance

Nothing about the correction layer changed. `resultCorrections.json` still
records each decision with its reason, source and date. `resultStatus.json`
still carries no withheld value. The source files still hold what the
organiser published, so maintainers can trace every withheld row to its
source row by file and row key (`node scripts/auditArchive.mjs --check
name.email`).

## Withholding a name

- **Automatic:** an email address as a name is withheld by rule, in
  `buildResultStatus.mjs` and again at publication.
- **On request:** add a `withholdName` correction to
  `src/data/resultCorrections.json` (recordId, reason, source, date). Run
  `npm run build`. The release check fails until the projection redacts it.

## Tests

`scripts/tests/publicData.test.mjs` (`npm test`):

- fixtures: the projection keeps every finish and redacts withheld names; the
  release check fails on a verbatim copy, on a value hidden in a search shard
  or bundle, on a dropped or altered withheld result, on a newly converted
  email name, and on a newly requested withholding until it is rebuilt; no
  message carries a value;
- the archive: a freshly generated status (`buildResultStatus.mjs --out`)
  withholds the nine former email names (now stored as "Unknown") as
  placeholders, and the projection redacts them and keeps their finish; the
  two stray-"@" names are published corrected, and no other stored name holds
  an "@";
- the build output (`dist/`, after `npm run build`): the release check passes;
  each known result is published with bib, position and time; search finds no
  withheld name. These skip when `dist/` is absent (`LOGS_REQUIRE_DIST=1`
  makes that a failure).

## Not covered: a maintainer decision

*Since done (11 Dec 2026, on the site owner's instruction):* the nine email
names were replaced by "Unknown" in the stored files and their sources, and
the git history was rewritten so no earlier commit holds the addresses
(DATA-SOURCES.md, "Email addresses removed"). Still open: GitHub may serve old
commits by hash until its caches are purged, and any deployment built before
then served the addresses. The original note follows.

The repository is public. The restricted source (`Race Files/*.csv`,
`public/data/results-*.json`) and its git history still hold the withheld
values, and so does any deployment built before this change. Fixing that
means moving the restricted source to private storage, rewriting git history
and replacing old deployments. Those are separate decisions; see the work
tally.
