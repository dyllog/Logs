#!/usr/bin/env node
/**
 * buildRaceInsights.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Per-race figures for the race page's "Course records" and "Through this
 * race" sections, computed from the results actually on file.
 *
 * WHY BUILD-TIME. A race page would otherwise have to fetch every year of every
 * distance (Auckland's half alone is 62k rows across 12 files) just to find six
 * short lists. The lists are small; the inputs are not.
 *
 * WHAT "RECORD" MEANS HERE. Every mark is the best ON FILE — the archive starts
 * when its results start (Auckland 2014, though the race dates from 1992). The
 * page says so in its copy; nothing here guesses at pre-archive marks.
 *
 * UNVERIFIED RESULTS (a time faster than the world best, an age grade above
 * 100%, or one disputed in src/data/resultCorrections.json) count in field
 * sizes but are left out of every list here: the next verified result stands.
 *
 * IDENTITY. "Most finishes" counts canonical athletes from the sharded profile
 * payloads written by buildAthleteCanon.mjs (so it must run after that script),
 * never raw name strings, and leaves out slugs flagged knownMultiPerson — a name
 * the canon knows belongs to more than one runner would otherwise stack their
 * finishes into one fictitious veteran. Names elsewhere link to a profile only
 * where the canon resolves that exact result.
 *
 * Output: public/data/race-insights/{raceSlug}.json, one per road race page.
 * Run from project root:  node scripts/buildRaceInsights.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ROAD_EVENTS } from '../src/data/roadEvents.mjs';
import { readResults } from './lib/archive.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const ATHLETES_DIR = path.join(DATA_DIR, 'athletes');
const OUT_DIR = path.join(DATA_DIR, 'race-insights');

const TOP_N = 20;          // fastest performances kept per sex (page shows 5, expands to these)
const MOST_N = 20;         // most-finishes entries kept
const MIN_FINISHES = 2;    // a "most finishes" entry needs at least this many

// ─── Canonical identity, from the profile shards ─────────────────────────────
// One finisher occupies exactly one (race label, year, position, time) slot.
const slugOfResult = new Map();   // `${label}|${year}|${pos}|${sec}` → slug
const profiles = [];
for (const f of fs.readdirSync(ATHLETES_DIR)) {
  if (!f.endsWith('.json')) continue;
  const shard = JSON.parse(fs.readFileSync(path.join(ATHLETES_DIR, f), 'utf8'));
  for (const p of Object.values(shard)) {
    profiles.push(p);
    for (const r of p.results ?? []) {
      slugOfResult.set(`${r.race}|${r.year}|${r.pos}|${r.sec}`, p.slug);
    }
  }
}

// ─── Results on file, grouped by race page ───────────────────────────────────
const files = fs.readdirSync(DATA_DIR);
/** Files for one registered key: results-{key}-YYYY.json (Auckland's key is ""). */
function filesFor(key) {
  const pre = key ? `results-${key}-` : 'results-';
  return files
    .filter(f => f.startsWith(pre) && /^\d{4}\.json$/.test(f.slice(pre.length)))
    .map(f => ({ file: f, year: Number(f.slice(pre.length, pre.length + 4)) }))
    .sort((a, b) => a.year - b.year);
}

const sexOf = cat => {
  const m = /^([MW])\b/.exec(cat ?? '');
  return m ? m[1] : null;
};

/**
 * Masters decade for a printed band, or null.
 *
 * Source bands vary by race and year ("M 40–44", "M 40–49", "M 70+",
 * "M 70–99"), so marks are pooled into decades. A band counts only when it
 * sits wholly inside one decade (or opens at 70+); bands that straddle one
 * ("M 35–44", "M 60–99", Wellington's "M 55–68") cannot say which decade the
 * runner was in, so they are left out rather than guessed.
 */
function mastersClass(cat) {
  const m = /^[MW]\s*(\d{1,2})\s*(?:[–—-]\s*(\d{1,2})|(\+))\s*$/.exec((cat ?? '').trim());
  if (!m) return null;
  const lo = Number(m[1]);
  if (lo < 40) return null;
  if (lo >= 70) return m[3] || Number(m[2]) >= lo ? '70+' : null;
  if (m[3]) return null;                       // "60+" spans decades
  const hi = Number(m[2]);
  if (hi < lo) return null;
  if (Math.floor(lo / 10) !== Math.floor(hi / 10)) return null;
  const d = Math.floor(lo / 10) * 10;
  return `${d}–${d + 9}`;
}

