/**
 * qtHbToJson.mjs — Queenstown / Hawkes Bay Marathon CSV → public/data JSON
 *
 * Usage (batch):
 *   node scripts/qtHbToJson.mjs --race qt
 *   node scripts/qtHbToJson.mjs --race hb
 *
 * Single file:
 *   node scripts/qtHbToJson.mjs --race qt --file "Queenstown Marathon - Marathon Results - 2025.csv" --year 2025
 *
 * Handles category variations across years:
 *   "20-29 years", "Runner 20-29 years", "Runner 20-29", "20-29", "30-34", "70+ years"
 * Gender comes from the Gender column ("Male" / "Female").
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { normalizeCat } from './normalizeCats.mjs';
import { attachSecondTime, describeSecondTime } from './lib/secondTime.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function toSec(t) {
  if (!t || !t.includes(':')) return 0;
  // Strip sub-second ".xx" if present
  const clean = t.split('.')[0];
  const parts = clean.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return parts[0] * 60 + parts[1];
}

function parseCSVLine(line) {
  const fields = [];
  let cur = '';
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuote = !inQuote;
    } else if (ch === ',' && !inQuote) {
      fields.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur.trim());
  return fields;
}

function normalizeCategory(rawCat, gender) {
  const g = gender.toLowerCase().startsWith('f') ? 'W' : 'M';

  // Strip "Runner " / "Walker " prefix, " years" suffix
  let c = rawCat.trim()
    .replace(/^(Runner|Walker)\s+/i, '')
    .replace(/\s+years$/i, '')
    .trim();

  // "70+" → keep as is
  // "20-29" or "20–29" → normalize dash to en-dash
  c = c.replace(/-/g, '–');

  return `${g} ${c}`;
}

function isValidPosition(pos) {
  // Filter out DNF, DNS, "Not yet started", "Started and running", etc.
  return /^\d+$/.test(pos.trim());
}

function parseCSV(text) {
  const lines = text.replace(/\r/g, '').split('\n').filter(Boolean);
  const header = parseCSVLine(lines[0]).map(h => h.toLowerCase().trim());

  const colIdx = name => header.indexOf(name);
  const iPos  = colIdx('position');
  const iName = colIdx('name');
  const iBib  = colIdx('bib');
  const iTime = colIdx('time');
  const iNat  = colIdx('nationality');
  const iCat  = colIdx('category');
  const iGend = colIdx('gender');
  const iRun  = colIdx('run');
  // Queenstown 2017–2018 publish a second placing column for the time the
  // file does carry: "Net Pos" (Time is the chip time) or, 2018 marathon,
  // "Gun Pos" (Time is the gun time). See rankingTime.
  const iAlt  = colIdx('net pos') >= 0 ? colIdx('net pos') : colIdx('gun pos');
  const altName = iAlt >= 0 ? header[iAlt] : null;

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const get = idx => (idx >= 0 && cols[idx] !== undefined) ? cols[idx].trim() : '';

    const posRaw = get(iPos);
    if (!isValidPosition(posRaw)) continue;

    // Hundredths ("02:25:25.51", Hawke's Bay 2024) are dropped from the stored
    // string as they are from sec: whole seconds, as the committed files hold.
    // (Decided 11 Dec 2026: fractions are not shown.)
    const time = get(iTime).split('.')[0];
    if (!time || !time.includes(':')) continue;

    // Skip obvious DNF times (00:00:00)
    const sec = toSec(time);
    if (sec < 60) continue;

    const catRaw = get(iCat);
    const gender = get(iGend);
    if (!catRaw || !gender) continue;

    rows.push({
      pos:  parseInt(posRaw, 10),
      bib:  parseInt(get(iBib), 10) || 0,
      name: get(iName).replace(/\s+/g, ' '),
      nat:  iNat >= 0 ? (get(iNat) || '—') : '—',
      // normalizeCat is the archive's band standard. The committed files were
      // run through it in place after conversion, so the converter applies it
      // too; without it a re-conversion no longer matches what is published.
      // "Not disclosed" (Queenstown 2026, printed with a counter on the next
      // line: "Not disclosed (1)") is no gender: category "—", as on road and
      // trail. normalizeCategory would otherwise file these runners as men.
      cat:  /^(male|female)$/i.test(gender) ? normalizeCat(normalizeCategory(catRaw, gender)) : '—',
      club: '—',
      time,
      sec,
      ...(iRun >= 0 ? { _run: get(iRun).split('.')[0] } : {}),
      ...(iAlt >= 0 && isValidPosition(get(iAlt)) ? { _alt: parseInt(get(iAlt), 10) } : {}),
    });
  }
  return rankingTime(rows, altName);
}

/** Times that go down as position goes up, in published order. */
function inversions(rows, secOf) {
  const byPos = [...rows].sort((a, b) => a.pos - b.pos);
  let n = 0;
  for (let i = 1; i < byPos.length; i++) if (secOf(byPos[i]) < secOf(byPos[i - 1])) n++;
  return n;
}

