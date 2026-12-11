#!/usr/bin/env node
/**
 * trailToJson.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Config-driven trail results converter. Reads src/data/trailEvents.mjs (the
 * trail event-family config) and converts every course instance's source CSV:
 *
 *   Race Files/{sourceDir}/{year}/{label} Results - {year}.csv
 *     → public/data/results-{familySlug}-{subEventId}-{year}.json
 *
 * plus one per-family stats file for the trail race page (medians, winners,
 * per-course-era records):
 *     → public/data/trail/{familySlug}-stats.json
 *
 * Output rows use the exact road row shape: {pos,name,bib,nat,cat,club,time,sec}.
 *
 * Trail-source hazards handled here (all observed in the Tarawera files):
 *   • Quoted fields with embedded commas AND newlines ("FRANCO, JR BAGUNA";
 *     relay gender cells spanning two physical lines) — real CSV parser below.
 *   • Relay/team rows ('2 Person Relay', '4 person', gender 'Mixed', names
 *     starting TEAM) — excluded: this is an individual-results archive. Official
 *     positions are preserved, so position sequences may have honest gaps.
 *   • 'Solo' category (2012–14 era) — the individual category of the relay era,
 *     mapped to Open.
 *   • DNF / DNS / DQ / withdrawal rows — skipped (no valid position+time).
 *   • Optional Nationality and Run (chip time) columns varying per file —
 *     header-driven column mapping; gun Time is authoritative.
 *
 * LOUD FAILURE: a missing source CSV, an unparseable file, or a file yielding
 * zero finishers aborts the build (exit 1). Unknown category shapes are
 * reported per file so the next Omaha-class surprise shows up here, not in
 * identity-flag archaeology months later.
 *
 * Run from project root:  node scripts/trailToJson.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { normalizeCat } from './normalizeCats.mjs';
import { attachSecondTime, describeSecondTime } from './lib/secondTime.mjs';
import { TRAIL_EVENT_FAMILIES, trailResultsFile } from '../src/data/trailEvents.mjs';
import { readOldGhostPdf } from './lib/oldGhostPdf.mjs';
import { readWuu2kPdf } from './lib/wuu2kPdf.mjs';
import { resultStatus } from './lib/archive.mjs';
import { applyResultStatus } from '../src/lib/resultStatus.mjs';

const PDF_READERS = { oldGhost: readOldGhostPdf, wuu2k: readWuu2kPdf };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, '..');
const RACE_DIR  = path.join(ROOT, 'Race Files');
// OUT_DIR lets a re-conversion be written to a scratch folder and diffed.
const OUT_DIR   = process.env.OUT_DIR ?? path.join(ROOT, 'public', 'data');
const TRAIL_OUT = path.join(OUT_DIR, 'trail');

// ── CSV parsing (quotes, embedded commas, embedded newlines) ─────────────────
function parseCsv(text) {
  const rows = [];
  let field = '', row = [], inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field); field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(f => f.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }
  row.push(field);
  if (row.some(f => f.trim() !== '')) rows.push(row);
  return rows;
}

// Collapse NBSP/tabs/newlines inside a cell to single spaces.
const clean = (s) => String(s ?? '').replace(/[\u00A0\s]+/g, ' ').trim();

// Old Ghost (2020+) publishes the country's name where every other source
// gives the three-letter code the archive uses (ISO 3166 alpha-3, as most
// sources do). A full name maps to exactly one code, so this is a spelling
// change, not a guess. A name not listed here is kept as published.
const COUNTRY_CODES = {
  'new zealand': 'NZL', 'australia': 'AUS', 'united states': 'USA', 'united kingdom': 'GBR',
  'france': 'FRA', 'hong kong': 'HKG', 'switzerland': 'CHE', 'new caledonia': 'NCL',
  'canada': 'CAN', 'belgium': 'BEL', 'netherlands': 'NLD',
};
const natCode = (s) => { const v = clean(s); return COUNTRY_CODES[v.toLowerCase()] ?? v; };

function toSec(t) {
  const p = t.split(':').map(Number);
  if (p.some(isNaN)) return 0;
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  if (p.length === 2) return p[0] * 60 + p[1];
  return 0;
}

function fmtSec(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function titleCase(s) {
  return s.toLowerCase()
    .replace(/(?:^|[\s\-'])\S/g, c => c.toUpperCase())
    .replace(/\bMc(\w)/g, (_, c) => 'Mc' + c.toUpperCase())
    .replace(/\bO'(\w)/g,  (_, c) => "O'" + c.toUpperCase());
}

function parseBib(raw) {
  const n = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

const isRelayRow = (cat, gender, name) =>
  /relay/i.test(cat) || /\bperson\b/i.test(cat) || /^mixed/i.test(gender) || /^team\s/i.test(name);

// Age-band / known category shapes we expect from trail timing exports.
const KNOWN_CAT = /^(solo|elite|open|\d{1,2}\s*[-–]\s*\d{1,3}|\d{1,2}\s*\+|under\s*\d+|u\s*\d+)$/i;

// ── Convert one course instance ──────────────────────────────────────────────
/** Ages behind named categories, per family and year (see convertCourse). */
const NAMED_BANDS = {
  // 2025 on: the organiser's race-info page (Open 18–39, Master 40–49, Vet
  // 50–59, Super Vet 60–69, Legend 70+). 2016–2024 used three groups and no
  // published ages; inferred 11 Dec 2026 from the same runners' 5-year bands
  // in other races that year: every Vet was 40–54 and every Super Vet 55 or
  // over (Race Files/_sources/DATA-SOURCES.md).
  'old-ghost-ultra': year => year >= 2025
    ? { 'Open': '18–39', 'Masters': '40–49', 'Veteran': '50–59', 'Super Veteran': '60–69', 'Legend': '70+' }
    : { 'Open': '18–39', 'Vet': '40–54', 'Super Vet': '55+' },
  'kepler-challenge': () => ({ 'Veteran': '40–49', 'Classic': '50–59', 'Legend': '60+' }),
};

