#!/usr/bin/env node
/**
 * auditArchive.mjs — the archive quality check.
 * ─────────────────────────────────────────────────────────────────────────────
 * One read-only pass over what the site actually publishes: every
 * public/data/results-*.json (whichever converter produced it), the athlete
 * profile shards, the race insights and the per-race stat modules. Converters
 * keep their own early warnings; this is the archive-wide check that runs on
 * the output, so a family converted by an older script is held to the same
 * rules as one converted yesterday.
 *
 * Every finding carries a stable CHECK id and a TARGET (a recordId for one
 * result, a filename, an edition "raceSlug:distId:year", or an athlete slug).
 *
 *   EXCEPTIONS  src/data/auditExceptions.json explains a finding that has been
 *               looked at and accepted, with a reason and a source. An
 *               exception that no longer matches anything is reported, so the
 *               file cannot rot. (Decisions about one RESULT, such as verifying
 *               a doubtful time, go in src/data/resultCorrections.json.)
 *
 *   STATUS      Rows are checked as the site shows them: with the status layer
 *               of src/lib/resultStatus.mjs applied (corrections from
 *               src/data/resultCorrections.json, built into resultStatus.json
 *               by buildResultStatus.mjs). A finding the layer already deals
 *               with is HANDLED, not open: an email or placeholder name that is
 *               withheld AND redacted from the published results file (the
 *               public projection, scripts/lib/publicData.mjs; hiding it on
 *               screen is not enough), or a doubtful result verified by a
 *               correction. A withheld name is never printed.
 *
 *   UNVERIFIED  Findings from checks marked `doubtful` (a time faster than the
 *               world best, an age grade over 100%) are results that need
 *               verifying. Until then the site shows them but keeps them out of
 *               records and PBs; `record.unverified` and `pb.unverified` check
 *               that it does. They are listed in the output.
 *
 *   BASELINE    scripts/auditBaseline.json holds the count per check. With
 *               --strict the run fails when any count rises above it, so known
 *               problems are tolerated but new ones are not, and the counts can
 *               only go down. --write-baseline records the current counts.
 *
 * Output: a console summary and archive-audit.json (gitignored) with every
 * finding and the unverified list.
 *
 *   node scripts/auditArchive.mjs                   report only (exit 0)
 *   node scripts/auditArchive.mjs --strict          fail on any count above baseline
 *                                                   (the last step of `npm run generate`, so it gates the build)
 *   node scripts/auditArchive.mjs --write-baseline  record current counts
 *   node scripts/auditArchive.mjs --check name.email   list every finding of one check
 *
 * Runs at the end of `npm run generate` (report only), after the canon, the
 * cluster flagger and the race insights it reads.
 */

import fs from 'fs';
import path from 'path';
import {
  ROOT, DATA_DIR, resultFiles, fileMeta, recordId, toSec,
  isKnownCatShape, genderOf, isBadBand, mojibakeIn,
  hms, ageGrade, WMA_DISTS, doubtfulChecks, readPublished, resultStatus,
} from './lib/archive.mjs';
import { isEmailName, isPlaceholderName, rowKeys, applyEntry, publicRows } from '../src/lib/resultStatus.mjs';
import { ROAD_EVENTS } from '../src/data/roadEvents.mjs';

const ARGS = process.argv.slice(2);
const STRICT = ARGS.includes('--strict');
const WRITE_BASELINE = ARGS.includes('--write-baseline');
const ONLY = ARGS.includes('--check') ? ARGS[ARGS.indexOf('--check') + 1] : null;

const EXCEPTIONS_PATH = path.join(ROOT, 'src', 'data', 'auditExceptions.json');
const BASELINE_PATH = path.join(ROOT, 'scripts', 'auditBaseline.json');
const OUT_PATH = path.join(ROOT, 'archive-audit.json');
const ATHLETES_DIR = path.join(DATA_DIR, 'athletes');
const INSIGHTS_DIR = path.join(DATA_DIR, 'race-insights');

