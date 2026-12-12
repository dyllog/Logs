import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { normalizeCat } from './normalizeCats.mjs';
import { attachSecondTime, describeSecondTime } from './lib/secondTime.mjs';
import { parseCsvGrid } from './lib/parseCsv.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Sources moved under "Race Files/" when the archive was reorganised; this path
// had not followed, so the converter could not run at all.
const csvDir  = path.join(__dirname, '../Race Files/Auckland Marathon');
// OUT_DIR lets a re-conversion be written to a scratch folder and diffed.
const outDir  = process.env.OUT_DIR ?? path.join(__dirname, '../public/data');

function toSec(t) {
  if (!t) return 0;
  const p = t.split(':').map(Number);
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  return p[0] * 60 + p[1];
}

function titleCase(s) {
  return s.toLowerCase()
    .replace(/(?:^|[\s\-'])\S/g, c => c.toUpperCase())
    .replace(/\bMc(\w)/g, (_, c) => 'Mc' + c.toUpperCase())
    .replace(/\bO'(\w)/g,  (_, c) => "O'" + c.toUpperCase());
}

function parseBib(raw) {
  const n = parseInt(raw.replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

// Convert old-style category codes like "M1834", "F3539" to "M 18-34", "W 35-39"
function parseOldCat(code) {
  if (!code || code.length < 5) return { genderPfx: 'M', ageCat: 'Open' };
  const gChar = code[0].toUpperCase();
  const genderPfx = gChar === 'F' ? 'W' : 'M';
  const digits = code.slice(1).replace(/[^0-9]/g, '');
  if (digits.length >= 4) {
    // The band as published ("M1634" → 16–34), never clamped to 18: decided
    // 11 Dec 2026, see normalizeCats.mjs.
    const start = parseInt(digits.slice(0, 2), 10);
    const end = parseInt(digits.slice(2, 4), 10);
    return { genderPfx, ageCat: `${start}-${end}` };
  }
  return { genderPfx, ageCat: 'Open' };
}

function parseCSV(text) {
  const lines = parseCsvGrid(text);
  if (lines.length < 2) return [];

  // parseCsvGrid returns each line as cells; the header test wants one string.
  const header = lines[0].join(',').toLowerCase();
  const hasNetTime    = header.includes('net time');
  const hasNationality = header.includes('nationality');

  // Team/club affiliation, present only in the 2023–24 Auckland exports and
  // located by name because its index moves between them (a `Run` column sits
  // before it in 2024). Found by header rather than a fixed offset for the same
  // reason net time is guarded above: a wrong index reads a different field.
  const headerCols = lines[0].map(h => h.trim().toLowerCase());
  const iTeam = headerCols.indexOf('team');

  // Column index map based on format
  // Old-with-nettime:  Pos,Name,Bib,Time,NetTime,Cat,CatPos,Gender,GenderPos,...
  // Old-no-nettime:    Pos,Name,Bib,Time,Cat,CatPos,Gender,GenderPos,...
  // New (2021+):       Pos,Name,Bib,Time,Nat,Cat,CatPos,Gender,GenderPos
  // Gun time is the archive's displayed time: finishing positions derive from
  // it, so showing net against gun-ordered positions would let a table
  // contradict itself. Net is captured where the source publishes it — it is
  // real source data, and a display decision should not destroy a field.
  //
  // Index 4 is net time in the old format and nationality in the 2021+ one;
  // the two layouts are mutually exclusive. If a file ever carried both
  // headers the mapping would be ambiguous, so net is skipped rather than
  // guessed — reading the nationality column as a time is the failure mode
  // this guard exists to prevent.
  const iTime    = 3;
  const iNetTime = hasNetTime && !hasNationality ? 4 : -1;
  const iNat    = hasNationality ? 4 : -1;
  const iCat    = hasNationality ? 5 : hasNetTime ? 5 : 4;
  const iGender = hasNationality ? 7 : hasNetTime ? 7 : 6;

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i];
    const posRaw = cols[0]?.trim() ?? '';
    const pos = parseInt(posRaw, 10);

    // Skip DNF, DQ, blank positions, and rows with no valid time
    if (!pos || pos <= 0 || isNaN(pos)) continue;

    const time = cols[iTime]?.trim() ?? '';
    if (!time || !time.includes(':')) continue;

    const sec = toSec(time);
    if (sec <= 0) continue;

    const name = titleCase(cols[1]?.trim() ?? '');
    const bib  = parseBib(cols[2]?.trim() ?? '');
    const nat  = iNat >= 0 ? (cols[iNat]?.trim() ?? '') : '';
    const catRaw = cols[iCat]?.trim() ?? '';
    const genderRaw = cols[iGender]?.trim() ?? '';

    let genderPfx, ageCat;
    if (hasNationality) {
      // New format: gender is "Male"/"Female", cat is "Elite"/"25-29" etc.
      genderPfx = genderRaw === 'Female' ? 'W' : 'M';
      ageCat    = catRaw;
    } else {
      // Old format: cat encodes gender+age like "M1834", "F3539"
      const parsed = parseOldCat(catRaw);
      genderPfx = parsed.genderPfx;
      ageCat    = parsed.ageCat;
      // Fallback: if separate gender col exists ("M"/"F"), use that
      if (genderRaw === 'F') genderPfx = 'W';
      else if (genderRaw === 'M') genderPfx = 'M';
    }

    const cat = normalizeCat(`${genderPfx} ${ageCat}`);

    // The second published time, kept by the shared rule (lib/secondTime.mjs)
    // once the whole file is read: it decides net or gun from the file.
    const netRaw = iNetTime >= 0 ? (cols[iNetTime]?.trim() ?? '') : '';

    // Quoted fields with commas are parsed properly now (parseCsvGrid); the
    // column-count guard stays so a malformed row yields no club, not a wrong one.
    const club = iTeam >= 0 && cols.length === headerCols.length
      ? (cols[iTeam]?.trim() ?? '')
      : '';

    rows.push({
      pos, name, bib, nat, cat, club: club || '—', time, sec,
      _other: netRaw,
    });
  }
  return rows;
}

// Years are discovered from the files on disk, never listed by hand. A
// hardcoded list is how a newly supplied edition gets silently skipped: the
// CSV sits in Race Files while the site keeps showing last year.
const yearsFor = (label) => fs.readdirSync(csvDir)
  .map(f => new RegExp(`^Auckland Marathon - ${label} Results - (\\d{4})\\.csv$`).exec(f))
  .filter(Boolean).map(m => +m[1]).sort((a, b) => a - b);

function fmt(s) {
  const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), ss = s%60;
  return `${h}:${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
}

// A year is converted when it has no results file yet, or when its source CSV
// has changed since it was last converted (a corrected or completed export
// dropped over the old one). The hash of each converted source is kept in
// Race Files/_sources/converted-auckland.json. Files converted before that
// manifest existed are recorded as they stand, not re-converted: they were
// written by an earlier version of this parser and some were corrected since,
// so re-converting them would silently rewrite history. --rebuild forces all.
const REBUILD = process.argv.includes('--rebuild');
const MANIFEST = path.join(__dirname, '../Race Files/_sources/converted-auckland.json');
const manifestExisted = fs.existsSync(MANIFEST);
const manifest = manifestExisted ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');

function processYear(year, csvName, outName) {
  const outFile = path.join(outDir, outName);
  const src = fs.readFileSync(path.join(csvDir, csvName));
  const hash = sha(src);
  const changed = manifestExisted ? manifest[csvName] !== hash : !fs.existsSync(outFile);
  let rows;
  if (REBUILD || !fs.existsSync(outFile) || changed) {
    const rawRows = parseCSV(src.toString('utf8'));
    // The second published time (chip/gun) through the shared rule.
    const second = attachSecondTime(rawRows, toSec);
    const note = describeSecondTime(csvName, second, rawRows.length);
    if (note) console.log(note);
    const seen = new Set();
    rows = second.rows.filter(r => {
      const key = `${r.name}|${r.sec}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    fs.writeFileSync(outFile, JSON.stringify(rows));
    console.log(`  ${year}: converted from ${csvName}`);
  } else {
    rows = JSON.parse(fs.readFileSync(outFile, 'utf8'));
  }
  manifest[csvName] = hash;

  const males   = rows.filter(r => r.cat.startsWith('M')).sort((a, b) => a.sec - b.sec);
  const females = rows.filter(r => r.cat.startsWith('W')).sort((a, b) => a.sec - b.sec);
  const sorted  = [...rows].sort((a, b) => a.sec - b.sec);
  const mean    = xs => (xs.length ? Math.round(xs.reduce((s, r) => s + r.sec, 0) / xs.length) : 0);
  const median  = sorted[Math.floor(sorted.length / 2)]?.sec ?? 0;
  const winnerM = males[0]?.sec ?? 0;
  const winnerW = females[0]?.sec ?? 0;

  const kb = Math.round(fs.statSync(outFile).size / 1024);
  console.log(`  ${year}: ${rows.length} finishers (${males.length}M / ${females.length}W) · median ${fmt(median)} · winner ${fmt(winnerM)} / ${fmt(winnerW)} · ${kb}KB`);

  return {
    year, finishers: rows.length, avg: median, avgMen: mean(males), avgWomen: mean(females),
    winnerM, winnerW, top10M: mean(males.slice(0, 10)), top10W: mean(females.slice(0, 10)),
  };
}

// ── Marathon ──────────────────────────────────────────────────────────────────
console.log('\n── Marathon (42.2 km) ──');
const marathonStats = [];
for (const year of yearsFor('Marathon')) {
  marathonStats.push(processYear(year,
    `Auckland Marathon - Marathon Results - ${year}.csv`,
    `results-${year}.json`
  ));
}

// ── Half marathon ─────────────────────────────────────────────────────────────
console.log('\n── Half Marathon (21.1 km) ──');
const halfStats = [];
for (const year of yearsFor('Half')) {
  halfStats.push(processYear(year,
    `Auckland Marathon - Half Results - ${year}.csv`,
    `results-half-${year}.json`
  ));
}

// ── Stats output ──────────────────────────────────────────────────────────────
// Written, not pasted. These figures used to be copied by hand from this
// script's console output into logsDataExt.ts, so a new edition changed the
// results files but not the year tables, charts or athlete field sizes.
const pad = (n, w) => String(n).padStart(w);
const fmtRow = s =>
  `  { year: ${s.year}, finishers: ${pad(s.finishers, 4)}, avg: ${pad(s.avg, 5)}, avgMen: ${pad(s.avgMen, 5)}, ` +
  `avgWomen: ${pad(s.avgWomen, 5)}, winnerM: ${pad(s.winnerM, 5)}, winnerW: ${pad(s.winnerW, 5)}, ` +
  `top10M: ${pad(s.top10M, 5)}, top10W: ${pad(s.top10W, 5)} },`;

// OUT_DIR is a scratch re-conversion: leave the in-tree data file and manifest alone.
const tsOut = path.join(__dirname, '../src/data/aucklandData.ts');
if (!process.env.OUT_DIR) fs.writeFileSync(tsOut, [
  '// GENERATED by scripts/csvToJson.mjs — do not edit by hand.',
  '// Re-run: node scripts/csvToJson.mjs (also run by `npm run generate`)',
  '',
  "import type { YearStat } from './logsDataExt';",
  '',
  `export const AUCKLAND_MAR_YEARS = [${marathonStats.map(s => s.year).join(', ')}] as const;`,
  '',
  'export const aucklandMarStats: YearStat[] = [',
  ...marathonStats.map(fmtRow),
  '];',
  '',
  `export const AUCKLAND_HALF_YEARS = [${halfStats.map(s => s.year).join(', ')}] as const;`,
  '',
  'export const aucklandHalfStats: YearStat[] = [',
  ...halfStats.map(fmtRow),
  '];',
  '',
].join('\n'));
if (!process.env.OUT_DIR) {
  console.log('\n  → src/data/aucklandData.ts written');
  fs.writeFileSync(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + '\n');
}
