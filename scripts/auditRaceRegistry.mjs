#!/usr/bin/env node
/**
 * auditRaceRegistry.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Fails the build when a race is only partly added to the site.
 *
 * WHY. A race touches several registries: the results files, roadEvents.mjs
 * (athlete pages, search, race insights), RACE_META (the race page),
 * raceDirectory.ts (search by year) and racePlaces.mjs (the map). Missing one
 * never errored. The consumer just skipped the race, which is how twelve races
 * once had pages but no row on /races. Each check below names the file to edit.
 *
 * The /races index and the home page figures need no registration: both are
 * derived (src/data/raceIndex.ts, scripts/computeSiteStats.mjs).
 *
 * Runs in `npm run generate` after buildRaceInsights.mjs.
 * From project root:  node scripts/auditRaceRegistry.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ROAD_EVENTS } from '../src/data/roadEvents.mjs';
import { TRAIL_EVENT_FAMILIES, trailFileMeta } from '../src/data/trailEvents.mjs';
import { PLACES, PLACE_OF } from '../src/data/racePlaces.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const problems = [];
const fail = (msg, fix) => problems.push(`  ✗ ${msg}\n      → ${fix}`);

// ─── 1. Every results file belongs to a registered event ─────────────────────
// An unregistered file is invisible to athlete pages, search and race insights.
const trailKeys = trailFileMeta();
for (const f of fs.readdirSync(DATA_DIR)) {
  const m = /^results-(.*?)-?(\d{4})\.json$/.exec(f);
  if (!m) continue;
  const key = m[1];
  if (!(key in ROAD_EVENTS) && !(key in trailKeys)) {
    fail(`public/data/${f} has no registered event (key "${key}")`,
      `add "${key}" to ROAD_EVENTS in src/data/roadEvents.mjs (or the trail config in src/data/trailEvents.mjs)`);
  }
}

// ─── 2. Road events ↔ race pages ─────────────────────────────────────────────
const raceMetaSrc = read('src/data/raceMeta.ts');
const metaSlugs = [...raceMetaSrc.matchAll(/^\s{4}slug: '([^']+)'/gm)].map(m => m[1]);
const eventSlugs = new Set(Object.values(ROAD_EVENTS).map(e => e.raceSlug));
for (const s of eventSlugs) {
  if (!metaSlugs.includes(s)) {
    fail(`road event "${s}" has results but no race page`,
      `add a RACE_META entry with slug '${s}' in src/data/raceMeta.ts`);
  }
}
for (const s of metaSlugs) {
  if (!eventSlugs.has(s)) {
    fail(`race page "${s}" has no registered results`,
      'add its distances to ROAD_EVENTS in src/data/roadEvents.mjs');
  }
}

// ─── 3. Race insights generated for every road page ──────────────────────────
for (const s of metaSlugs) {
  if (!fs.existsSync(path.join(DATA_DIR, 'race-insights', `${s}.json`))) {
    fail(`no race insights for "${s}"`,
      'check its results files exist and are registered; then run scripts/buildRaceInsights.mjs');
  }
}

// ─── 4. Search by year: every registered distance, by label ─────────────────
const directorySrc = read('src/data/raceDirectory.ts');
const dirLabels = new Set([...directorySrc.matchAll(/label:\s*(?:'([^']*)'|"([^"]*)")/g)].map(m => m[1] ?? m[2]));
for (const ev of Object.values(ROAD_EVENTS)) {
  if (!dirLabels.has(ev.label)) {
    fail(`"${ev.label}" (${ev.raceSlug}) is missing from search by year`,
      `add a '${ev.label}' entry to RACE_DIRECTORY in src/data/raceDirectory.ts`);
  }
}

// ─── 5. Map position for every race on /races ────────────────────────────────
const allSlugs = [...metaSlugs, ...TRAIL_EVENT_FAMILIES.map(f => f.familySlug)];
for (const s of allSlugs) {
  const place = PLACE_OF[s];
  if (!place) {
    fail(`race "${s}" has no map position`, `add it to PLACE_OF in src/data/racePlaces.mjs`);
  } else if (!PLACES[place]) {
    fail(`place "${place}" (for "${s}") has no coordinates`, `add it to PLACES in src/data/racePlaces.mjs`);
  }
}

// ─── Report ──────────────────────────────────────────────────────────────────
if (problems.length) {
  console.error(`\nauditRaceRegistry: ${problems.length} problem${problems.length === 1 ? '' : 's'} — a race is only partly added.\n`);
  console.error(problems.join('\n'));
  console.error('\nSee docs/ADDING-A-RACE.md.\n');
  process.exit(1);
}
console.log(`auditRaceRegistry: ${metaSlugs.length} road + ${TRAIL_EVENT_FAMILIES.length} trail races fully registered.`);