/** More than this share of inverted pairs means positions do not follow a column. */
const INVERSION_LIMIT = 0.01;

/**
 * Store the time the published positions follow (the leaderboard rule, as in
 * roadToJson). Normally that is `Time`. Queenstown 2023 ranks on `Run`
 * (1,949 and 779 inversions on `Time`), so there `Run` becomes the stored time
 * and the published `Time` is kept as gunTime/gunSec. A row whose `Run` is
 * "00:00:00" (8 marathon, 12 half in 2023) has no chip time; the organiser
 * placed it by `Time`, which it keeps. Ranked that way, 2023 has 0 inversions.
 *
 * Queenstown 2017 and 2018 have no `Run` column. Their `Position` follows a
 * time the file does not hold; a second published placing ("Net Pos", or
 * "Gun Pos" for the 2018 marathon) follows `Time` with 0 inversions. That
 * placing is stored, so place and time agree (decided 11 Dec 2026): the
 * 2017 races and the 2018 half rank on chip time, as the organiser's results
 * site lists them. The 2018 marathon file holds only the gun time, so it
 * ranks on "Gun Pos" until a file with the chip time is found.
 *
 * A file whose positions follow none of these is left as published and reported.
 */
function rankingTime(rows, altName = null) {
  const n = rows.length;
  let timeInv = inversions(rows, r => r.sec);
  if (timeInv > n * INVERSION_LIMIT && altName && rows.every(r => r._alt != null)) {
    const altInv = inversions(rows.map(r => ({ ...r, pos: r._alt })), r => r.sec);
    if (altInv <= n * INVERSION_LIMIT) {
      console.warn(`  ranked on "${altName}": Position has ${timeInv} inversions against Time, "${altName}" ${altInv}`);
      rows = rows.map(({ _alt, ...r }) => ({ ...r, pos: _alt })).sort((a, b) => a.pos - b.pos);
      timeInv = altInv;
    }
  }
  rows = rows.map(({ _alt, ...r }) => r);
  // Positions follow `Time` (or neither): `Run`, where published, is kept as
  // the second time by the shared rule (scripts/lib/secondTime.mjs).
  const withSecond = () => {
    const res = attachSecondTime(rows.map(({ _run, ...r }) => ({ ...r, _other: _run ?? '' })), toSec);
    const note = describeSecondTime('Run', res, n);
    if (note) console.log(note);
    return res.rows;
  };
  if (timeInv <= n * INVERSION_LIMIT) return withSecond();

  const runSec = r => (r._run && toSec(r._run) >= 60 ? toSec(r._run) : null);
  const hasRun = rows.some(r => runSec(r) !== null);
  const runInv = hasRun ? inversions(rows, r => runSec(r) ?? r.sec) : null;
  if (hasRun && runInv <= n * INVERSION_LIMIT) {
    console.warn(`  ranked on Run: Time has ${timeInv} inversions, Run ${runInv} (${n} rows)`);
    return rows.map(({ _run, ...r }) => runSec({ _run }) === null ? r : ({
      ...r, time: _run, sec: runSec({ _run }), gunTime: r.time, gunSec: r.sec,
    }));
  }
  console.warn(`  WARNING positions do not follow Time (${timeInv} inversions in ${n} rows)` +
    (hasRun ? ` or Run (${runInv})` : '') + '; left as published');
  return withSecond();
}

function computeStats(rows, year) {
  if (rows.length === 0) return null;
  const men   = rows.filter(r => r.cat.startsWith('M'));
  const women = rows.filter(r => r.cat.startsWith('W'));
  const avg = arr => arr.length ? Math.round(arr.reduce((a, r) => a + r.sec, 0) / arr.length) : 0;
  const sorted = [...rows].sort((a, b) => a.sec - b.sec);
  const median = sorted[Math.floor(sorted.length / 2)]?.sec ?? 0;
  const winnerM  = [...men].sort((a, b) => a.sec - b.sec)[0]?.sec ?? 0;
  const winnerW  = [...women].sort((a, b) => a.sec - b.sec)[0]?.sec ?? 0;
  const top10M   = men.slice(0, 10).reduce((a, r) => a + r.sec, 0) / Math.min(10, men.length) || 0;
  const top10W   = women.slice(0, 10).reduce((a, r) => a + r.sec, 0) / Math.min(10, women.length) || 0;
  return {
    year,
    finishers: rows.length,
    avg: median,
    avgMen: avg(men),
    avgWomen: avg(women),
    winnerM,
    winnerW,
    top10M: Math.round(top10M),
    top10W: Math.round(top10W),
  };
}