// ─── The checks ──────────────────────────────────────────────────────────────
// severity: error = wrong or private data on the site; fix or explain before
// launch. warn = probably wrong, needs a look. info = counted so the figure is
// visible, not a defect by itself. doubtful = the result needs verifying before
// it may stand as a record or PB (decision 2, 9 Dec 2026).
const CHECKS = {
  // Rows
  'row.no-time':            { severity: 'error', title: 'Result without a finish time (sec ≤ 0)' },
  'row.time-sec-mismatch':  { severity: 'error', title: 'Displayed time disagrees with the seconds used for sorting and PBs' },
  'row.no-position':        { severity: 'error', title: 'Result without a finishing position' },
  'row.category-shape':     { severity: 'warn',  title: 'Category in a format the pipeline cannot parse' },
  'row.bad-age-band':       { severity: 'warn',  title: 'Age band that fails sanity (inverted, zero-width, implausible)' },
  // (row.gender-inferred, retired 9 Dec 2026: it read a blank source CATEGORY
  // as a missing gender, and 90 of its 110 hits had a published Gender column.
  // The real cases, a source gender of "---" or "X" stored as male, are
  // corrected in src/data/resultCorrections.json. It returns once converters
  // keep the source gender: see docs/archive-work-tally.md.)
  'row.gender-unknown':     { severity: 'info',  title: 'Gender not recorded (stored as unknown)' },
  'row.nationality-malformed': { severity: 'warn', title: 'Nationality that is not a three-letter code' },
  // Names
  'name.email':             { severity: 'error', title: 'Email address published as a name (privacy)' },
  'name.placeholder':       { severity: 'error', title: 'Placeholder for an unnamed finisher (N.N., Unknown, Competitor …)' },
  'name.mojibake':          { severity: 'error', title: 'Name mis-decoded before it reached the archive' },
  'name.lost-char':         { severity: 'warn',  title: 'Name with a "?" where the source lost a character (apostrophe, accent, macron)' },
  'name.annotation':        { severity: 'warn',  title: 'Name carries an annotation (pacer, distance, birth year …)' },
  'name.digits':            { severity: 'warn',  title: 'Name contains digits (bib, age or typo glued on)' },
  'name.single-word':       { severity: 'info',  title: 'Name published as a single word' },
  // Files
  'file.not-in-position-order': { severity: 'error', title: 'Results file not stored in position order (gender places are counted from row order)' },
  'file.order-inversions':  { severity: 'error', title: 'Positions do not follow the stored times (>5% inversions): the leaderboard was ranked on a different time' },
  'file.duplicate-position': { severity: 'warn', title: 'Two different times share one position' },
  'file.position-gap':      { severity: 'info',  title: 'Highest position well above the number of rows (walkers/DNFs removed, or rows lost)' },
  // Editions and series (road)
  'edition.bib-shared':     { severity: 'warn',  title: 'One bib in two distances of one edition (wrong distance, or a double)' },
  'edition.winner-implausible': { severity: 'error', title: 'Winning time outside the plausible range for the distance' },
  'series.field-size-outlier': { severity: 'warn', title: 'Field size far from the series median (incomplete or double-counted file?)' },
  // Plausibility of one result (road; WMA distances)
  'result.faster-than-world-best': { severity: 'error', doubtful: true, title: 'Faster than the world best for the distance' },
  'result.age-grade-over-100': { severity: 'error', doubtful: true, title: 'Age grade above 100% (beats the age-group world standard)' },
  'result.age-grade-very-low': { severity: 'warn', title: 'Age grade below 15% (walker in a run field, or wrong distance?)' },
  // What doubtful results reach
  'record.unverified':      { severity: 'error', title: 'Unverified result shown as a course record, masters mark or top performance' },
  'pb.unverified':          { severity: 'error', title: 'Unverified result counted as an athlete PB' },
  // Identity (profile shards)
  'identity.placeholder-profile': { severity: 'error', title: 'Athlete profile built from placeholder or email names' },
  'identity.same-edition-twice': { severity: 'warn', title: 'Profile with two finishes in one race edition (certainly two people)' },
  'identity.multi-person':  { severity: 'info',  title: 'Profile flagged as possibly combining several people (Tier 1)' },
  // Hand-kept figures
  'stats.drift':            { severity: 'warn',  title: 'Per-race stat module disagrees with the results files' },
  // The exceptions file itself
  'exceptions.stale':       { severity: 'warn',  title: 'Exception that matches no current finding' },
  'exceptions.unknown-check': { severity: 'error', title: 'Exception names a check that does not exist' },
};

const findings = [];
function flag(check, target, detail, file = '', handled = '') {
  if (!CHECKS[check]) throw new Error(`unknown check ${check}`);
  findings.push({ check, target, detail, ...(file ? { file } : {}), ...(handled ? { handled } : {}) });
}

