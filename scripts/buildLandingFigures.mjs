#!/usr/bin/env node
/**
 * buildLandingFigures.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Regenerates src/data/landingFigures.ts: every results-derived figure on the
 * home page other than the scale strip (which is scripts/computeSiteStats.mjs).
 *
 * WHY. The home page's leaderboards ("fastest performances", "sub-2:30",
 * "course records", "most finished"), the featured athlete's starts and PBs and
 * the example search chip were typed by hand. They were right on the day they
 * were written, and wrong after the next results file: the featured athlete
 * read "6 starts" when 19 were on file, and the records list kept a Rotorua mark
 * the race page had already corrected. Derived here, they move with the archive.
 *
 * Editorial choices stay editorial and live in this file: WHICH athlete is
 * featured, WHICH records the records list shows, and the headings. The numbers
 * under them are always computed.
 *
 * Runs in `npm run generate`, AFTER buildAthleteCanon.mjs (athlete shards),
 * buildRaceInsights.mjs (longevity) and the converters.
 * From project root:  node scripts/buildLandingFigures.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ROAD_EVENTS } from '../src/data/roadEvents.mjs';
import { loadSiteData } from './lib/loadSiteData.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const OUT = path.join(ROOT, 'src', 'data', 'landingFigures.ts');

// ─── Editorial choices (names, not numbers) ──────────────────────────────────
const FEATURED_ATHLETE = 'dylan-logan';
const LONGEVITY_RACE = 'auckland-marathon';
const RECORDS_SHOWN = [
  ['auckland-marathon', '42.2 km', 'M'],
  ['auckland-marathon', '42.2 km', 'W'],
  ['rotorua-marathon', '42.2 km', 'M'],
  ['christchurch-marathon', '42.2 km', 'M'],
  ['queenstown-marathon', '42.2 km', 'W'],
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const toSec = t => {
  const p = String(t).split(':').map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
};
const fmtSec = s => {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
};
const fmtDelta = s => `−${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const titleCase = s => s.toLowerCase().replace(/(^|[\s\-'])(\S)/g, (_, a, b) => a + b.toUpperCase());
const shortName = full => {
  const parts = titleCase(full.trim()).split(/\s+/);
  if (parts.length < 2) return parts[0];
  return `${parts.slice(1).join(' ')}, ${parts[0][0]}.`;
};
const surname = full => titleCase(full.trim()).split(/\s+/).slice(1).join(' ') || full;
const raceShort = title => title.replace(/\s+(Half\s+)?Marathon$/i, '');
// First three rows bold, the rest faded: the landing cards' established look.
const items = rows => rows.slice(0, 5).map((r, i) => ({ ...r, faded: i >= 3 }));

// ─── Load ────────────────────────────────────────────────────────────────────
const site = await loadSiteData();
const flagged = new Set(JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'flagged-slugs.json'), 'utf8')));

const athletes = new Map();
const shardDir = path.join(DATA_DIR, 'athletes');
for (const f of fs.readdirSync(shardDir).filter(f => f.endsWith('.json'))) {
  for (const [slug, a] of Object.entries(JSON.parse(fs.readFileSync(path.join(shardDir, f), 'utf8')))) {
    athletes.set(slug, a);
  }
}

// ─── 01 · Fastest marathon performances (men, every NZ road marathon on file)
const marKeys = Object.entries(ROAD_EVENTS).filter(([, e]) => e.distId === 'mar');
const perfs = [];
for (const f of fs.readdirSync(DATA_DIR)) {
  const m = /^results-(.*?)-?(\d{4})\.json$/.exec(f);
  if (!m) continue;
  const ev = marKeys.find(([k]) => k === m[1]);
  if (!ev) continue;
  for (const r of JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8'))) {
    if (r.cat?.startsWith('M') && r.sec > 0) perfs.push({ name: r.name, sec: r.sec });
  }
}
perfs.sort((a, b) => a.sec - b.sec);
const fastest = items(perfs.map(p => ({ nm: shortName(p.name), vv: fmtSec(p.sec) })));
const sub225 = perfs.filter(p => p.sec < 2 * 3600 + 25 * 60).length;

// ─── 02 · Sub-2:30 marathoners, ranked by lifetime best (one row per athlete)
const careers = [...athletes.values()]
  .filter(a => a.gender === 'M' && a.pbs?.mar && !flagged.has(a.slug))
  .map(a => ({ name: a.name, sec: a.pbs.mar.sec }))
  .sort((a, b) => a.sec - b.sec);
const sub230 = careers.filter(a => a.sec < 2.5 * 3600);
const career = items(sub230.map(a => ({ nm: shortName(a.name), vv: fmtSec(a.sec) })));

// ─── 03 · Course-record progressions since the archive began ─────────────────
// For each marathon with a published record: its first edition on file's
// winning time, minus the standing record.
const progressions = [];
for (const meta of site.RACE_META) {
  for (const d of meta.distances) {
    if (d.distLabel !== '42.2 km' || !d.stats?.length) continue;
    const first = [...d.stats].sort((a, b) => a.year - b.year)[0];
    for (const [rec, g, win] of [[d.recordM, 'M', first.winnerM], [d.recordW, 'W', first.winnerW]]) {
      if (!rec?.year || !win) continue;
      const delta = win - toSec(rec.time);
      if (delta > 0) progressions.push({ nm: `${raceShort(meta.title)} · ${g}`, delta });
    }
  }
}
progressions.sort((a, b) => b.delta - a.delta);
const progression = items(progressions.map(p => ({ nm: p.nm, vv: fmtDelta(p.delta) })));

// ─── 04 · Rivalries: top-10 finishers who keep meeting ──────────────────────
const meetings = new Map(); // "race|year|dist" → [{slug, sec}]
for (const a of athletes.values()) {
  if (flagged.has(a.slug)) continue;
  for (const r of a.results ?? []) {
    if (!(r.pos > 0 && r.pos <= 10) || !(r.sec > 0)) continue;
    const k = `${r.raceSlug}|${r.year}|${r.dist}`;
    if (!meetings.has(k)) meetings.set(k, []);
    meetings.get(k).push({ slug: a.slug, sec: r.sec });
  }
}
const pairs = new Map();
for (const field of meetings.values()) {
  for (let i = 0; i < field.length; i++) for (let j = i + 1; j < field.length; j++) {
    const [x, y] = field[i].slug < field[j].slug ? [field[i], field[j]] : [field[j], field[i]];
    const k = `${x.slug}|${y.slug}`;
    const p = pairs.get(k) ?? { a: x.slug, b: y.slug, aw: 0, bw: 0 };
    if (x.sec < y.sec) p.aw++; else if (y.sec < x.sec) p.bw++;
    pairs.set(k, p);
  }
}
const rivals = [...pairs.values()]
  .map(p => (p.bw > p.aw ? { a: p.b, b: p.a, aw: p.bw, bw: p.aw } : p))
  .filter(p => p.aw + p.bw >= 4)
  .sort((x, y) => (y.aw + y.bw) - (x.aw + x.bw) || Math.abs(x.aw - x.bw) - Math.abs(y.aw - y.bw) || x.a.localeCompare(y.a));
const rivalry = items(rivals.map(p => ({
  nm: `${surname(athletes.get(p.a).name)} v ${surname(athletes.get(p.b).name)}`,
  vv: `${p.aw}–${p.bw}`,
})));

// ─── 05 · Longevity: most finishes at one race ──────────────────────────────
const ins = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'race-insights', `${LONGEVITY_RACE}.json`), 'utf8'));
const longevity = items((ins.mostFinishes?.top ?? []).map(t => ({ nm: shortName(t.name), vv: `${t.count}×` })));
const longevityTitle = `Most-finished — ${site.RACE_META.find(m => m.slug === LONGEVITY_RACE)?.title ?? LONGEVITY_RACE}`;

// ─── 06 · Current course records ─────────────────────────────────────────────
const records = items(RECORDS_SHOWN.map(([slug, dist, g]) => {
  const meta = site.RACE_META.find(m => m.slug === slug);
  const d = meta?.distances.find(x => x.distLabel === dist);
  const rec = g === 'M' ? d?.recordM : d?.recordW;
  if (!rec) throw new Error(`landing records: no ${g} record for ${slug} ${dist}`);
  return { nm: `${raceShort(meta.title)} · ${dist.replace(/\.\d+ km$| km$/, 'k')} ${g}`, vv: fmtSec(toSec(rec.time)) };
}));

// ─── Featured athlete ────────────────────────────────────────────────────────
const fa = athletes.get(FEATURED_ATHLETE);
if (!fa) throw new Error(`featured athlete "${FEATURED_ATHLETE}" has no profile`);
const raceCounts = new Map();
for (const r of fa.results) raceCounts.set(r.race, (raceCounts.get(r.race) ?? 0) + 1);
const topRaces = [...raceCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([r]) => r);
const marResults = fa.results.filter(r => r.distId === 'mar');
const featured = {
  slug: fa.slug,
  name: fa.name,
  nationality: fa.nationality || '—',
  starts: fa.racesLogged,
  firstYear: Math.min(...fa.results.map(r => r.year)),
  lastYear: Math.max(...fa.results.map(r => r.year)),
  topRaces,
  marathons: marResults.length,
  marPB: fa.pbs?.mar ? { time: fmtSec(fa.pbs.mar.sec), race: fa.pbs.mar.race, year: fa.pbs.mar.year } : null,
  halfPB: fa.pbs?.half ? { time: fmtSec(fa.pbs.half.sec), race: fa.pbs.half.race, year: fa.pbs.half.year } : null,
};

// ─── Example search chip: the latest Auckland edition on file ────────────────
const aucklandLatest = ins.lastYear;

// ─── Emit ────────────────────────────────────────────────────────────────────
const figures = {
  aucklandLatest,
  boards: {
    fastest: { count: sub225, items: fastest },
    career: { count: sub230.length, items: career },
    progression: { items: progression },
    rivalry: { items: rivalry },
    longevity: { title: longevityTitle, items: longevity },
    records: { items: records },
  },
  featured,
};
const body = `// GENERATED by scripts/buildLandingFigures.mjs — do not edit by hand.
// Regenerated on every \`npm run generate\` from the results files, athlete
// profiles and race pages. Change the derivation (or its editorial choices,
// at the top of that script), not these values.
export const LANDING = ${JSON.stringify(figures, null, 2)} as const;
`;
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
if (prev !== body) fs.writeFileSync(OUT, body);

console.log('');
console.log('── Landing figures ────────────────────────────────────────────');
console.log(`   Fastest marathon  : ${fastest.map(i => `${i.nm} ${i.vv}`).join(' · ')}`);
console.log(`   Sub-2:30 athletes : ${sub230.length}`);
console.log(`   Featured athlete  : ${featured.name} — ${featured.starts} starts, mar PB ${featured.marPB?.time ?? '—'}`);
console.log(`   → src/data/landingFigures.ts ${prev === body ? '(unchanged)' : '(updated)'}`);
console.log('───────────────────────────────────────────────────────────────');