function processFile(csvPath, prefix, year, isHalf) {
  // Strip a UTF-8 BOM: Excel and several timing platforms emit one, and left
  // in place it becomes part of the first header cell, so header lookups miss.
  const text = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
  const rows = parseCSV(text);
  const outFile = isHalf ? `results-${prefix}-half-${year}.json` : `results-${prefix}-${year}.json`;
  // OUT_DIR lets a re-conversion be written to a scratch folder and diffed.
  const outDir = process.env.OUT_DIR ?? path.join(root, 'public', 'data');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, outFile), JSON.stringify(rows));

  const winM = rows.find(r => r.cat.startsWith('M'))?.time ?? '—';
  const winW = rows.find(r => r.cat.startsWith('W'))?.time ?? '—';
  console.log(`✓ ${year} ${isHalf ? 'half' : 'marathon'}: ${rows.length} finishers  M: ${winM}  W: ${winW}`);
  return computeStats(rows, year);
}

const args = process.argv.slice(2);
const raceArg = args[args.indexOf('--race') + 1];
const fileArg = args.includes('--file') ? args[args.indexOf('--file') + 1] : null;
const yearArg = args.includes('--year') ? parseInt(args[args.indexOf('--year') + 1], 10) : null;

if (!raceArg || !['qt', 'hb'].includes(raceArg)) {
  console.error('Usage: node scripts/qtHbToJson.mjs --race qt|hb [--file <filename> --year <year>]');
  process.exit(1);
}

const config = {
  qt: { folder: 'Race Files/Queenstown Marathon', prefix: 'qt', dataConst: 'qt' },
  hb: { folder: 'Race Files/Hawkes Bay Marathon', prefix: 'hb', dataConst: 'hb' },
}[raceArg];

const folder = path.join(root, config.folder);
const prefix = config.prefix;

if (fileArg && yearArg) {
  const isHalf = fileArg.toLowerCase().includes('half');
  processFile(path.join(folder, fileArg), prefix, yearArg, isHalf);
} else {
  // Batch mode
  const files = fs.readdirSync(folder).filter(f => f.endsWith('.csv')).sort();
  const marStats = [];
  const halfStats = [];

  for (const file of files) {
    const yearMatch = file.match(/(\d{4})\.csv$/);
    if (!yearMatch) continue;
    const year = parseInt(yearMatch[1], 10);
    const isHalf = file.toLowerCase().includes('half');
    const stats = processFile(path.join(folder, file), prefix, year, isHalf);
    if (stats) (isHalf ? halfStats : marStats).push(stats);
  }

  // The year tables are written here, never pasted: src/data/{qt,hb}Data.ts.
  // Each figure is right-aligned to the widest value in its table; marathon
  // times (seconds) to at least five digits.
  const FIELDS = ['finishers', 'avg', 'avgMen', 'avgWomen', 'winnerM', 'winnerW', 'top10M', 'top10W'];
  const fmt = (arr, minTime = 0) => {
    const w = Object.fromEntries(FIELDS.map(f => [f, Math.max(f === 'finishers' ? 0 : minTime, ...arr.map(s => String(s[f]).length))]));
    return arr
      .sort((a, b) => a.year - b.year)
      .map(s => `  { year: ${s.year}, ` + FIELDS.map(f => `${f}: ${String(s[f]).padStart(w[f])}`).join(', ') + ' },')
      .join('\n');
  };

  const varName = config.dataConst;
  const years = marStats.map(s => s.year).sort((a, b) => a - b);
  const ts = `import type { YearStat } from './logsDataExt';\n\n`
    + `export const ${varName.toUpperCase()}_YEARS = [\n  ${years.join(', ')},\n] as const;\n\n`
    + `export const ${varName}Stats: YearStat[] = [\n${fmt(marStats, 5)}\n];\n\n`
    + `export const ${varName}HalfStats: YearStat[] = [\n${fmt(halfStats)}\n];\n`;
  if (!process.env.OUT_DIR) {
    fs.writeFileSync(path.join(root, 'src/data', `${varName}Data.ts`), ts);
    console.log(`\n  → src/data/${varName}Data.ts written`);
  }
}

// Rebuild search index and stats after data update
import { execSync } from 'child_process';
// Not when converting to a scratch folder: the index would be rebuilt in-tree.
if (!process.env.OUT_DIR) execSync('node scripts/build-search-index.mjs', { stdio: 'inherit' });
