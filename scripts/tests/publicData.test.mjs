// Tests for the publication boundary: the public projection of results files
// (src/lib/resultStatus.mjs publicRows, scripts/lib/publicData.mjs) and the
// release check on the build output (scripts/verifyPublicBuild.mjs).
// Design: docs/public-data-privacy.md.                         Run: npm test
//
// Synthetic addresses use reserved domains (example.com, example.invalid).
// The real withheld values are never written here: the archive tests name
// results by file and row key and read the values from the source at runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import {
  publicRows, applyResultStatus, rowKeys, withheldName, withheldRows,
} from '../../src/lib/resultStatus.mjs';
import { writePublicDir, projectResultsFile, loadStatus, ROOT } from '../lib/publicData.mjs';
import { verifyPublicBuild, sensitiveTokens } from '../verifyPublicBuild.mjs';

const EMAIL = 'Jo Runner jo.runner@example.com';
const rows = () => [
  { pos: 1, bib: 7, name: 'Ann Smith', cat: 'W 40–44', club: 'Together@SbiNz & VCGP', time: '35:00', sec: 2100 },
  { pos: 2, bib: 64, name: EMAIL, cat: 'W 20–29', club: '—', time: '36:10', sec: 2170, netTime: '36:05', netSec: 2165 },
  { pos: 3, bib: 12, name: 'N.N. 664', cat: 'M', club: '—', time: '37:00', sec: 2220 },
  { pos: 4, bib: 13, name: 'Pat Private', cat: 'M 50–54', club: 'Harriers', time: '38:00', sec: 2280 },
];
const STATUS = { 'p2:2170': { withheld: 'email' }, 'p3:2220': { withheld: 'placeholder' } };

/** A throwaway project: public/data with results and other files, and a status. */
function fixture({ status = STATUS, extra = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'logs-public-'));
  const pub = path.join(dir, 'public');
  fs.mkdirSync(path.join(pub, 'data', 'search'), { recursive: true });
  fs.writeFileSync(path.join(pub, 'data', 'results-test-2020.json'), JSON.stringify(rows()));
  fs.writeFileSync(path.join(pub, 'data', 'results-test-2021.json'), JSON.stringify([rows()[0]]));
  fs.writeFileSync(path.join(pub, 'data', 'search', 'a.json'), JSON.stringify({ 'ann smith': [{ n: 1, a: 2020, b: 2020 }] }));
  fs.writeFileSync(path.join(pub, 'robots.txt'), 'User-agent: *\n');
  for (const [rel, body] of Object.entries(extra)) fs.writeFileSync(path.join(pub, rel), body);
  return { dir, pub, src: path.join(pub, 'data'), dist: path.join(dir, 'dist'), status: { 'results-test-2020.json': status } };
}
const build = (f) => writePublicDir({ publicDir: f.pub, outDir: f.dist, status: f.status });
const verify = (f, status = f.status) => verifyPublicBuild({ sourceDir: f.src, distDir: f.dist, status });
const noValueIn = (problems, value) => {
  for (const p of problems) assert.ok(!p.toLowerCase().includes(value.toLowerCase()), 'a message carries the withheld value');
};

// ─── The projection ──────────────────────────────────────────────────────────

test('publicRows redacts withheld names and keeps the finish', () => {
  const src = rows();
  const out = publicRows(src, STATUS);
  assert.equal(out.length, src.length);
  assert.deepEqual(out[1], { ...src[1], name: 'Name withheld · bib 64', withheld: true });
  assert.equal(out[2].name, 'Name withheld · bib 12');
  assert.equal(out[0], src[0], 'a row that needs nothing is the same object');
  assert.equal(out[3], src[3]);
  assert.deepEqual(rowKeys(out), rowKeys(src), 'row keys (and so recordIds) are unchanged');
  assert.ok(!JSON.stringify(out).includes('example.com'));
  assert.equal(src[1].name, EMAIL, 'the source rows are not mutated');
});

