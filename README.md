# LOGS

An archive of New Zealand road and trail running results: race pages with
course records and full results by edition, athlete profiles built across
every race on file, records, a pace calculator and an athlete comparison.

Built with Vite, React and TypeScript. The site is static: every figure comes
from JSON files under `public/data/`, generated from the organisers' published
results.

## Running it

```bash
npm install
npm run dev        # local site at http://localhost:5173
npm run build      # regenerate derived data, then build to dist/
```

`npm run build` runs `npm run generate` first. Use `npx vite build` to build
without regenerating.

## How the data flows

1. **Source files.** Results as the organiser published them, under
   `Race Files/{Race Name}/`, named `{Race} - {Distance} Results - {YYYY}.csv`
   (see `docs/ADDING-A-RACE.md`). Provenance per race is in
   `Race Files/_sources/DATA-SOURCES.md`.
2. **Converters.** `scripts/*ToJson.mjs` (and `scripts/omahaToJson.cjs`) turn
   each source file into `public/data/results-{race}-{year}.json`. Stored data
   keeps names, times and categories as published. Every converter honours
   `OUT_DIR`, so a re-conversion can be diffed on a scratch copy before
   anything in `public/data` changes.
3. **Corrections layer.** `src/data/resultCorrections.json` records each
   sourced correction or verdict (unverified, disputed, a gender or name fix).
   `scripts/buildResultStatus.mjs` checks it against the files; the site and
   every build script read results through it (`scripts/lib/archive.mjs`,
   `src/lib/resultStatus.mjs`).
4. **Generate.** `npm run generate` builds everything derived from results:
   age-grading tables, athlete identities (`buildAthleteCanon.mjs`), race
   insights (records, podium, progression), the search index, coverage and
   site stats. It ends with the archive audit in strict mode.

## Checks

```bash
npm test              # unit tests (scripts/tests)
npm run lint
npm run typecheck
npm run audit         # archive audit; --check <id> to list one finding
```

`npm run generate` fails if the audit finds anything not in
`scripts/auditBaseline.json`. When new findings are expected (a new race with
known quirks), review them and run
`node scripts/auditArchive.mjs --write-baseline`.

## Where things are

| | |
| --- | --- |
| Pages | `src/pages/` |
| Race page sections | `src/components/RacePageSections.tsx` |
| Race metadata and authored course records | `src/data/raceMeta.ts`, `src/data/raceIndex.ts` |
| Road and trail event registries | `src/data/roadEvents.mjs`, `src/data/trailEvents.mjs` |
| Design system | `docs/design-system.md` (tokens in `src/index.css`) |
| Display rules for results | `docs/display-standard.md` |
| Adding a race | `docs/ADDING-A-RACE.md` |
| Archive audit and follow-up work | `docs/archive-audit-2026-12.md`, `docs/archive-work-tally.md` |

Course records are authored by hand in `raceMeta.ts`. The fastest time on file
is never promoted to a course record automatically, because the archive may
not hold every edition on the current course.