// ─── Name patterns ───────────────────────────────────────────────────────────
// Email and placeholder rules are shared with the status layer
// (src/lib/resultStatus.mjs), which withholds those names on the site.
const ANNOTATION = /[()]|\bpacer\b/i;

/** The single most serious name finding for a row, or null. */
function nameCheck(name) {
  const n = String(name ?? '').trim();
  if (!n) return null;
  if (isEmailName(n)) return ['name.email', n];
  if (isPlaceholderName(n)) return ['name.placeholder', n];
  const moj = mojibakeIn(n);
  if (moj) return ['name.mojibake', `${n} — ${moj}`];
  // The publisher's export replaced a character it could not encode with "?"
  // ("O?neill", "Zo? Wood"). Only a sourced setName can restore it.
  if (n.includes('?')) return ['name.lost-char', n];
  if (ANNOTATION.test(n)) return ['name.annotation', n];
  if (/\d/.test(n)) return ['name.digits', n];
  if (!/\s/.test(n)) return ['name.single-word', n];
  return null;
}

// Age grading and the doubtful-result rules live in scripts/lib/archive.mjs,
// shared with buildResultStatus.mjs.

// Winning-time envelope per distId, in seconds. Wide on purpose: a check for
// the absurd (a 17-minute marathon), not a judgement on how fast a race is.
const WINNER_BOUNDS = {
  mar: [2 * 3600, 5 * 3600], half: [58 * 60, 2.5 * 3600], '12k': [30 * 60, 90 * 60],
  quarter: [28 * 60, 80 * 60], '10k': [26 * 60, 75 * 60], '5k': [12 * 60, 40 * 60],
};

// ─── 1. Every results file ───────────────────────────────────────────────────
const doubtfulKeys = new Map();          // "label|year|sec" → recordId, for PB matching
const doubtfulByInsight = new Map();     // "fileKey|year|sec|cat" → recordId, for records
const editions = new Map();              // road "raceSlug:year" → [{distId, file, rows}]
const rowsByKeyYear = new Map();         // "key|year" → rows (for stat drift)
let filesRead = 0, rowsRead = 0;