test('publicRows withholds an email name even when the status file has not been rebuilt', () => {
  const out = publicRows(rows(), {});
  assert.equal(out[1].name, 'Name withheld · bib 64');
  assert.equal(out[1].withheld, true);
  assert.equal(out[2].name, 'N.N. 664', 'a placeholder waits for the status file');
});

test('the site shows the same rows from the projection as from the source', () => {
  const corrected = { ...STATUS, 'p4:2280': { set: { cat: 'M 50–54' } } };
  const fromSource = applyResultStatus(rows(), corrected);
  const fromPublic = applyResultStatus(publicRows(rows(), corrected), corrected);
  assert.deepEqual(fromPublic, fromSource);
});

test('sensitiveTokens: the value and the address in it; a club with "@" is not one', () => {
  assert.deepEqual(sensitiveTokens(EMAIL).sort(), ['jo runner jo.runner@example.com', 'jo.runner@example.com'].sort());
  assert.deepEqual(sensitiveTokens('Ann Smith'), []);
});

// ─── Publication and the release check, on a fixture ─────────────────────────

test('the published build holds every result, with no withheld name', () => {
  const f = fixture();
  const { projected, redactedRows } = build(f);
  assert.equal(projected, 1);
  assert.equal(redactedRows, 2);
  const pub = JSON.parse(fs.readFileSync(path.join(f.dist, 'data', 'results-test-2020.json'), 'utf8'));
  assert.equal(pub.length, 4);
  assert.deepEqual([pub[1].pos, pub[1].bib, pub[1].time, pub[1].sec], [2, 64, '36:10', 2170]);
  assert.equal(pub[1].name, withheldName(64));
  for (const rel of ['robots.txt', 'data/search/a.json', 'data/results-test-2021.json']) {
    assert.deepEqual(fs.readFileSync(path.join(f.dist, rel)), fs.readFileSync(path.join(f.pub, rel)), `${rel} is copied unchanged`);
  }
  assert.deepEqual(verify(f).problems, []);
});

test('the release check fails on a verbatim copy, without printing the value', () => {
  const f = fixture();
  fs.cpSync(f.pub, f.dist, { recursive: true });        // what Vite did before
  const { problems } = verify(f);
  assert.ok(problems.some(p => /p2:2170: name withheld \(email\) but not redacted/.test(p)));
  assert.ok(problems.some(p => /p3:2220: name withheld \(placeholder\) but not redacted/.test(p)));
  assert.ok(problems.some(p => /contains the withheld name/.test(p)));
  assert.ok(problems.some(p => /email address\(es\) in public data/.test(p)));
  noValueIn(problems, 'jo.runner@example.com');
});

test('the release check finds a withheld value in any public file (search shards, bundles)', () => {
  const f = fixture();
  build(f);
  fs.writeFileSync(path.join(f.dist, 'data', 'search', 'j.json'), JSON.stringify({ 'jo runner jo.runner@example.com': [{ n: 1 }] }));
  fs.mkdirSync(path.join(f.dist, 'assets'));
  fs.writeFileSync(path.join(f.dist, 'assets', 'index.js'), 'const x="JO.RUNNER@EXAMPLE.COM";');
  const { problems } = verify(f);
  assert.ok(problems.some(p => p.startsWith(path.join('data', 'search', 'j.json'))));
  assert.ok(problems.some(p => p.startsWith(path.join('assets', 'index.js'))), 'case-insensitive, outside data too');
  noValueIn(problems, 'jo.runner@example.com');
});

test('the release check fails when a withheld result is dropped or its finish changed', () => {
  const f = fixture();
  build(f);
  const p = path.join(f.dist, 'data', 'results-test-2020.json');
  const pub = JSON.parse(fs.readFileSync(p, 'utf8'));
  fs.writeFileSync(p, JSON.stringify(pub.filter(r => !r.withheld)));
  assert.ok(verify(f).problems.some(m => /2 rows published, 4 in the source/.test(m)));
  pub[1].time = '36:11'; pub[1].bib = 65;
  fs.writeFileSync(p, JSON.stringify(pub));
  const { problems } = verify(f);
  assert.ok(problems.some(m => /"time" differs/.test(m)) && problems.some(m => /"bib" differs/.test(m)));
});

