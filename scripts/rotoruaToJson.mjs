import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { normalizeCat } from './normalizeCats.mjs';
import { parseCsvGrid } from './lib/parseCsv.mjs';
import { attachSecondTime, describeSecondTime } from './lib/secondTime.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Sources moved under "Race Files/" when the archive was reorganised. This path
// had not followed, so the converter could not run at all — the same defect
// already fixed in csvToJson.mjs, surviving here because nothing re-runs these
// converters routinely and a converter that cannot open its input is silent
// until someone tries.
const csvDir = path.join(__dirname, '..', 'Race Files', 'Rotorua Marathon');
// OUT_DIR lets a re-conversion be written to a scratch folder and diffed.
const outDir = process.env.OUT_DIR ?? path.join(__dirname, '..', 'public', 'data');

function toTitle(s) {
  return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

function parseOrdinalPos(s) {
  if (!s) return null;
  const t = s.trim();
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  const m = t.match(/^(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

function toSec(t) {
  if (!t) return 0;
  const clean = t.trim().replace(/^0+(?=\d)/, '');
  const parts = clean.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

function normTime(t) {
  const s = toSec(t);
  if (!s) return '';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function normCat(cat, genderCol) {
  if (!cat) return '—';
  const c = cat.trim();

  // 2024/2025 format: separate gender column, cat is just age band "18-34"
  if (genderCol) {
    const g = genderCol.trim().toLowerCase().startsWith('f') ? 'W' : 'M';
    return `${g} ${c.replace('-', '–')}`;
  }

  // "Male 15 to 34" / "Female 45 to 49" / "Female 75 and over"
  let m = c.match(/^(Male|Female)\s+(\d+)\s+to\s+(\d+)/i);
  if (m) {
    const g = m[1].toLowerCase() === 'female' ? 'W' : 'M';
    return `${g} ${m[2]}–${m[3]}`;
  }
  m = c.match(/^(Male|Female)\s+(\d+)\s+and\s+over/i);
  if (m) {
    const g = m[1].toLowerCase() === 'female' ? 'W' : 'M';
    return `${g} ${m[2]}+`;
  }

  // "M 15-34" / "F 40-44" / "M 16-34"
  m = c.match(/^([MFmf])\s+(\d+)[–-](\d+)/);
  if (m) {
    const g = m[1].toLowerCase() === 'f' ? 'W' : 'M';
    return `${g} ${m[2]}–${m[3]}`;
  }
  m = c.match(/^([MFmf])\s+(\d+)\+/);
  if (m) {
    const g = m[1].toLowerCase() === 'f' ? 'W' : 'M';
    return `${g} ${m[2]}+`;
  }

  return c;
}

// Delegates to the shared quote-aware parser. The comment this replaced read
// "no quoted fields in this data" — an assumption about a source that is not
// checked on re-ingest, and exactly how the shifted rows got in elsewhere.
const parseCsv = parseCsvGrid;

/** More than this share of inverted pairs means positions do not follow a column. */
const INVERSION_LIMIT = 0.01;

function inversions(rows, secOf) {
  let n = 0, prev = null;
  for (const r of rows) { const v = secOf(r); if (v == null) continue; if (prev != null && v < prev) n++; prev = v; }
  return n;
}

/**
 * One results table to rows. Shared by the marathon and the half.
 *
 * Positions are kept as published, never renumbered: a gap left by a removed
 * walker stays a gap (docs/display-standard.md). Until 2026-12 this converter
 * re-sorted by time and renumbered, which moved the published placings in
 * 2014 (one blank-category finisher dropped, everyone after shifted up one),
 * in 2025 (walkers removed) and in 2024–25 (ranked on the wrong column).
 *
 * The 2014 and 2019 files carry award tables under the results (top five per
 * category, clubs), numbered 1, 2, 3 … in plain figures where the results use
 * ordinals ("166th"). A change of numbering style, or a position back at 1,
 * ends the results.
 *
 * Leaderboard rule, as in qtHbToJson and trailToJson: store the time the
 * published positions follow. Where that is `Run` (the gun time), `Time` is
 * the chip time and is kept as netTime. Where positions follow `Time`, `Run`
 * is kept as the second time by the shared rule (scripts/lib/secondTime.mjs).
 */
function convertRows(rows, header, minSec, maxSec, label) {
  const hasGenderCol = header.includes('gender');
  const hasBibCol = header.includes('bib');
  const bibIdx = hasBibCol ? header.indexOf('bib') : -1;
  const timeIdx = hasBibCol ? 3 : 2;  // 2024/2025 has bib before time
  const catIdx = hasBibCol ? 4 : 3;
  const genderIdx = hasGenderCol ? header.indexOf('gender') : -1;
  const runIdx = header.indexOf('run');

  const results = [];
  let top = 0, style = null, walkers = 0, outside = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const posRaw = r[0]?.trim() || '';
    // DNF, DNS, NYS and "Started" rows have no position: not finishers.
    if (!/^\d/.test(posRaw)) continue;
    const pos = parseOrdinalPos(posRaw);
    if (!pos || pos < 1) continue;
    const thisStyle = /^\d+$/.test(posRaw) ? 'plain' : 'ordinal';
    style ??= thisStyle;
    if (thisStyle !== style || (pos === 1 && top > 1)) break;   // award tables follow
    top = Math.max(top, pos);

    const nameRaw = r[1]?.trim() || '';
    const timeRaw = r[timeIdx]?.trim() || '';
    const catRaw  = r[catIdx]?.trim()  || '';
    const genderRaw = genderIdx >= 0 ? (r[genderIdx]?.trim() || '') : '';

    // Walkers have their own category and are not shown (display standard).
    if (catRaw.toLowerCase().includes('walker')) { walkers++; continue; }

    const sec = toSec(timeRaw);
    if (sec < minSec || sec > maxSec) { outside++; continue; }

    const name = hasBibCol ? toTitle(nameRaw) : nameRaw;
    const bib = bibIdx >= 0 ? (parseInt(r[bibIdx]?.trim() || '0', 10) || 0) : 0;
    const cat = normCat(catRaw, hasGenderCol ? genderRaw : '');
    const time = normTime(timeRaw);
    const run = runIdx >= 0 ? normTime(r[runIdx]?.trim() || '') : '';

    results.push({ pos, name, bib, time, cat: normalizeCat(cat), nat: '—', sec, _other: run });
  }

  const byPos = [...results].sort((a, b) => a.pos - b.pos);
  const n = results.length;
  const timeInv = inversions(byPos, r => r.sec);
  if (timeInv > n * INVERSION_LIMIT) {
    const runSec = r => (r._other && toSec(r._other) >= 60 ? toSec(r._other) : null);
    const runInv = inversions(byPos, r => runSec(r) ?? r.sec);
    if (results.some(r => runSec(r) !== null) && runInv <= n * INVERSION_LIMIT) {
      console.warn(`  ${label}: ranked on Run (Time ${timeInv} inversions, Run ${runInv}); Run stored, Time kept alongside`);
      for (const r of results) {
        const v = runSec(r);
        if (v === null) continue;
        const chip = r.time;
        r.time = r._other; r.sec = v; r._other = chip;
      }
    } else {
      console.warn(`  ${label}: WARNING positions do not follow Time (${timeInv} inversions) or Run; left as published`);
    }
  }
  const second = attachSecondTime(results, toSec);
  const note = describeSecondTime(label, second, n);
  if (note) console.log(note);
  if (walkers || outside) console.log(`  ${label}: not kept: ${walkers} walkers, ${outside} outside the time window`);
  return second.rows.sort((a, b) => a.pos - b.pos);
}

const years = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const stats = [];

for (const year of years) {
  const file = path.join(csvDir, `Rotorua Marathon - Marathon Results - ${year}.csv`);
  // Strip a UTF-8 BOM: Excel and several timing platforms emit one, and left
  // in place it becomes part of the first header cell, so header lookups miss.
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows = parseCsv(text);
  const header = rows[0].map(h => h.trim().toLowerCase());

  const results = convertRows(rows, header, 5400, 43200, `marathon ${year}`);

  const outFile = path.join(outDir, `results-rot-${year}.json`);
  fs.writeFileSync(outFile, JSON.stringify(results));

  // Compute year stats
  const mResults = results.filter(r => r.cat.startsWith('M '));
  const wResults = results.filter(r => r.cat.startsWith('W '));
  const sorted = [...results].sort((a, b) => a.sec - b.sec);
  const avg = results.length ? Math.round(results.reduce((s, r) => s + r.sec, 0) / results.length) : 0;
  const winnerM = mResults.length ? Math.min(...mResults.map(r => r.sec)) : 0;
  const winnerW = wResults.length ? Math.min(...wResults.map(r => r.sec)) : 0;
  const top10M = mResults.length >= 10
    ? Math.round([...mResults].sort((a,b) => a.sec-b.sec).slice(0,10).reduce((s,r) => s+r.sec,0) / 10)
    : (mResults.length ? Math.round(mResults.reduce((s,r) => s+r.sec,0) / mResults.length) : 0);
  const top10W = wResults.length >= 10
    ? Math.round([...wResults].sort((a,b) => a.sec-b.sec).slice(0,10).reduce((s,r) => s+r.sec,0) / 10)
    : (wResults.length ? Math.round(wResults.reduce((s,r) => s+r.sec,0) / wResults.length) : 0);
  const avgMen = mResults.length ? Math.round(mResults.reduce((s,r) => s+r.sec,0) / mResults.length) : 0;
  const avgWomen = wResults.length ? Math.round(wResults.reduce((s,r) => s+r.sec,0) / wResults.length) : 0;

  stats.push({ year, finishers: results.length, avg, avgMen, avgWomen, winnerM, winnerW, top10M, top10W });
  console.log(`${year}: ${results.length} finishers  M winner: ${mResults.length ? sorted.find(r=>r.cat.startsWith('M'))?.time : '—'}  W winner: ${wResults.length ? sorted.find(r=>r.cat.startsWith('W'))?.time : '—'}`);
}

console.log('\n=== rotoruaStats for logsDataExt.ts ===');
stats.forEach(s => {
  console.log(`  { year: ${s.year}, finishers: ${s.finishers}, avg: ${s.avg}, avgMen: ${s.avgMen}, avgWomen: ${s.avgWomen}, winnerM: ${s.winnerM}, winnerW: ${s.winnerW}, top10M: ${s.top10M}, top10W: ${s.top10W} },`);
});

// ── Half marathon ─────────────────────────────────────────────────────────────────
console.log('\n=== Processing Rotorua Half Marathon ===');
const halfStats = [];

for (const year of years) {
  const file = path.join(csvDir, `Rotorua Marathon - Half Results - ${year}.csv`);
  // Strip a UTF-8 BOM: Excel and several timing platforms emit one, and left
  // in place it becomes part of the first header cell, so header lookups miss.
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows = parseCsv(text);
  const header = rows[0].map(h => h.trim().toLowerCase());

  const results = convertRows(rows, header, 2400, 21600, `half ${year}`);

  const outFile = path.join(outDir, `results-rot-half-${year}.json`);
  fs.writeFileSync(outFile, JSON.stringify(results));

  const mResults = results.filter(r => r.cat.startsWith('M '));
  const wResults = results.filter(r => r.cat.startsWith('W '));
  const sorted = [...results].sort((a, b) => a.sec - b.sec);
  const avg = results.length ? Math.round(results.reduce((s, r) => s + r.sec, 0) / results.length) : 0;
  const winnerM = mResults.length ? Math.min(...mResults.map(r => r.sec)) : 0;
  const winnerW = wResults.length ? Math.min(...wResults.map(r => r.sec)) : 0;
  const top10M = mResults.length >= 10
    ? Math.round([...mResults].sort((a,b) => a.sec-b.sec).slice(0,10).reduce((s,r) => s+r.sec,0) / 10)
    : (mResults.length ? Math.round(mResults.reduce((s,r) => s+r.sec,0) / mResults.length) : 0);
  const top10W = wResults.length >= 10
    ? Math.round([...wResults].sort((a,b) => a.sec-b.sec).slice(0,10).reduce((s,r) => s+r.sec,0) / 10)
    : (wResults.length ? Math.round(wResults.reduce((s,r) => s+r.sec,0) / wResults.length) : 0);
  const avgMen = mResults.length ? Math.round(mResults.reduce((s,r) => s+r.sec,0) / mResults.length) : 0;
  const avgWomen = wResults.length ? Math.round(wResults.reduce((s,r) => s+r.sec,0) / wResults.length) : 0;

  halfStats.push({ year, finishers: results.length, avg, avgMen, avgWomen, winnerM, winnerW, top10M, top10W });
  console.log(`${year}: ${results.length} finishers  M winner: ${mResults.length ? sorted.find(r=>r.cat.startsWith('M'))?.time : '—'}  W winner: ${wResults.length ? sorted.find(r=>r.cat.startsWith('W'))?.time : '—'}`);
}

console.log('\n=== rotoruaHalfStats for logsDataExt.ts ===');
halfStats.forEach(s => {
  console.log(`  { year: ${s.year}, finishers: ${s.finishers}, avg: ${s.avg}, avgMen: ${s.avgMen}, avgWomen: ${s.avgWomen}, winnerM: ${s.winnerM}, winnerW: ${s.winnerW}, top10M: ${s.top10M}, top10W: ${s.top10W} },`);
});

// Rebuild search index and stats after data update
import { execSync } from 'child_process';
if (!process.env.OUT_DIR) execSync('node scripts/build-search-index.mjs', { stdio: 'inherit' });