for (const file of resultFiles()) {
  const meta = fileMeta(file);
  if (!meta) continue;                   // unregistered: auditRaceRegistry.mjs fails the build on these
  const published = readPublished(file);
  if (!Array.isArray(published) || !published.length) continue;
  // Checked as the site shows them: each published row with its status entry
  // (keys from rowKeys, so exact ties keep their own status), minus rows a
  // correction removed as "not a result".
  const statuses = resultStatus()[file] ?? {};
  const keys = rowKeys(published);
  // `proj` is the row as the production build publishes it (publicRows, the
  // publication boundary in scripts/lib/publicData.mjs).
  const projected = publicRows(published, statuses);
  const layered = published.map((p, i) => ({ pub: p, proj: projected[i], st: statuses[keys[i]] ?? {}, r: applyEntry(p, statuses[keys[i]]) }))
    .filter(x => x.r);
  const rows = layered.map(x => x.r);
  filesRead++; rowsRead += rows.length;
  rowsByKeyYear.set(`${meta.key}|${meta.year}`, rows);
  const ridOf = (r) => recordId({ raceSlug: meta.raceSlug, year: meta.year, distId: meta.distId, pos: r.pos, sec: r.sec });
  const gradable = !meta.trail && WMA_DISTS.has(meta.distId);

  for (const { pub, proj, st, r } of layered) {
    const rid = ridOf(pub);
    const g = genderOf(r.cat);

    if (!(r.sec > 0)) flag('row.no-time', rid, `${r.name}: time "${r.time}", category "${r.cat}"`, file);
    else {
      const t = toSec(r.time);
      if (t == null || Math.abs(t - r.sec) > 1) flag('row.time-sec-mismatch', rid, `${r.name}: "${r.time}" vs ${r.sec}s`, file);
    }
    if (!(r.pos > 0)) flag('row.no-position', rid, `${r.name}`, file);
    if (!isKnownCatShape(r.cat)) flag('row.category-shape', rid, `"${r.cat}"`, file);
    else if (isBadBand(r.cat)) flag('row.bad-age-band', rid, `"${r.cat}"`, file);
    if (!g) flag('row.gender-unknown', rid, `"${r.cat}"`, file);
    const nat = String(r.nat ?? '').trim();
    if (nat && nat !== '—' && nat !== '-' && !/^[A-Z]{3}$/.test(nat)) flag('row.nationality-malformed', rid, `"${nat}"`, file);

    // A withheld name is judged on what was published. Hiding it on screen is
    // not enough: the finding is handled only when the public projection of
    // the results file no longer carries it (docs/public-data-privacy.md;
    // scripts/verifyPublicBuild.mjs checks the built files themselves). The
    // published value is never printed: it is restricted.
    const nc = nameCheck(r.withheld ? pub.name : r.name);
    if (nc) {
      const redacted = proj.withheld === true && proj.name !== pub.name;
      if (r.withheld || nc[0] === 'name.email') {
        flag(nc[0], rid, `(${nc[0] === 'name.email' ? 'email address' : 'withheld name'}) → "${proj.name}"`, file,
          redacted ? 'name withheld and redacted before publication' : '');
      } else {
        flag(nc[0], rid, nc[1], file);
      }
    }

    if (gradable && r.sec > 0) {
      const doubts = doubtfulChecks(r, meta, rows.length);
      for (const d of doubts) flag(d.check, rid, d.detail, file, st.verified ? 'verified' : '');
      if (doubts.length && !st.verified) {
        doubtfulKeys.set(`${meta.label}|${meta.year}|${r.sec}`, rid);
        doubtfulByInsight.set(`${meta.key}|${meta.year}|${r.sec}|${r.cat}`, rid);
      }
      const grade = ageGrade(r.sec, r.cat, meta.distId);
      if (grade != null && grade < 15) {
        flag('result.age-grade-very-low', rid, `${r.name} ${hms(r.sec)} ${r.cat} grades ${grade.toFixed(1)}%`, file);
      }
    }
  }

  // ── File-level order ──
  const posSeq = rows.map(r => r.pos);
  if (posSeq.some((p, i) => i && p < posSeq[i - 1])) flag('file.not-in-position-order', file, 'rows are not sorted by position', file);
  const byPos = rows.filter(r => r.pos > 0 && r.sec > 0).sort((a, b) => a.pos - b.pos);
  let inv = 0;
  for (let i = 1; i < byPos.length; i++) if (byPos[i].sec < byPos[i - 1].sec) inv++;
  if (inv > rows.length * 0.05) {
    flag('file.order-inversions', file, `${inv}/${rows.length} rows (${(100 * inv / rows.length).toFixed(1)}%) are faster than the runner placed ahead of them`, file);
  }
  const atPos = new Map();
  for (const r of rows) { if (!atPos.has(r.pos)) atPos.set(r.pos, []); atPos.get(r.pos).push(r); }
  const clashes = [...atPos].filter(([p, rs]) => p > 0 && rs.length > 1 && !rs.every(x => x.sec === rs[0].sec));
  if (clashes.length) {
    flag('file.duplicate-position', file, `${clashes.length} position(s), e.g. ${clashes.slice(0, 3).map(([p, rs]) => `p${p}: ${rs.map(x => x.time).join(' / ')}`).join('; ')}`, file);
  }
  const maxPos = Math.max(...rows.map(r => r.pos || 0));
  const gap = maxPos - rows.length;
  if (gap > Math.max(3, rows.length * 0.02)) flag('file.position-gap', file, `highest position ${maxPos}, ${rows.length} rows (${gap} missing)`, file);

  if (!meta.trail) {
    const ek = `${meta.raceSlug}:${meta.year}`;
    if (!editions.has(ek)) editions.set(ek, []);
    editions.get(ek).push({ distId: meta.distId, file, rows, year: meta.year, raceSlug: meta.raceSlug });
  }
}