test('a newly introduced email name fails the release check until the build is redone', () => {
  const f = fixture();
  build(f);
  assert.deepEqual(verify(f).problems, []);
  // A re-converted source brings a new address-shaped name; no status for it yet.
  const src = rows();
  src[3].name = 'Pat Private pat@example.invalid';
  fs.writeFileSync(path.join(f.src, 'results-test-2020.json'), JSON.stringify(src));
  fs.cpSync(path.join(f.src, 'results-test-2020.json'), path.join(f.dist, 'data', 'results-test-2020.json')); // stale or verbatim publication
  const stale = verify(f).problems;
  assert.ok(stale.some(p => /p4:2280: name withheld \(email\) but not redacted/.test(p)));
  noValueIn(stale, 'pat@example.invalid');
  build(f);
  assert.deepEqual(verify(f).problems, [], 'the projection withholds it by rule');
});

test('a newly withheld name (a request) fails the release check until it is redacted', () => {
  const f = fixture();
  build(f);                                              // built before the request
  const requested = { ...STATUS, 'p4:2280': { withheld: 'request' } };
  const { problems } = verify(f, { 'results-test-2020.json': requested });
  assert.deepEqual(problems, ['results-test-2020.json p4:2280: name withheld (request) but not redacted in the build output']);
  writePublicDir({ publicDir: f.pub, outDir: f.dist, status: { 'results-test-2020.json': requested } });
  assert.deepEqual(verify(f, { 'results-test-2020.json': requested }).problems, []);
  const pub = JSON.parse(fs.readFileSync(path.join(f.dist, 'data', 'results-test-2020.json'), 'utf8'));
  assert.ok(!JSON.stringify(pub).includes('Pat Private'));
  assert.deepEqual([pub[3].pos, pub[3].bib, pub[3].time], [4, 13, '38:00']);
});

test('the release check fails when there is no build output', () => {
  const f = fixture();
  assert.match(verify(f).problems[0], /no build output/);
});

// ─── The archive ─────────────────────────────────────────────────────────────
// The eleven results whose published name was an email address (audit finding
// 10), named by file and row key only. Nine were replaced by "Unknown" in the
// stored files on 11 Dec 2026 (DATA-SOURCES.md, "Email addresses removed") and
// are withheld as placeholders; the other two were a stray "@" after a real
// name, corrected by a sourced setName, and are published corrected.
const KNOWN = [
  ['results-chc-half-2026.json', 'p2670:8669'],
  ['results-half-2014.json', 'p6023:10730'], ['results-qt-2014.json', 'p1025:17167'],
  ['results-qt-2020.json', 'p740:16682'], ['results-qt-half-2019.json', 'p335:6193'],
  ['results-qt-half-2025.json', 'p4161:9267'], ['results-taupo-10k-2025.json', 'p798:4562'],
  ['results-taupo-mar-2026.json', 'p261:14485'], ['results-wf-half-2026.json', 'p1390:6917'],
];
const STRAY_AT = [
  ['results-chc-half-2025.json', 'p1521:7398'], ['results-wellington-mar-2025.json', 'p411:17930'],
];
const SRC_DIR = path.join(ROOT, 'public', 'data');
const DIST_DIR = path.join(ROOT, 'dist');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sourceRow = (file, key) => {
  const src = readJson(path.join(SRC_DIR, file));
  const i = rowKeys(src).indexOf(key);
  assert.ok(i >= 0, `${file} ${key} is in the source`);
  return { row: src[i], index: i };
};

