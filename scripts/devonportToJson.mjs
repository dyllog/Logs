#!/usr/bin/env node
/**
 * devonportToJson.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Devonport Half Marathon (Auckland Half Marathon Series): half and 10k.
 *
 *   Race Files/Auckland Half Marathon Series/Devonport Half Marathon/
 *     Devonport Half - {Half|10k} Results - {year}.csv
 *       → public/data/results-dev-{half|10k}-{year}.json
 *
 * Source: Position,Name,Bib,Time,Category,Category Position,Gender,Gender Position
 * with packed category codes (M3039, F0019, M7099).
 *
 * Written 10 Dec 2026 to ingest the 2026 10k: the committed Devonport files had
 * no converter in the repo (audit I9). This one reproduces every committed file
 * except the rows whose source gender is "---" with a blank category, which the
 * earlier converter stored as female; here they keep no gender (category "—"),
 * as the shared decoder does for every other race (decision 3, 9 Dec 2026).
 * Those were exactly the Devonport rows in src/data/resultCorrections.json.
 *
 * The hand-kept stats live in src/data/devonportData.ts; the rows to paste are
 * printed at the end.
 *
 * Run from project root:  node scripts/devonportToJson.mjs
 * OUT_DIR=<dir> writes elsewhere (for a scratch re-conversion to diff).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { parseCsvGrid } from './lib/parseCsv.mjs';

const require = createRequire(import.meta.url);
const { mapRaceCategory } = require('./lib/categoryCodes.cjs');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, '..', 'Race Files', 'Auckland Half Marathon Series', 'Devonport Half Marathon');
const OUT = process.env.OUT_DIR ?? path.join(__dirname, '..', 'public', 'data');

// The half from 2026 is held back: the export stops at 500 finishers.
const DISTANCES = [
  { id: 'half', label: 'Half', years: [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026] },
  { id: '10k',  label: '10k',  years: [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026] },
];

const unknownCats = new Map();
const noteUnknown = raw => unknownCats.set(raw, (unknownCats.get(raw) || 0) + 1);

function toSec(t) {
  const p = t.split(':').map(Number);
  if (p.some(isNaN)) return 0;
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  if (p.length === 2) return p[0] * 60 + p[1];
  return 0;
}

const genderOnly = g => /^f/i.test((g ?? '').trim()) ? 'W' : /^m/i.test((g ?? '').trim()) ? 'M' : '—';
const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
const mean = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;

for (const d of DISTANCES) {
  const stats = [];
  for (const year of d.years) {
    const file = path.join(SRC, `Devonport Half - ${d.label} Results - ${year}.csv`);
    if (!fs.existsSync(file)) { console.error(`❌  missing ${path.basename(file)}`); process.exit(1); }
    const grid = parseCsvGrid(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    const h = grid[0].map(x => x.trim().toLowerCase());
    const ix = n => h.indexOf(n);
    const [iPos, iName, iBib, iTime, iCat, iGen] = ['position', 'name', 'bib', 'time', 'category', 'gender'].map(ix);
    // 2010 has no Category column: the row's category is its gender alone ("M"/"W"),
    // or "—" where the gender is "---".
    if ([iPos, iName, iBib, iTime, iGen].some(i => i < 0)) { console.error(`❌  unrecognised header in ${path.basename(file)}`); process.exit(1); }

    const rows = [];
    for (const r of grid.slice(1)) {
      const pos = parseInt((r[iPos] ?? '').trim(), 10);
      if (!pos || pos <= 0) continue;
      const time = (r[iTime] ?? '').trim();
      const sec = time.includes(':') ? toSec(time) : 0;
      if (!sec) continue;
      const bib = parseInt((r[iBib] ?? '').replace(/[^0-9]/g, ''), 10);
      rows.push({
        pos,
        bib: isNaN(bib) ? 0 : bib,
        name: (r[iName] ?? '').trim(),
        nat: '',
        // A blank category keeps the gender alone ("M"/"W"), as the committed files have it.
        cat: iCat >= 0 && (r[iCat] ?? '').trim() ? mapRaceCategory(r[iCat], r[iGen] ?? '', noteUnknown) : genderOnly(r[iGen]),
        club: '—',
        time,
        sec,
      });
    }
    if (!rows.length) { console.error(`❌  no finishers in ${path.basename(file)}`); process.exit(1); }
    fs.writeFileSync(path.join(OUT, `results-dev-${d.id}-${year}.json`), JSON.stringify(rows));

    const men = rows.filter(r => r.cat.startsWith('M ')).map(r => r.sec).sort((a, b) => a - b);
    const women = rows.filter(r => r.cat.startsWith('W ')).map(r => r.sec).sort((a, b) => a - b);
    const all = rows.map(r => r.sec);
    stats.push({ year, finishers: rows.length, avg: median(all), avgMen: median(men), avgWomen: median(women),
      winnerM: men[0] || 0, winnerW: women[0] || 0, top10M: mean(men.slice(0, 10)), top10W: mean(women.slice(0, 10)) });
    console.log(`  ${d.id} ${year}: ${rows.length} finishers (${men.length}M/${women.length}W)`);
  }
  console.log(`\n── ${d.id} stats (devonportData.ts) ──`);
  for (const s of stats) console.log(`  { year: ${s.year}, finishers: ${s.finishers}, avg: ${s.avg}, avgMen: ${s.avgMen}, avgWomen: ${s.avgWomen}, winnerM: ${s.winnerM}, winnerW: ${s.winnerW}, top10M: ${s.top10M}, top10W: ${s.top10W} },`);
}

if (unknownCats.size) {
  console.log('\n⚠️  category codes not decoded (kept as Open):', Object.fromEntries(unknownCats));
}