// ─── 2. Editions and series (road; formerly verifyMultiEventSplit.mjs) ──────
const series = new Map();
for (const [ek, dists] of editions) {
  // Bib reuse across distances of one edition.
  if (dists.length > 1) {
    const seen = new Map(), pairs = new Map();
    for (const d of dists) for (const r of d.rows) {
      if (!r.bib || r.bib === '0') continue;
      const prior = seen.get(String(r.bib));
      if (prior && prior !== d.distId) {
        const pair = [prior, d.distId].sort().join(' ↔ ');
        pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
      } else seen.set(String(r.bib), d.distId);
    }
    for (const [pair, n] of pairs) flag('edition.bib-shared', `${ek}:${pair}`, `${n} bib(s) shared between ${pair}`);
  }
  for (const d of dists) {
    const b = WINNER_BOUNDS[d.distId];
    const fastest = Math.min(...d.rows.map(r => r.sec).filter(s => s > 0));
    if (b && Number.isFinite(fastest) && (fastest < b[0] || fastest > b[1])) {
      flag('edition.winner-implausible', `${d.raceSlug}:${d.distId}:${d.year}`, `winning time ${hms(fastest)} outside ${hms(b[0])}–${hms(b[1])}`, d.file);
    }
    const sk = `${d.raceSlug}:${d.distId}`;
    if (!series.has(sk)) series.set(sk, []);
    series.get(sk).push({ year: d.year, n: d.rows.length, file: d.file });
  }
}
for (const [sk, pts] of series) {
  if (pts.length < 3) continue;
  const sizes = pts.map(p => p.n).sort((a, b) => a - b);
  const median = sizes[Math.floor(sizes.length / 2)];
  for (const p of pts) {
    if (p.n < median / 4 || p.n > median * 4) {
      flag('series.field-size-outlier', `${sk}:${p.year}`, `${p.n} finishers against a series median of ${median}`, p.file);
    }
  }
}

// ─── 3. Profiles: identity, and PBs built on unverified results ─────────────
let profilesRead = 0;
const haveShards = fs.existsSync(ATHLETES_DIR);
if (haveShards) {
  for (const f of fs.readdirSync(ATHLETES_DIR).filter(f => f.endsWith('.json'))) {
    const shard = JSON.parse(fs.readFileSync(path.join(ATHLETES_DIR, f), 'utf8'));
    for (const p of Object.values(shard)) {
      profilesRead++;
      const names = String(p.name ?? '');
      if (isEmailName(names) || isPlaceholderName(names)) {
        flag('identity.placeholder-profile', p.slug, `"${p.name}" — ${p.racesLogged} results under one profile`);
      }
      const byEdition = new Map();
      for (const r of p.results ?? []) {
        const k = `${r.raceSlug}:${r.year}:${r.distId}`;
        byEdition.set(k, (byEdition.get(k) ?? 0) + 1);
      }
      const twice = [...byEdition].filter(([, n]) => n > 1).map(([k]) => k);
      if (twice.length) flag('identity.same-edition-twice', p.slug, `${p.name}: ${twice.slice(0, 3).join(', ')}${twice.length > 3 ? ` (+${twice.length - 3})` : ''}`);
      if (p.knownMultiPerson) flag('identity.multi-person', p.slug, p.name);
      for (const [distId, pb] of Object.entries(p.pbs ?? {})) {
        const rid = doubtfulKeys.get(`${pb.race}|${pb.year}|${pb.sec}`);
        if (rid) flag('pb.unverified', `${p.slug}:${distId}`, `${p.name}: ${distId} PB ${pb.time} (${pb.race} ${pb.year}) rests on ${rid}`);
      }
    }
  }
}

// ─── 4. Race insights: records, masters marks, top lists ────────────────────
if (fs.existsSync(INSIGHTS_DIR)) {
  for (const f of fs.readdirSync(INSIGHTS_DIR).filter(f => f.endsWith('.json') && f !== 'index.json' && f !== 'fields.json')) {
    const ins = JSON.parse(fs.readFileSync(path.join(INSIGHTS_DIR, f), 'utf8'));
    for (const [dist, d] of Object.entries(ins.dists ?? {})) {
      for (const sexKey of ['men', 'women']) {
        const s = d[sexKey];
        if (!s) continue;
        const places = [
          ['course record', [s.record]],
          ['previous record', [s.previous]],
          ['masters mark', s.masters ?? []],
          ['record progression', s.progression ?? []],
          ['top performances', s.top ?? []],
        ];
        const hits = new Map(); // recordId → [where]
        for (const [where, list] of places) {
          for (const e of list) {
            if (!e) continue;
            const rid = doubtfulByInsight.get(`${d.key}|${e.year}|${e.sec}|${e.cat}`);
            if (rid) { if (!hits.has(rid)) hits.set(rid, { e, where: new Set() }); hits.get(rid).where.add(where + (e.cls ? ` ${e.cls}` : '')); }
          }
        }
        for (const [rid, { e, where }] of hits) {
          flag('record.unverified', `${rid}:${sexKey}`, `${ins.raceSlug} ${dist} ${sexKey}: ${e.name} ${e.time} (${e.year}) — ${[...where].join(', ')}`);
        }
      }
    }
  }
}