/**
 * Display name for a result. The canon's display name where the result
 * resolves to a profile; otherwise the source string, with all-caps sources
 * ("MICHAEL VOSS") set in title case so one list does not mix the two styles.
 */
const profileName = new Map(profiles.map(p => [p.slug, p.name]));
function displayName(raw, slug) {
  if (slug && profileName.has(slug)) return profileName.get(slug);
  // Same rules as src/lib/nameCase.ts (titleCaseName), which the results
  // table uses, so a name reads identically in both places.
  if (!raw || /\p{Ll}/u.test(raw)) return raw;
  return raw.toLowerCase()
    .replace(/(^|[\s'’-])(\p{Ll})/gu, (_, sep, c) => sep + c.toUpperCase())
    .replace(/(^|[\s'’-])Mc(\p{Ll})/gu, (_, sep, c) => `${sep}Mc${c.toUpperCase()}`);
}

const fmt = s => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = Math.round(s % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
};

const median = xs => {
  if (!xs.length) return 0;
  const s = xs.slice().sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
};

const byRace = new Map();
for (const [key, ev] of Object.entries(ROAD_EVENTS)) {
  if (!byRace.has(ev.raceSlug)) byRace.set(ev.raceSlug, []);
  byRace.get(ev.raceSlug).push({ key, ...ev });
}

fs.mkdirSync(OUT_DIR, { recursive: true });
let written = 0;
const index = {};

// Field distributions for Compare's race-time view: every registered road
// event and year, as 101 quantiles of finish time (0th..100th percentile).
// About 600 bytes per edition instead of the whole results file, so "best race
// for your time" can place a time in every field without downloading 50 MB.
const QUANTILES = 100;
const quantiles = sorted => Array.from({ length: QUANTILES + 1 }, (_, i) =>
  sorted[Math.round((i / QUANTILES) * (sorted.length - 1))]);
const kmOf = dist => {
  const n = parseFloat(dist);
  return dist === '42.2 km' ? 42.195 : dist === '21.1 km' ? 21.0975 : dist === '10.5 km' ? 10.54875 : n;
};
const fieldEvents = [];

for (const [raceSlug, events] of byRace) {
  const fieldByYear = new Map();      // year → { finishers, byDist: { dist: n } }
  const dists = {};

  for (const ev of events) {
    const yearFiles = filesFor(ev.key);
    if (!yearFiles.length) continue;

    const perf = { M: [], W: [] };
    const yearRows = [];             // { year, finishers, median }
    const fieldYears = {};           // year → { n, q } for fields.json
    for (const { file, year } of yearFiles) {
      // Through the status layer: corrected values and withheld names as the
      // site shows them (src/lib/resultStatus.mjs).
      const rows = readResults(file);
      const timed = rows.filter(r => r.sec > 0);
      const fy = fieldByYear.get(year) ?? { year, finishers: 0, byDist: {} };
      fy.finishers += rows.length;
      fy.byDist[ev.dist] = (fy.byDist[ev.dist] ?? 0) + rows.length;
      fieldByYear.set(year, fy);
      yearRows.push({ year, finishers: rows.length, median: median(timed.map(r => r.sec)) });
      if (timed.length) {
        const secs = timed.map(r => r.sec).sort((a, b) => a - b);
        fieldYears[year] = { n: secs.length, q: quantiles(secs) };
      }

      for (const r of timed) {
        const sex = sexOf(r.cat);
        if (!sex) continue;
        // An unverified result counts in the field above but cannot be a
        // record, a masters mark, a top performance or a step in the record
        // progression until it is verified (decision 2, 9 Dec 2026).
        if (r.unverified) continue;
        const slug = slugOfResult.get(`${ev.label}|${year}|${r.pos}|${r.sec}`) ?? null;
        perf[sex].push({
          name: displayName(r.name, slug),
          slug,
          nat: r.nat && r.nat !== '—' ? r.nat : null,
          cat: r.cat,
          year,
          sec: r.sec,
          time: fmt(r.sec),
        });
      }
    }

    const bySex = {};
    for (const sex of ['M', 'W']) {
      const all = perf[sex].slice().sort((a, b) => a.sec - b.sec || a.year - b.year);
      if (!all.length) { bySex[sex] = null; continue; }
      const record = all[0];
      // Best on file in the years before the record was set.
      const previous = all.find(p => p.year < record.year) ?? null;

      // Progression: each year the best-on-file improved, from the first edition held.
      const progression = [];
      let best = Infinity;
      for (const { year } of yearRows) {
        const yb = all.find(p => p.year === year);
        if (yb && yb.sec < best) { best = yb.sec; progression.push(yb); }
      }

      // Standing masters marks, one per decade.
      const masters = {};
      for (const p of all) {
        const cls = mastersClass(p.cat);
        if (cls && !masters[cls]) masters[cls] = { ...p, cls };
      }

      bySex[sex] = {
        finishes: all.length,
        record,
        previous,
        improvement: previous ? previous.sec - record.sec : null,
        top: all.slice(0, TOP_N),
        progression,
        masters: Object.values(masters).sort((a, b) => a.cls.localeCompare(b.cls)),
      };
    }

    fieldEvents.push({
      key: ev.key, label: ev.label, raceSlug, dist: ev.dist, distId: ev.distId,
      km: kmOf(ev.dist), years: fieldYears,
    });

    const withMedian = yearRows.filter(y => y.median > 0);
    dists[ev.dist] = {
      key: ev.key,
      label: ev.label,
      years: yearRows.map(y => y.year),
      finishers: yearRows.reduce((n, y) => n + y.finishers, 0),
      largestField: yearRows.reduce((a, b) => (b.finishers > a.finishers ? b : a)),
      fastestField: withMedian.length
        ? withMedian.reduce((a, b) => (b.median < a.median ? b : a))
        : null,
      men: bySex.M,
      women: bySex.W,
    };
  }

  if (!Object.keys(dists).length) continue;

  // Most finishes: canonical athletes, every distance of this race.
  const most = [];
  for (const p of profiles) {
    if (p.knownMultiPerson) continue;
    const here = (p.results ?? []).filter(r => r.raceSlug === raceSlug);
    if (here.length < MIN_FINISHES) continue;
    const years = [...new Set(here.map(r => r.year))].sort((a, b) => a - b);
    most.push({
      slug: p.slug,
      name: p.name,
      count: here.length,
      first: years[0],
      last: years[years.length - 1],
    });
  }
  most.sort((a, b) => b.count - a.count || a.first - b.first || a.name.localeCompare(b.name));

  const fields = [...fieldByYear.values()].sort((a, b) => a.year - b.year);
  // Athletes with a finish in every edition on file (any distance).
  const everyEdition = profiles.filter(p => {
    if (p.knownMultiPerson) return false;
    const ys = new Set((p.results ?? []).filter(r => r.raceSlug === raceSlug).map(r => r.year));
    return ys.size === fields.length;
  }).length;

  const out = {
    raceSlug,
    distances: events.filter(e => dists[e.dist]).map(e => e.dist),
    firstYear: fields[0].year,
    lastYear: fields[fields.length - 1].year,
    editions: fields.length,
    finishers: fields.reduce((n, f) => n + f.finishers, 0),
    fields,
    mostFinishes: { total: most.length, everyEdition, top: most.slice(0, MOST_N) },
    dists,
  };
  fs.writeFileSync(path.join(OUT_DIR, `${raceSlug}.json`), JSON.stringify(out));
  index[raceSlug] = {
    editions: out.editions,
    firstYear: out.firstYear,
    lastYear: out.lastYear,
    finishers: out.finishers,
    records: Object.fromEntries(Object.entries(dists).map(([dist, d]) => [dist, {
      men: d.men ? d.men.record.time : null,
      women: d.women ? d.women.record.time : null,
    }])),
  };
  written++;
}

// Compact summary for cross-race surfaces (the "adjacent" list on each race page).
fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(index));
fs.writeFileSync(path.join(OUT_DIR, 'fields.json'), JSON.stringify(fieldEvents));

console.log(`buildRaceInsights: ${written} race pages → public/data/race-insights/`);
