#!/usr/bin/env node
/**
 * buildResultStatus.mjs — the status of every result that has one.
 * ─────────────────────────────────────────────────────────────────────────────
 * First step of `npm run generate` after the WMA tables. Combines
 *
 *   RULES        applied to every published row:
 *                  an email address as the name   → name withheld
 *                  a placeholder name (N.N. 664)  → name withheld
 *                  faster than the world best     → unverified
 *                  age grade above 100%           → unverified
 *   CORRECTIONS  src/data/resultCorrections.json, decisions made by a person,
 *                each with a reason, a source and a date. A correction always
 *                wins over a rule (a `verified` entry lifts an unverified
 *                status; a sourced `setName` replaces a withheld name).
 *
 * into src/data/resultStatus.json, keyed by results file and then by
 * "pPOS:SEC" ("pPOS:SEC#n" for the nth of an exact published tie). That file is applied by src/lib/resultStatus.mjs wherever results
 * are read: the app's loaders and every later step of the pipeline. The
 * published results files are never modified.
 *
 * Fails the build when a correction is malformed or no longer matches exactly
 * one published result, so the corrections file cannot rot.
 *
 *   node scripts/buildResultStatus.mjs
 *   node scripts/buildResultStatus.mjs --out <path>   # write elsewhere
 *
 * Design: docs/proposal-result-corrections.md.
 */

import fs from 'fs';
import path from 'path';
import {
  ROOT, DATA_DIR, resultFiles, fileMeta, toSec, isKnownCatShape,
  doubtfulChecks, editionIndex, parseRecordId,
} from './lib/archive.mjs';
import { isEmailName, isPlaceholderName, tidyName, statusKey, rowKeys } from '../src/lib/resultStatus.mjs';

const CORRECTIONS_PATH = path.join(ROOT, 'src', 'data', 'resultCorrections.json');
// --out <path> writes elsewhere (tests regenerate the status from scratch
// without touching the committed file).
const outArg = process.argv.indexOf('--out');
const OUT_PATH = outArg > 0 && process.argv[outArg + 1]
  ? path.resolve(process.argv[outArg + 1])
  : path.join(ROOT, 'src', 'data', 'resultStatus.json');

// action → what it needs and what it sets
const ACTIONS = {
  verified:     { value: false },
  disputed:     { value: false },
  withholdName: { value: false },
  setName:      { value: true },
  setCategory:  { value: true },
  setTime:      { value: true },
  setBib:       { value: true },
  notAResult:   { value: false },
};

const errors = [];
const err = (c, msg) => errors.push(`${c.recordId ?? '(no recordId)'} ${c.action ?? ''}: ${msg}`);