test('archive: the former email names are withheld by a freshly generated status', () => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'logs-status-')), 'resultStatus.json');
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'buildResultStatus.mjs'), '--out', tmp], { stdio: 'pipe' });
  const fresh = loadStatus(tmp);
  for (const [file, key] of KNOWN) {
    assert.equal(fresh[file]?.[key]?.withheld, 'placeholder', `${file} ${key} is withheld`);
    const { row, index } = sourceRow(file, key);
    const pub = JSON.parse(projectResultsFile(path.join(SRC_DIR, file), fresh));
    assert.equal(pub.length, readJson(path.join(SRC_DIR, file)).length, `${file}: no result dropped`);
    assert.deepEqual(pub[index], { ...row, name: withheldName(row.bib), withheld: true });
  }
  for (const [file, key] of STRAY_AT) {
    const { row, index } = sourceRow(file, key);
    const set = fresh[file]?.[key]?.set?.name;
    assert.ok(set && !set.includes('@'), `${file} ${key} has a corrected name`);
    const pub = JSON.parse(projectResultsFile(path.join(SRC_DIR, file), fresh));
    assert.deepEqual(pub[index], { ...row, name: set });
  }
  // No name in the archive is withheld as an email any more, and the only
  // names with an "@" are the two stray ones.
  const all = [];
  for (const file of fs.readdirSync(SRC_DIR).filter(f => /^results-.*\.json$/.test(f))) {
    for (const h of withheldRows(readJson(path.join(SRC_DIR, file)), fresh[file])) if (h.reason === 'email') all.push(`${file} ${h.key}`);
    const src = readJson(path.join(SRC_DIR, file));
    if (!Array.isArray(src)) continue;
    const keys = rowKeys(src);
    src.forEach((r, i) => { if (String(r.name ?? '').includes('@')) assert.ok(STRAY_AT.some(([f, k]) => f === file && k === keys[i]), `${file} ${keys[i]}: unexpected "@" name`); });
  }
  assert.deepEqual(all, []);
});

// The production build output itself. `npm run build` creates dist/ (and runs
// the same check as its last step); without it these are skipped, unless
// LOGS_REQUIRE_DIST=1 makes a missing build a failure.
const distSkip = fs.existsSync(path.join(DIST_DIR, 'data')) ? false
  : process.env.LOGS_REQUIRE_DIST === '1' ? false : 'no dist/: run `npm run build` first';

test('build output: passes the release check', { skip: distSkip }, () => {
  const { problems, stats } = verifyPublicBuild({ distDir: DIST_DIR });
  assert.deepEqual(problems, []);
  assert.ok(stats.withheld.placeholder >= KNOWN.length);
});

test('build output: each known result is published with bib, position and time, and no withheld value', { skip: distSkip }, () => {
  for (const [file, key] of KNOWN) {
    const { row, index } = sourceRow(file, key);
    const pub = readJson(path.join(DIST_DIR, 'data', file));
    const p = pub[index];
    assert.deepEqual([p.pos, p.bib, p.time, p.sec], [row.pos, row.bib, row.time, row.sec], `${file} ${key}: the finish is published`);
    assert.equal(p.name, withheldName(row.bib));
    assert.equal(p.withheld, true);
  }
});

test('build output: search cannot retrieve a withheld name', { skip: distSkip }, () => {
  // As src/lib/searchIndex.ts searchNames(): reduce the query, then match keys
  // with includes(). Every shard is searched, not just the query's letter.
  const reduceName = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/['’‘`]/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const keys = [];
  for (const sub of ['search', 'search-detail']) {
    for (const f of fs.readdirSync(path.join(DIST_DIR, 'data', sub))) {
      const shard = readJson(path.join(DIST_DIR, 'data', sub, f));
      for (const [k, v] of Object.entries(shard)) keys.push(reduceName(k), reduceName(JSON.stringify(v)));
    }
  }
  const legacy = path.join(DIST_DIR, 'data', 'search-index.json');
  if (fs.existsSync(legacy)) for (const a of readJson(legacy).athletes ?? []) keys.push(reduceName(String(a.name)));
  assert.ok(keys.length > 100000, 'the search index was read');
  // No address-shaped value, and no stored stray-"@" spelling, is searchable.
  assert.ok(!keys.some(k => /[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]/.test(k)), 'no address in the search index');
  for (const [file, key] of STRAY_AT) {
    const { row } = sourceRow(file, key);
    for (const q of sensitiveTokens(row.name).map(reduceName)) {
      assert.ok(!keys.some(k => k.includes(q)), `${file} ${key}: the stored spelling is not searchable`);
    }
  }
});
