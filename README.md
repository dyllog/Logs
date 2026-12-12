# LOGS

An archive of New Zealand road and trail race results: every finisher of every
edition on file, with race pages, athlete profiles, records, a pace calculator
and head-to-head comparison.

Built with Vite, React and TypeScript, styled with Tailwind and hand-written
CSS, and deployed on Vercel as a static single-page app.

## Running it

```bash
npm install
npm run dev        # dev server
npm run build      # npm run generate, then vite build
```

On Windows, `launch.bat` starts the dev server from a Desktop shortcut.

## How the data flows

```
Race Files/<race>/        results as the organiser published them (CSV, PDF)
   │  converters in scripts/ (csvToJson, roadToJson, trailToJson, …)
   ▼
public/data/results-*.json  one file per race, distance and year
   │  npm run generate
   ▼
athlete profiles, search index, race insights, site stats,
landing figures, "Recently added" ledger, audits
```

`npm run generate` rebuilds everything derived from the results files and ends
with the checks that fail the build when a figure has fallen behind the files
(`auditDerivedFigures.mjs`) or the archive has a data problem
(`auditArchive.mjs --strict`). Corrections to published results go through
the status layer (`src/data/resultCorrections.json`, applied by
`src/lib/resultStatus.mjs`), never by editing a results file by hand.

## Useful commands

| Command | What it does |
|---|---|
| `npm run generate` | Rebuild every derived file and run the audits |
| `npm run audit` | Archive audit report (`-- --check <id>` lists one check) |
| `npm run check:encoding` | Look for garbled characters in source files |
| `npm test` | Script tests (`scripts/tests/`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, app and node configs |

## Changing data safely

- Every converter honours `OUT_DIR`: re-convert into a scratch folder and diff
  it against `public/data` before replacing anything there.
- Stored results keep names, times and categories as published. A sourced fix
  goes in `src/data/resultCorrections.json`.
- `npm run generate` fails if the archive audit finds anything not in
  `scripts/auditBaseline.json`. When new findings are expected (a new race with
  known quirks), review them, then run
  `node scripts/auditArchive.mjs --write-baseline`.
- CI (`.github/workflows/checks.yml`) runs generate on every push and fails if
  it leaves the tree changed, then typecheck, lint, tests and the build.

## Where things are documented

| | |
|---|---|
| `CLAUDE.md` | Working rules: brand, times, and the results-data rule |
| `TODO.md` | The working to-do list |
| `docs/ADDING-A-RACE.md` | Taking a race (or a new edition) from files to a live page |
| `docs/design-system.md` | Tokens, type scale, components |
| `docs/display-standard.md` | How results are displayed, and the rules check |
| `docs/archive-audit-2026-12.md` | Archive quality plan and findings |
| `docs/archive-work-tally.md` | Follow-up work from the audit |
| `Race Files/_sources/DATA-SOURCES.md` | Where each race's files came from, and their quirks |