// ─── 1. Corrections, validated and resolved to a file and row key ──────────
const corrFile = JSON.parse(fs.readFileSync(CORRECTIONS_PATH, 'utf8'));
const corrections = corrFile.corrections ?? [];
const editions = editionIndex();
const rowsCache = new Map();
const rowsOf = (file) => {
  if (!rowsCache.has(file)) rowsCache.set(file, JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8')));
  return rowsCache.get(file);
};

/** file → key → [correction] */
const manual = new Map();
const seen = new Set();
for (const c of corrections) {
  const a = ACTIONS[c.action];
  if (!a) { err(c, `unknown action (known: ${Object.keys(ACTIONS).join(', ')})`); continue; }
  for (const f of ['reason', 'source', 'date']) if (!String(c[f] ?? '').trim()) err(c, `missing ${f}`);
  if (a.value && !String(c.value ?? '').trim()) err(c, 'missing value');
  if (!a.value && c.value != null) err(c, 'takes no value');
  if (c.action === 'setTime' && toSec(c.value) == null) err(c, `"${c.value}" is not a time`);
  if (c.action === 'setBib' && !/^[1-9]\d{0,5}$/.test(String(c.value).trim())) err(c, `"${c.value}" is not a bib number`);
  if (c.action === 'setCategory' && !isKnownCatShape(c.value)) err(c, `"${c.value}" is not a category shape the archive stores`);
  const dup = `${c.recordId}\u0000${c.action}`;
  if (seen.has(dup)) err(c, 'listed twice');
  seen.add(dup);

  const rid = parseRecordId(c.recordId);
  if (!rid) { err(c, 'malformed recordId (raceSlug:year:distId:pPOS:SEC)'); continue; }
  const file = editions.get(rid.edition);
  if (!file) { err(c, `no results file for ${rid.edition}`); continue; }
  const hits = rowsOf(file).filter(r => r.pos === rid.pos && r.sec === rid.sec);
  if (hits.length !== 1) { err(c, `${hits.length ? `${hits.length} results match (an exact tie)` : 'matches no result'} in ${file}`); continue; }
  // A correction that would change nothing is stale (the source was
  // re-converted, or the entry was never needed): remove it, so the file only
  // ever lists real differences from what was published.
  const field = { setName: 'name', setCategory: 'cat', setTime: 'time', setBib: 'bib' }[c.action];
  if (field && String(hits[0][field] ?? '').trim() === String(c.value).trim()) {
    err(c, `already "${c.value}" as published in ${file}: remove this correction`); continue;
  }
  const key = statusKey(rid.pos, rid.sec);
  if (!manual.has(file)) manual.set(file, new Map());
  const m = manual.get(file);
  if (!m.has(key)) m.set(key, []);
  m.get(key).push(c);
}

// ─── 2. Every file: corrections, then rules on the corrected row ───────────
const out = {};
const counts = { tidied: 0, withheldEmail: 0, withheldPlaceholder: 0, withheldByRequest: 0, unverified: 0, disputed: 0, verified: 0, corrected: 0, notAResult: 0 };

for (const file of resultFiles()) {
  const meta = fileMeta(file);
  if (!meta) continue;                     // unregistered: auditRaceRegistry.mjs fails the build on these
  const rows = rowsOf(file);
  const mine = manual.get(file);
  const entries = {};
  // A hand correction matched exactly one row, so its key is unique and has
  // no "#n" suffix; tied rows get one (see rowKeys) and only rule statuses.
  const keys = rowKeys(rows);

  rows.forEach((r, i) => {
    const key = keys[i];
    const cs = mine?.get(key) ?? [];
    const act = (name) => cs.find(c => c.action === name);
    const e = {};

    if (act('notAResult')) { entries[key] = { hidden: true }; counts.notAResult++; return; }

    // Corrections that change a value come first, so the rules judge the
    // corrected result, not the published typo.
    const set = {};
    if (act('setName')) set.name = act('setName').value.trim();
    if (act('setCategory')) set.cat = act('setCategory').value.trim();
    if (act('setTime')) { set.time = act('setTime').value.trim(); set.sec = toSec(set.time); }
    if (act('setBib')) set.bib = Number(String(act('setBib').value).trim());
    if (Object.keys(set).length) counts.corrected++;
    // Display tidy (nicknames, pacer labels, "O' Neill", stray digits) where
    // no sourced name exists and the name is shown at all.
    if (!set.name && !isEmailName(r.name) && !isPlaceholderName(r.name)) {
      const t = tidyName(r.name);
      if (t) { set.name = t; counts.tidied++; }
    }
    if (Object.keys(set).length) e.set = set;
    const row = { ...r, ...set };

    // Names: a sourced setName replaces the published name, so the rule no
    // longer applies to it. (A tidied name was never an email or placeholder.)
    if (act('withholdName')) { e.withheld = 'request'; counts.withheldByRequest++; }
    else if (!set.name && isEmailName(r.name)) { e.withheld = 'email'; counts.withheldEmail++; }
    else if (!set.name && isPlaceholderName(r.name)) { e.withheld = 'placeholder'; counts.withheldPlaceholder++; }

    // Doubtful results.
    const doubts = doubtfulChecks(row, meta, rows.length);
    if (act('disputed')) { e.unverified = 'disputed'; counts.disputed++; }
    else if (doubts.length && act('verified')) { e.verified = true; counts.verified++; }
    else if (doubts.length) { e.unverified = doubts[0].check.replace(/^result\./, ''); counts.unverified++; }
    if (act('verified') && !doubts.length) err(act('verified'), 'nothing to verify: no check flags this result');
    if (act('verified') && act('disputed')) err(act('verified'), 'both verified and disputed');

    if (Object.keys(e).length) entries[key] = e;
  });
  if (Object.keys(entries).length) out[file] = entries;
}

if (errors.length) {
  console.error(`\n❌ buildResultStatus: ${errors.length} problem(s) in src/data/resultCorrections.json`);
  for (const e of errors) console.error(`   ${e}`);
  process.exit(1);
}

// One file per line so a change reads cleanly in review.
const body = Object.keys(out).sort()
  .map(f => `  ${JSON.stringify(f)}: ${JSON.stringify(out[f])}`)
  .join(',\n');
fs.writeFileSync(OUT_PATH,
  '{\n'
  + `  "note": ${JSON.stringify('Generated by scripts/buildResultStatus.mjs from src/data/resultCorrections.json and the automatic rules. Do not edit.')},\n`
  + `  "counts": ${JSON.stringify(counts)},\n`
  + `  "files": {\n${body.replace(/^ {2}/gm, '    ')}\n  }\n}\n`);

const n = Object.values(out).reduce((s, f) => s + Object.keys(f).length, 0);
console.log(`buildResultStatus: ${n} results with a status in ${Object.keys(out).length} files `
  + `(${corrections.length} corrections) → ${path.relative(ROOT, OUT_PATH)}`);
console.log(`   withheld ${counts.withheldEmail} email · ${counts.withheldPlaceholder} placeholder · ${counts.withheldByRequest} by request`
  + ` | unverified ${counts.unverified} · disputed ${counts.disputed} · verified ${counts.verified}`
  + ` | corrected ${counts.corrected} · tidied ${counts.tidied} · not a result ${counts.notAResult}`);