// ─── 5. Per-race stat modules vs the results files ──────────────────────────
// The YearStat modules feed the race pages' year tables and charts. Fourteen
// are hand-kept; the rest are written by roadToJson.mjs. Each export is matched
// to the registered key whose files agree with it in the most years.
for (const mod of fs.readdirSync(path.join(ROOT, 'src', 'data')).filter(f => /Data\.ts$/.test(f))) {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'data', mod), 'utf8');
  for (const blk of src.matchAll(/export const (\w+)\s*:\s*YearStat\[\]\s*=\s*\[([\s\S]*?)\];/g)) {
    const stats = [...blk[2].matchAll(/year:\s*(\d{4}),\s*finishers:\s*(\d+)[^}]*?winnerM:\s*(\d+),\s*winnerW:\s*(\d+)/g)]
      .map(m => ({ year: +m[1], n: +m[2], wM: +m[3], wW: +m[4] }));
    if (!stats.length) continue;
    let best = null, bestHits = 0;
    for (const key of Object.keys(ROAD_EVENTS)) {
      const hits = stats.filter(s => rowsByKeyYear.get(`${key}|${s.year}`)?.length === s.n).length;
      if (hits > bestHits) { best = key; bestHits = hits; }
    }
    // Auckland Marathon's key is "", so test for no match, not for a falsy key.
    if (best === null) { flag('stats.drift', `${mod}:${blk[1]}`, 'no results files match any year of this table'); continue; }
    for (const s of stats) {
      const rows = rowsByKeyYear.get(`${best}|${s.year}`);
      if (!rows) { flag('stats.drift', `${mod}:${blk[1]}:${s.year}`, `no results file for "${best}" ${s.year}`); continue; }
      const win = (g) => Math.min(...rows.filter(r => genderOf(r.cat) === g && r.sec > 0).map(r => r.sec));
      const diffs = [];
      if (rows.length !== s.n) diffs.push(`finishers ${s.n} vs ${rows.length} in the file`);
      const wM = win('M'), wW = win('W');
      if (s.wM && Number.isFinite(wM) && wM !== s.wM) diffs.push(`men's winner ${hms(s.wM)} vs ${hms(wM)}`);
      if (s.wW && Number.isFinite(wW) && wW !== s.wW) diffs.push(`women's winner ${hms(s.wW)} vs ${hms(wW)}`);
      if (diffs.length) flag('stats.drift', `${mod}:${blk[1]}:${s.year}`, diffs.join('; '));
    }
  }
}

// ─── 6. Exceptions ───────────────────────────────────────────────────────────
const exFile = fs.existsSync(EXCEPTIONS_PATH) ? JSON.parse(fs.readFileSync(EXCEPTIONS_PATH, 'utf8')) : { exceptions: [] };
const exceptions = exFile.exceptions ?? [];
const exKey = (check, target) => `${check}\u0000${target}`;
const exByKey = new Map();
for (const e of exceptions) {
  if (!CHECKS[e.check]) { flag('exceptions.unknown-check', `${e.check} ${e.target}`, 'no such check'); continue; }
  exByKey.set(exKey(e.check, e.target), e);
}
const used = new Set();
for (const f of findings) {
  const e = exByKey.get(exKey(f.check, f.target));
  if (e) { f.excepted = { reason: e.reason, source: e.source, date: e.date }; used.add(e); }
}
for (const e of exByKey.values()) if (!used.has(e)) flag('exceptions.stale', `${e.check} ${e.target}`, 'matches no current finding: remove it, or fix its target');

// ─── 7. Tally, baseline, output ──────────────────────────────────────────────
const open = findings.filter(f => !f.excepted && !f.handled);
const counts = Object.fromEntries(Object.keys(CHECKS).map(c => [c, open.filter(f => f.check === c).length]));
const excepted = Object.fromEntries(Object.keys(CHECKS).map(c => [c, findings.filter(f => f.check === c && f.excepted).length]));
const handled = Object.fromEntries(Object.keys(CHECKS).map(c => [c, findings.filter(f => f.check === c && f.handled && !f.excepted).length]));
const baseline = fs.existsSync(BASELINE_PATH) ? JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')).counts ?? {} : null;
const unverified = open.filter(f => CHECKS[f.check].doubtful);

