#!/usr/bin/env node
/**
 * auditDerivedFigures.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Fails the build when a figure the site shows has fallen behind the results
 * files it is based on.
 *
 * WHY. Adding an edition used to update the results files and little else:
 * the year tables, course records, "next edition" dates and edition counts
 * were typed by hand and simply stayed on last year. Each was correct until
 * the next results file arrived. Most of those figures are now generated
 * (siteStats.ts, landingFigures.ts, the per-race *Data.ts files, athlete
 * pages, search, race insights). This script covers what still cannot be
 * generated, because it needs a person to confirm it, and refuses to let it
 * go stale silently. Each failure names the file to edit.
 *
 * Checks:
 *   1. Sources converted: every year in Race Files/ for a race has a results
 *      file in public/data/.
 *   2. Year tables: each race page distance's per-year stats cover exactly the
 *      years on file, with the same finisher counts.
 *   3. Course records: no finish on file, in a year after the record was set,
 *      beats the published record; and a record set in a year on file is in
 *      that year's results (3b).
 *   4. Next-edition dates: no race page or /races row advertises as "next" an edition whose results are already on file.
 *
 * Runs in `npm run generate`. From project root:
 *   node scripts/auditDerivedFigures.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ROAD_EVENTS } from '../src/data/roadEvents.mjs';
import { loadSiteData } from './lib/loadSiteData.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const RACE_FILES = path.join(ROOT, 'Race Files');

const problems = [];
const fail = (msg, fix) => problems.push(`  ✗ ${msg}\n      → ${fix}`);

// Known, explained exceptions. Every entry needs a reason a reader can check.
// Keyed `${check}:${slug}:${detail}`. These pass silently.
const ACCEPTED = {
  // e.g. 'record:rotorua-marathon:42.2 km:W': 'faster 2019 time was on the short course',
};

// Found stale on the day this audit was added (10 Dec 2026), in races that
// were not being updated at the time. They do not fail the build, but they are
// printed on every run until fixed: delete the entry once the figure is right.
// Nothing new may be added here; a new problem is fixed or ACCEPTED with a reason.
const BACKLOG = {
  'stats:nelson-half-marathon:21.1 km': 'nelsonData.ts has no rows for 2019–20, which have results files',
};
const backlogSeen = new Set();
const accepted = key => {
  if (Object.prototype.hasOwnProperty.call(ACCEPTED, key)) return true;
  if (Object.prototype.hasOwnProperty.call(BACKLOG, key)) { backlogSeen.add(key); return true; }
  return false;
};

const site = await loadSiteData();

// ─── Results on file, per registered road event ──────────────────────────────
const toSec = t => {
  const p = String(t).split(':').map(Number);
  if (p.some(Number.isNaN)) return 0;
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : 0;
};
const fmt = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** key → Map(year → rows) */
const filesByKey = new Map();
for (const f of fs.readdirSync(DATA_DIR)) {
  const m = /^results-(.*?)-?(\d{4})\.json$/.exec(f);
  if (!m || !(m[1] in ROAD_EVENTS)) continue;
  if (!filesByKey.has(m[1])) filesByKey.set(m[1], new Map());
  filesByKey.get(m[1]).set(+m[2], JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8')));
}
const keysFor = (slug, dist) =>
  Object.entries(ROAD_EVENTS).filter(([, e]) => e.raceSlug === slug && e.dist === dist).map(([k]) => k);
const lastYearOnFile = slug => {
  let y = 0;
  for (const [k, e] of Object.entries(ROAD_EVENTS)) {
    if (e.raceSlug !== slug) continue;
    for (const yr of filesByKey.get(k)?.keys() ?? []) y = Math.max(y, yr);
  }
  return y;
};

// ─── 1. Sources converted ────────────────────────────────────────────────────
// A race folder's newest source year must have results files. Folders are
// matched to events through the converters' own configuration where one
// exists; the rest are listed here.
const FOLDER_SLUG = {
  'Auckland Marathon': 'auckland-marathon',
  'Rotorua Marathon': 'rotorua-marathon',
  'Christchurch Marathon': 'christchurch-marathon',
  'Queenstown Marathon': 'queenstown-marathon',
  'Hawkes Bay Marathon': 'hawkes-bay-marathon',
  'Wellington Marathon': 'wellington-marathon',
  'Kerikeri Half Marathon': 'kerikeri-half-marathon',
};
try {
  const { ROAD_FAMILIES } = await import('./roadToJson.mjs');
  for (const fam of Object.values(ROAD_FAMILIES)) FOLDER_SLUG[fam.dir] ??= fam.raceSlug;
} catch { /* roadToJson not importable without running: fall back to the table */ }

const CONVERTER = {
  'auckland-marathon': 'node scripts/csvToJson.mjs (runs in npm run generate)',
};
for (const [dir, slug] of Object.entries(FOLDER_SLUG)) {
  const abs = path.join(RACE_FILES, dir);
  if (!fs.existsSync(abs)) continue;
  const srcYears = fs.readdirSync(abs)
    .filter(f => /results/i.test(f))
    .map(f => /\b((?:19|20)\d{2})\b/.exec(f)?.[1]).filter(Boolean).map(Number);
  if (!srcYears.length) continue;
  const newest = Math.max(...srcYears);
  const onFile = lastYearOnFile(slug);
  if (onFile && newest > onFile) {
    fail(`Race Files/${dir} has ${newest} results but the newest on file for ${slug} is ${onFile}`,
      `convert it: ${CONVERTER[slug] ?? `node scripts/roadToJson.mjs <family> (see docs/ADDING-A-RACE.md)`}`);
  }
}

// ─── 2–3. Race pages: year tables and course records ─────────────────────────
for (const meta of site.RACE_META) {
  for (const d of meta.distances) {
    if (d.hasData === false) continue;
    const keys = keysFor(meta.slug, d.distLabel);
    if (!keys.length) continue;
    const years = new Map();
    for (const k of keys) for (const [y, rows] of filesByKey.get(k) ?? []) years.set(y, [...(years.get(y) ?? []), ...rows]);

    // 2. Year tables
    if (d.stats?.length) {
      const statYears = new Set(d.stats.map(s => s.year));
      const missing = [...years.keys()].filter(y => !statYears.has(y)).sort();
      const extra = [...statYears].filter(y => !years.has(y)).sort();
      if (missing.length && !accepted(`stats:${meta.slug}:${d.distLabel}`)) {
        fail(`${meta.title} ${d.distLabel}: results on file for ${missing.join(', ')} but no year-table row`,
          'regenerate its data file with its converter, or add the rows to the stats array RACE_META uses');
      }
      if (extra.length && !accepted(`stats:${meta.slug}:${d.distLabel}`)) {
        fail(`${meta.title} ${d.distLabel}: year-table rows for ${extra.join(', ')} with no results file`,
          'remove the rows or restore the results file');
      }
      for (const s of d.stats) {
        const rows = years.get(s.year);
        if (!rows) continue;
        if (rows.length !== s.finishers && !accepted(`finishers:${meta.slug}:${d.distLabel}:${s.year}`)) {
          fail(`${meta.title} ${d.distLabel} ${s.year}: year table says ${s.finishers} finishers, results file has ${rows.length}`,
            'regenerate the stats from the results file with its converter');
        }
      }
    }

    // 3. Course records
    for (const [rec, g, label] of [[d.recordM, 'M', 'men'], [d.recordW, 'W', 'women']]) {
      if (!rec || !rec.year || !toSec(rec.time)) continue;
      const recSec = toSec(rec.time);
      let best = null;
      for (const [y, rows] of years) {
        if (y <= rec.year) continue;
        for (const r of rows) {
          if (!r.cat?.startsWith(g) || !(r.sec > 0)) continue;
          if (r.sec < recSec && (!best || r.sec < best.sec)) best = { ...r, year: y };
        }
      }
      // 3b. A record set in a year on file should be in that year's results:
      // the holder's time (within a second, for fractions the file truncates).
      const setRows = years.get(rec.year);
      if (setRows && !accepted(`record-on-file:${meta.slug}:${d.distLabel}:${g}`)) {
        const hit = setRows.some(r => r.cat?.startsWith(g) && Math.abs(r.sec - recSec) <= 1);
        if (!hit) {
          const fastest = setRows.filter(r => r.cat?.startsWith(g) && r.sec > 0).sort((x, y) => x.sec - y.sec)[0];
          fail(`${meta.title} ${d.distLabel} ${label}'s record ${rec.time} (${rec.holder}, ${rec.year}) is not in the ${rec.year} results on file` +
            (fastest ? ` (fastest ${g} there: ${fmt(fastest.sec)})` : ''),
            'check the record against the organiser and the results file; correct whichever is wrong, or ACCEPT it with the reason');
        }
      }
      if (best && !accepted(`record:${meta.slug}:${d.distLabel}:${g}`)) {
        fail(`${meta.title} ${d.distLabel} ${label}'s record ${rec.time} (${rec.holder}, ${rec.year}) is beaten on file: ${fmt(best.sec)} by ${best.name}, ${best.year}`,
          'confirm against the organiser, then update the record (and its progression) where this race keeps it' +
          (meta.slug === 'auckland-marathon' ? ' — DISTANCE_OPTIONS and recordsMen/recordsWomen in src/data/logsData.ts' : ' — src/data/raceMeta.ts'));
      }
    }
  }
}

// ─── 4. Next-edition dates ───────────────────────────────────────────────────
const yearOf = s => +(/\b(20\d{2})\b/.exec(String(s ?? ''))?.[1] ?? 0);
function staleNext(slug, dateStr) {
  const y = yearOf(dateStr);
  const last = lastYearOnFile(slug);
  if (!y || !last) return false;
  return y <= last;
}
for (const meta of site.RACE_META) {
  if (meta.nextEdition && staleNext(meta.slug, meta.nextEdition) && !accepted(`next:${meta.slug}`)) {
    fail(`${meta.title}: race page still gives "${meta.nextEdition}" as the next edition, but ${lastYearOnFile(meta.slug)} results are on file`,
      'set the next edition date (a year alone is fine) and the editions count' +
      (meta.slug === 'auckland-marathon' ? ' — `race` in src/data/logsData.ts' : ' — src/data/raceMeta.ts'));
  }
}
for (const row of site.RACE_INDEX) {
  if (staleNext(row.slug, row.date) && !accepted(`next:${row.slug}`)) {
    fail(`/races row ${row.name}: date "${row.date}" is an edition already on file`,
      'update INDEX_NOTES in src/data/raceIndex.ts: date and editions');
  }
}
// ─── Report ──────────────────────────────────────────────────────────────────
console.log('');
console.log('── Derived-figure audit ──────────────────────────────────────');
for (const k of backlogSeen) console.log(`   ⚠ backlog: ${k} (${BACKLOG[k]})`);
for (const k of Object.keys(BACKLOG)) {
  if (!backlogSeen.has(k)) console.log(`   ✓ backlog entry "${k}" no longer fails: delete it from BACKLOG`);
}
if (problems.length) {
  console.log(`   ${problems.length} figure(s) behind the results on file:\n`);
  console.log(problems.join('\n'));
  console.log('\n   Add an ACCEPTED entry in scripts/auditDerivedFigures.mjs only with a checkable reason.');
  console.log('──────────────────────────────────────────────────────────────');
  process.exit(1);
}
console.log('   Every checked figure agrees with the results on file.');
console.log('──────────────────────────────────────────────────────────────');
console.log('');