/**
 * Close each "N+" band below the next "N+" in one file. By gender: Crater Rim
 * tops out at W 55+ but M 60+. `pooled` takes the thresholds from both
 * genders, for a race whose groups are defined for both (Kepler: a year with
 * no woman in "Legend 60+" still has the group, so W 50+ is 50–59).
 */
function closeNestedBands(rows, pooled = false) {
  const band = r => r.cat.match(/^([MW]) (\d+)\+$/);
  for (const g of pooled ? [null] : ['M', 'W']) {
    const mine = rows.filter(r => { const m = band(r); return m && (g === null || m[1] === g); });
    const opens = [...new Set(mine.map(r => Number(band(r)[2])))].sort((a, b) => a - b);
    for (let i = 0; i < opens.length - 1; i++) {
      for (const r of mine) {
        const m = band(r);
        if (m && Number(m[2]) === opens[i]) r.cat = `${m[1]} ${opens[i]}–${opens[i + 1] - 1}`;
      }
    }
  }
}

function convertCourse(family, edition, ci) {
  // A course instance may name its own file (relative to the family folder)
  // when the published file does not follow the naming convention: Kepler's
  // "Challenge Results - 2021 2022.csv", or the combined all-years exports
  // (one file for many editions, narrowed to this one by `sourceDate`).
  const srcFile = ci.sourceFile
    ? path.join(RACE_DIR, family.sourceDir, ci.sourceFile)
    : path.join(RACE_DIR, family.sourceDir, String(edition.year), `${ci.label} Results - ${edition.year}.csv`);
  if (!fs.existsSync(srcFile)) {
    console.error(`❌  Missing source CSV for ${family.familySlug}/${ci.subEventId}/${edition.year}: ${srcFile}`);
    process.exit(1);
  }

  // A PDF source names its reader; the reader returns the table a CSV would.
  let table;
  if (ci.pdfReader) {
    const reader = PDF_READERS[ci.pdfReader];
    if (!reader) { console.error(`❌  Unknown pdfReader "${ci.pdfReader}" for ${srcFile}`); process.exit(1); }
    table = reader(srcFile, ci);
  } else {
    table = parseCsv(fs.readFileSync(srcFile, 'utf8'));
  }
  if (table.length < 2) {
    console.error(`❌  ${path.basename(srcFile)}: no data rows parsed`);
    process.exit(1);
  }

  // Header names, with the aliases of the combined all-years exports
  // (Kepler: FirstName* · LastName* · Gender* · BibNo · Overall / Result Overall · Date).
  const header = table[0].map(h => clean(h).toLowerCase().replace(/\*$/, ''));
  const col = (...names) => { for (const n of names) { const i = header.indexOf(n); if (i >= 0) return i; } return -1; };
  const iPos = col('position', 'overall', 'result overall'), iBib = col('bib', 'bibno'), iTime = col('time');
  const iName = col('name'), iFirst = col('firstname'), iLast = col('lastname');
  const iNat = col('nationality');            // -1 when absent (pre-2016 / 2017–20 files)
  const iGender = col('gender'), iDate = col('date');
  const iRun = col('run');                    // chip time, where published (Ring of Fire 2019)
  // `ignoreCategory`: the file's Category column is not an age category (the
  // combined Kepler export puts the race name there) — everyone is Open.
  const iCat = ci.ignoreCategory ? -1 : col('category');
  if (ci.sourceDate && iDate < 0) {
    console.error(`❌  ${path.basename(srcFile)}: sourceDate given but the file has no Date column`);
    process.exit(1);
  }
  if (iPos < 0 || (iName < 0 && (iFirst < 0 || iLast < 0)) || iTime < 0 || (iCat < 0 && !ci.ignoreCategory) || iGender < 0) {
    console.error(`❌  ${path.basename(srcFile)}: unrecognised header: ${table[0].join(',')}`);
    process.exit(1);
  }

  const rows = [];
  const unknownCats = new Map();
  let relayExcluded = 0, walkersExcluded = 0, nonFinishers = 0, noGender = 0;

  let dateRows = 0;
  for (let i = 1; i < table.length; i++) {
    const cells = table[i];
    if (ci.sourceDate) {
      if (clean(cells[iDate]) !== ci.sourceDate) continue;
      dateRows++;
    }
    // "T41": a tie, sharing 41st (Old Ghost 2018–19).
    const posRaw = clean(cells[iPos]).replace(/^T(?=\d+$)/, '');
    const pos = parseInt(posRaw, 10);
    if (!pos || pos <= 0 || isNaN(pos) || !/^\d+$/.test(posRaw)) { nonFinishers++; continue; }

    // Tenths of a second (Old Ghost 2018–19: "07:00:31.6") are truncated, as on road (decided 11 Dec 2026: not shown).
    const time = clean(cells[iTime]).replace(/(:\d\d)\.\d+$/, '$1');
    if (!time.includes(':')) { nonFinishers++; continue; }
    const sec = toSec(time);
    if (sec <= 0) { nonFinishers++; continue; }

    const rawName = iName >= 0 ? clean(cells[iName]) : clean(`${cells[iFirst] ?? ''} ${cells[iLast] ?? ''}`);
    // Category spellings reduced to the band: "Run Male 18-39" (Motatapu 2016),
    // "40-49yrs" (2017–18); a category that only names the gender is Open.
    const catRaw  = (iCat >= 0 ? clean(cells[iCat]) : '')
      .replace(/^(?:run\s+)?(?:male|female)\s+/i, '').replace(/\s*(?:yrs|years)$/i, '').replace(/\s+plus$/i, '+').replace(/^(?:male|female|all ages)$/i, '')
      // Named categories carry the gender as a word ("Open Female", "Veteran Men"); the row's gender says it.
      .replace(/\s+(?:male|female|men|women)$/i, '')
      // "-": no category given (WUU2K).
      .replace(/^-$/, '');
    const gender  = clean(cells[iGender]);
    if (isRelayRow(catRaw, gender, rawName)) { relayExcluded++; continue; }
    // Walkers ranked among the runners (Motatapu's "Walker" / "Walk" category):
    // a different discipline, excluded as on road. Published places are kept.
    if (/^walk(er)?s?$/i.test(catRaw)) { walkersExcluded++; continue; }

    const genderPfx = /^(female|f$)/i.test(gender) ? 'W' : /^(male|m$)/i.test(gender) ? 'M' : '?';
    // No gender given (blank or "-"; WUU2K 2021): kept on the leaderboard with
    // category "—", as on road. No gender is invented.
    // "Not disclosed" (Crater Rim 2026, with a counter: "Not disclosed (1)") is the same.
    if (genderPfx === '?' && (/^-?$/.test(gender) || /^not disclosed\b/i.test(gender))) {
      noGender++;
      rows.push({
        pos, name: titleCase(rawName), bib: parseBib(cells[iBib] ?? ''),
        nat: iNat >= 0 ? natCode(cells[iNat]) : '', cat: '—', club: '—', time, sec,
      });
      continue;
    }
    if (genderPfx === '?') { unknownCats.set(`gender:${gender}`, (unknownCats.get(`gender:${gender}`) ?? 0) + 1); continue; }

    // Trail category vocabulary: 'Solo' is the relay-era individual category
    // (no age data → Open); everything else should be an age band.
    let ageCat;
    // "Unknown" (Race Tekapo 2026, one row) says no category was given.
    if (/^(solo|unknown)$/i.test(catRaw) || catRaw === '') ageCat = 'Open';
    else if (KNOWN_CAT.test(catRaw)) ageCat = catRaw;
    // Named categories with no ages printed (Old Ghost: Open / Vet / Super Vet;
    // from 2025 Open / Masters / Veteran / Super Veteran). Kept by name: the
    // ages behind them are not in the files, so no band is invented.
    else if (/^(vet|veteran|super ?vet|super ?veteran|sveteran|masters?)$/i.test(catRaw)) {
      ageCat = titleCase(catRaw.replace(/^sveteran$/i, 'super veteran'));
    }
    // Named open-ended bands (Kepler: "Veteran 40+", "Veteran 50+", "Legend 60+").
    else if (/^(veteran|legend|master|masters)\s+\d{2}\s*\+$/i.test(catRaw)) ageCat = catRaw.replace(/^\D+/, '').replace(/\s+/g, '');
    // "Over 50", "Over 60" (Kepler 2026): the open-ended band.
    else if (/^over\s+\d{2}$/i.test(catRaw)) ageCat = catRaw.replace(/^over\s+/i, '') + '+';
    // Any other named band that prints its ages (WUU2K: "Open 18-39",
    // "Vet 40-59", "Almost Golden 50-59", "Super Duper Vets 70+"): the band.
    else if (/^[a-z][a-z ]*?\s+(\d{1,2}\s*[-–]\s*\d{1,3}|\d{2}\s*\+)$/i.test(catRaw)) ageCat = catRaw.replace(/^[a-z ]+?\s+(?=\d)/i, '').replace(/\s+/g, '');
    else {
      unknownCats.set(catRaw, (unknownCats.get(catRaw) ?? 0) + 1);
      ageCat = 'Open'; // don't invent a band from junk — surface it in the report
    }

    rows.push({
      pos,
      name: titleCase(rawName),
      bib: parseBib(cells[iBib] ?? ''),
      nat: iNat >= 0 ? natCode(cells[iNat]) : '',
      cat: normalizeCat(`${genderPfx} ${ageCat}`),
      club: '—',
      time,
      sec,
      ...(iRun >= 0 ? { _run: clean(cells[iRun]).replace(/(:\d\d)\.\d+$/, '$1') } : {}),
    });
  }

  // Day-rollover repair: some ultra exports store elapsed time modulo 24 h
  // (2026 TMiler: pos 1 "16:25:52", pos 150 "07:24:16" — really 31:24:16).
  // Position is finish order, so gun times must be non-decreasing; a backwards
  // jump of more than 12 h marks a crossed day boundary. Loud in the report.
  let rolloverFixed = 0;
  {
    let dayOffset = 0, prevSec = 0;
    for (const r of rows) {
      while (r.sec + dayOffset < prevSec - 12 * 3600) dayOffset += 86400;
      if (dayOffset > 0) {
        r.sec += dayOffset;
        r.time = fmtSec(r.sec);
        rolloverFixed++;
      }
      prevSec = r.sec;
    }
  }

  // Inversion check (report only). After the rollover repair, positions should
  // follow time. Over 1% of pairs going backwards means the file is ranked on
  // something else (net time, a different course, mixed events) and needs a
  // look at the source; nothing is changed here, since no rule settles it.
  let inversions = 0;
  {
    const byPos = [...rows].sort((a, b) => a.pos - b.pos);
    for (let i = 1; i < byPos.length; i++) if (byPos[i].sec < byPos[i - 1].sec) inversions++;
  }
  let invRate = rows.length ? inversions / rows.length : 0;

  // Leaderboard rule, as in qtHbToJson: where positions follow `Run` and not
  // `Time`, store `Run` and keep the published `Time` alongside. A row with no
  // usable `Run` keeps `Time`. Applies to Ring of Fire 2019 (72K: 20 inversions
  // on Time, 0 on Run; 50K: 6 and 0). There `Run` is the slower of the two on
  // every row, so it is the gun time and `Time` is kept as netTime/netSec;
  // where `Run` is the faster (Queenstown 2023) `Time` is kept as gunTime/gunSec.
  let rankedOnRun = false;
  if (invRate > 0.01 && iRun >= 0) {
    const runSec = r => { const v = r._run && r._run.includes(':') ? toSec(r._run) : 0; return v >= 60 ? v : null; };
    const byPos = [...rows].sort((a, b) => a.pos - b.pos);
    let runInv = 0;
    for (let i = 1; i < byPos.length; i++) if ((runSec(byPos[i]) ?? byPos[i].sec) < (runSec(byPos[i - 1]) ?? byPos[i - 1].sec)) runInv++;
    if (runInv <= rows.length * 0.01) {
      const withRun = rows.filter(r => runSec(r) !== null);
      const timeIsNet = withRun.filter(r => r.sec <= runSec(r)).length > withRun.length / 2;
      for (const r of rows) {
        const v = runSec(r);
        if (v === null) continue;
        const kept = timeIsNet ? { netTime: r.time, netSec: r.sec } : { gunTime: r.time, gunSec: r.sec };
        r.time = r._run; r.sec = v;
        delete r._run;
        Object.assign(r, kept);
      }
      rankedOnRun = true;
      inversions = runInv;
      invRate = runInv / rows.length;
    }
  }
  // Positions follow `Time`: `Run`, where published, is kept as the second
  // time by the shared rule (scripts/lib/secondTime.mjs).
  if (!rankedOnRun) {
    const second = attachSecondTime(rows.map(({ _run, ...r }) => ({ ...r, _other: _run ?? '' })), toSec);
    const note = describeSecondTime('Run', second, rows.length);
    if (note) console.log(note);
    rows.splice(0, rows.length, ...second.rows);
  }
  for (const r of rows) delete r._run;

  // Named categories to the ages the organiser defines (Dylan, 11 Dec 2026).
  // Old Ghost from 2025 (Open / Masters / Veteran / Super Veteran / Legend);
  // its 2016–2024 scheme (Open / Vet / Super Vet) is not the same and stays
  // by name until its ages are known. Kepler: "Veteran" is the 40–49 group.
  const named = NAMED_BANDS[family.familySlug]?.(edition.year);
  if (named) {
    for (const r of rows) {
      const m = r.cat.match(/^([MW]) (.+)$/);
      if (m && named[m[2]]) r.cat = `${m[1]} ${named[m[2]]}`;
    }
  }
  // Open-ended bands one above another in the same race ("40+" beside "50+",
  // Kepler): a runner sits in one category, so the lower band ends where the
  // next begins (40+ → 40–49). The top band stays open.
  closeNestedBands(rows, family.familySlug === 'kepler-challenge');

  // Same dedupe rule as the road converters.
  const seen = new Set();
  const deduped = rows.filter(r => {
    const key = `${r.name}|${r.sec}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (ci.sourceDate && dateRows === 0) {
    console.error(`❌  ${path.basename(srcFile)}: no rows dated ${ci.sourceDate}`);
    process.exit(1);
  }
  if (deduped.length === 0) {
    console.error(`❌  ${path.basename(srcFile)}: 0 finishers after filtering — inspect the file`);
    process.exit(1);
  }

  const outName = trailResultsFile(family.familySlug, ci.subEventId, edition.year);
  fs.writeFileSync(path.join(OUT_DIR, outName), JSON.stringify(deduped));

  // Stats are figures the page shows, so they read the rows as the site does:
  // through the corrections layer (corrected values, withheld names, rows
  // that are not results dropped). An unverified result counts in the field
  // and the median but cannot be a winner. The file above stays as published.
  const shown   = applyResultStatus(deduped, resultStatus()[outName]);
  const eligible = shown.filter(r => !r.unverified);
  const males   = eligible.filter(r => String(r.cat ?? '').startsWith('M'));
  const females = eligible.filter(r => String(r.cat ?? '').startsWith('W'));
  const bySec   = [...shown].sort((a, b) => a.sec - b.sec);
  const firstM  = [...males].sort((a, b) => a.sec - b.sec)[0] ?? null;
  const firstW  = [...females].sort((a, b) => a.sec - b.sec)[0] ?? null;
  const median  = bySec[Math.floor(bySec.length / 2)]?.sec ?? 0;

  const flags = [
    nonFinishers ? `${nonFinishers} non-finishers excluded (no place or no time)` : '',
    relayExcluded ? `${relayExcluded} relay/team rows excluded` : '',
    walkersExcluded ? `${walkersExcluded} walkers excluded` : '',
    noGender ? `${noGender} with no gender (kept, category —)` : '',
    rolloverFixed ? `⚠️ 24h day-rollover repaired on ${rolloverFixed} times` : '',
    rankedOnRun ? `⚠️ ranked on Run (positions follow it, not Time); Time kept as gunTime` : '',
    invRate > 0.01 ? `⚠️ positions do not follow time: ${inversions} inversions (${(invRate * 100).toFixed(1)}%), left as published` : '',
    unknownCats.size ? `⚠️ unknown cats: ${[...unknownCats].map(([c, n]) => `"${c}"×${n}`).join(', ')}` : '',
  ].filter(Boolean).join(' · ');

  console.log(`  ${String(edition.year)} ${ci.label.padEnd(14)} ${String(shown.length).padStart(5)} finishers (${males.length}M/${females.length}W) · median ${fmtSec(median)}${flags ? ' · ' + flags : ''}`);

  return {
    year: edition.year,
    finishers: shown.length,
    medianSec: median,
    winnerM: firstM ? { name: firstM.name, sec: firstM.sec, time: firstM.time } : null,
    winnerW: firstW ? { name: firstW.name, sec: firstW.sec, time: firstW.time } : null,
  };
}

// ── Per-course-era records ───────────────────────────────────────────────────
// Consecutive course years grouped by distanceKm. Contingency years stay in
// their era's timeline but are EXCLUDED from record computation — a record on
// a contingency route is not a course record.
function buildEras(family, subEventId, yearStats) {
  const courses = [];
  for (const ed of family.editions) {
    const ci = ed.courses.find(c => c.subEventId === subEventId);
    if (ci) courses.push({ year: ed.year, ci });
  }
  const eras = [];
  let cur = null;
  for (const { year, ci } of courses) {
    if (!cur || cur.distanceKm !== ci.distanceKm) {
      cur = { distanceKm: ci.distanceKm, from: year, to: year, years: [], excluded: [] };
      eras.push(cur);
    }
    cur.to = year;
    (ci.contingency ? cur.excluded : cur.years).push(year);
  }

  const best = (years, side) => {
    let rec = null;
    for (const y of years) {
      const s = yearStats.find(st => st.year === y);
      const w = s?.[side];
      if (w && (!rec || w.sec < rec.sec)) rec = { ...w, year: y };
    }
    return rec;
  };

  for (const era of eras) {
    // Records come from eligible (non-contingency) years only.
    era.recordM = best(era.years, 'winnerM');
    era.recordW = best(era.years, 'winnerW');
    // Fastest INCLUDING contingency years — needed because an era can consist
    // entirely of contingency courses (Tarawera's 2014 cyclone sub-events), in
    // which case no record exists but the day's fastest is still real.
    const every = [...era.years, ...era.excluded];
    era.fastestM = best(every, 'winnerM');
    era.fastestW = best(every, 'winnerW');
    era.contingencyOnly = era.years.length === 0;
  }

  const allYears = courses.map(c => c.year);
  const allTime = {
    recordM: best(allYears, 'winnerM'),
    recordW: best(allYears, 'winnerW'),
    // Only meaningful when the sub-event genuinely ran more than one course;
    // per-era contingency exclusions are reported on the era itself.
    crossCourse: eras.length > 1,
  };
  return { eras, allTime };
}

// ── Main ─────────────────────────────────────────────────────────────────────
fs.mkdirSync(TRAIL_OUT, { recursive: true });

for (const family of TRAIL_EVENT_FAMILIES) {
  console.log(`\n── ${family.name} (${family.familySlug}) ──`);
  const subStats = {};
  for (const edition of family.editions) {
    for (const ci of edition.courses) {
      const stat = convertCourse(family, edition, ci);
      (subStats[ci.subEventId] ??= []).push(stat);
    }
  }

  const statsOut = { familySlug: family.familySlug, generatedAt: new Date().toISOString(), subEvents: {} };
  for (const sub of family.subEvents) {
    const years = subStats[sub.id] ?? [];
    if (!years.length) {
      console.warn(`⚠️  Sub-event "${sub.id}" has no course instances — check the config`);
      continue;
    }
    const { eras, allTime } = buildEras(family, sub.id, years);
    statsOut.subEvents[sub.id] = { years, eras, allTime };
  }
  const statsFile = path.join(TRAIL_OUT, `${family.familySlug}-stats.json`);
  fs.writeFileSync(statsFile, JSON.stringify(statsOut));

  const total = Object.values(subStats).flat().reduce((s, y) => s + y.finishers, 0);
  console.log(`  → ${Object.values(subStats).flat().length} course instances, ${total.toLocaleString()} finisher rows · stats → ${path.relative(ROOT, statsFile)}`);
}

console.log('\n✅  Trail conversion complete.\n');