const SEV_ORDER = { error: 0, warn: 1, info: 2 };
const order = Object.keys(CHECKS).sort((a, b) => SEV_ORDER[CHECKS[a].severity] - SEV_ORDER[CHECKS[b].severity]);

if (ONLY) {
  for (const f of findings.filter(f => f.check === ONLY)) {
    console.log(`${f.excepted ? '(excepted) ' : f.handled ? `(${f.handled}) ` : ''}${f.target}  ${f.detail}${f.file ? `  [${f.file}]` : ''}`);
  }
  process.exit(0);
}

console.log('');
console.log('── Archive audit ──────────────────────────────────────────────');
console.log(`   ${filesRead} results files · ${rowsRead.toLocaleString()} rows · ${haveShards ? `${profilesRead.toLocaleString()} profiles` : 'no profile shards (run buildAthleteCanon.mjs first; identity and PB checks skipped)'}`);
console.log(`   ${'check'.padEnd(32)} ${'sev'.padEnd(5)} ${'open'.padStart(7)} ${'base'.padStart(7)} ${'expl'.padStart(5)} ${'hndl'.padStart(5)}  example`);
const regressions = [];
for (const c of order) {
  const n = counts[c], x = excepted[c], h = handled[c];
  if (!n && !x && !h && !(baseline?.[c])) continue;
  const base = baseline ? (baseline[c] ?? 0) : null;
  if (base != null && n > base) regressions.push(`${c}: ${n} > ${base}`);
  const ex = open.find(f => f.check === c);
  const arrow = base == null ? '' : n > base ? ' ▲' : n < base ? ' ▼' : '';
  console.log(`   ${c.padEnd(32)} ${CHECKS[c].severity.padEnd(5)} ${String(n).padStart(7)} ${String(base ?? '—').padStart(7)} ${String(x || '').padStart(5)} ${String(h || '').padStart(5)}  ${ex ? `${ex.detail}`.slice(0, 70) : ''}${arrow}`);
}
const bySev = (s) => order.filter(c => CHECKS[c].severity === s).reduce((n, c) => n + counts[c], 0);
console.log(`   ─ ${bySev('error').toLocaleString()} error · ${bySev('warn').toLocaleString()} warn · ${bySev('info').toLocaleString()} info · ${findings.filter(f => f.excepted).length} explained in src/data/auditExceptions.json · ${findings.filter(f => f.handled && !f.excepted).length} handled by the status layer and publication redaction`);
const sc = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'resultStatus.json'), 'utf8')).counts; } catch { return null; } })();
if (sc) console.log(`   Status layer: ${sc.withheldEmail + sc.withheldPlaceholder + sc.withheldByRequest} names withheld · ${sc.unverified + sc.disputed} unverified · ${sc.verified} verified · ${sc.corrected} corrected · ${sc.notAResult} not a result`);
console.log(`   Unverified results (need verifying before they can be a record or PB): ${unverified.length}`);
console.log(`   → archive-audit.json   (list one check: node scripts/auditArchive.mjs --check <id>)`);

fs.writeFileSync(OUT_PATH, JSON.stringify({
  generatedAt: new Date().toISOString(),
  scope: { filesRead, rowsRead, profilesRead },
  checks: Object.fromEntries(order.map(c => [c, { ...CHECKS[c], open: counts[c], excepted: excepted[c], handled: handled[c], baseline: baseline?.[c] ?? null }])),
  unverified: unverified.map(f => ({ check: f.check, recordId: f.target, detail: f.detail, file: f.file })),
  findings,
}, null, 1));

if (WRITE_BASELINE) {
  fs.writeFileSync(BASELINE_PATH, JSON.stringify({
    note: 'Open finding counts per check, written by `node scripts/auditArchive.mjs --write-baseline`. '
        + 'With --strict the audit fails when a count rises above these. Lower them as problems are fixed; '
        + 'never raise one to make a run pass: explain the finding in src/data/auditExceptions.json instead.',
    counts,
  }, null, 2) + '\n');
  console.log('   Baseline written → scripts/auditBaseline.json');
}

if (regressions.length) {
  console.log(`\n   ${STRICT ? '❌' : '⚠️ '} Above baseline: ${regressions.join(' · ')}`);
  if (STRICT) { console.log('───────────────────────────────────────────────────────────────\n'); process.exit(1); }
}
console.log('───────────────────────────────────────────────────────────────\n');
