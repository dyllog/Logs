#!/usr/bin/env node
/**
 * buildResultsLedger.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Keeps the home page's "Recently added to the record" panel in step with the
 * results files, and regenerates src/data/recentlyAdded.ts from it.
 *
 * WHY. The panel was built by generateChangelog.mjs from git commit subjects,
 * which was not part of `npm run generate`, depended on how commits happened to
 * be worded, and so stopped in May 2026 while races kept arriving. The panel
 * now follows the data: src/data/resultsLedger.json records a hash of every
 * results file the archive has listed. A file that is new, or whose contents
 * changed (a corrected or completed export), produces an entry dated the day
 * it was first seen, plus an entry for each course record set at that edition.
 *
 * The ledger is committed, so dates survive rebuilds: run `npm run generate`
 * and commit its changes with the results.
 *
 * Runs in `npm run generate`, after the converters and race insights.
 * From project root:  node scripts/buildResultsLedger.mjs
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { ROAD_EVENTS } from '../src/data/roadEvents.mjs';
import { trailFileMeta } from '../src/data/trailEvents.mjs';
import { loadSiteData } from './lib/loadSiteData.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const LEDGER = path.join(ROOT, 'src', 'data', 'resultsLedger.json');
const OUT = path.join(ROOT, 'src', 'data', 'recentlyAdded.ts');
const SHOWN = 10;

const ledger = JSON.parse(fs.readFileSync(LEDGER, 'utf8'));
const site = await loadSiteData();
const trail = trailFileMeta();

const today = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Pacific/Auckland',
}).format(new Date());
const toSec = t => { const p = String(t).split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };
const raceShort = t => t.replace(/\s+(Half\s+)?Marathon$/i, '');
const fmtSec = s => {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
};

// ─── Find new and changed results files ──────────────────────────────────────
const groups = new Map(); // `${slug}|${year}` → { slug, year, files: [{key, dist, rows, isNew}] }
for (const f of fs.readdirSync(DATA_DIR).sort()) {
  const m = /^results-(.*?)-?(\d{4})\.json$/.exec(f);
  if (!m) continue;
  const buf = fs.readFileSync(path.join(DATA_DIR, f));
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  if (ledger.files[f] === hash) continue;
  const isNew = !(f in ledger.files);
  ledger.files[f] = hash;

  const key = m[1], year = +m[2];
  const road = ROAD_EVENTS[key];
  const tr = trail[key];
  const slug = road?.raceSlug ?? tr?.familySlug ?? tr?.raceSlug ?? key;
  const dist = road?.dist ?? tr?.dist ?? tr?.label ?? key;
  const g = groups.get(`${slug}|${year}`) ?? { slug, year, files: [] };
  g.files.push({ key, dist, rows: JSON.parse(buf.toString('utf8')), isNew });
  groups.set(`${slug}|${year}`, g);
}

// ─── Turn them into ledger entries ───────────────────────────────────────────
const fresh = [];
for (const g of groups.values()) {
  const meta = site.RACE_META.find(r => r.slug === g.slug);
  const title = meta?.title ?? g.slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const href = meta ? `/races/${g.slug}` : null;
  const finishers = g.files.reduce((n, f) => n + f.rows.filter(r => r.sec > 0).length, 0);
  const allNew = g.files.every(f => f.isNew);
  fresh.push({
    date: today, tag: 'results', accent: false, em: `${title} ${g.year}`,
    rest: ` · ${finishers.toLocaleString('en-NZ')} results ${allNew ? 'indexed' : 'updated'}.`,
    href,
  });

  // A course record set at this edition, confirmed on the race page and
  // present in the file just added.
  for (const d of meta?.distances ?? []) {
    const file = g.files.find(f => f.dist === d.distLabel);
    if (!file) continue;
    for (const rec of [d.recordM, d.recordW]) {
      if (!rec || rec.year !== g.year) continue;
      const sec = toSec(rec.time);
      if (!file.rows.some(r => r.sec === sec)) continue;
      fresh.push({
        date: today, tag: 'record', accent: true, em: rec.holder,
        rest: ` · ${raceShort(title)} ${d.distLabel} record, ${fmtSec(sec)}.`, href,
      });
    }
  }
}

// Newest first; one entry per subject, the latest kept.
ledger.entries = [...fresh, ...ledger.entries]
  .filter((e, i, all) => all.findIndex(x => x.em === e.em && x.tag === e.tag && x.rest === e.rest) === i);

fs.writeFileSync(LEDGER, JSON.stringify({
  ...ledger,
  files: Object.fromEntries(Object.entries(ledger.files).sort()),
}, null, 2) + '\n');

const body = `// GENERATED by scripts/buildResultsLedger.mjs from src/data/resultsLedger.json — do not edit by hand.
// New or changed results files add entries on every \`npm run generate\`.
export interface LedgerEntry {
  date: string;
  em: string;
  rest: string;
  tag: string;
  accent: boolean;
  href: string | null;
}

export const RECENTLY_ADDED: LedgerEntry[] = ${JSON.stringify(ledger.entries.slice(0, SHOWN), null, 2)};
`;
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
if (prev !== body) fs.writeFileSync(OUT, body);

console.log('');
console.log('── Results ledger ─────────────────────────────────────────────');
console.log(`   ${fresh.length ? fresh.map(e => `${e.em}${e.rest}`).join('\n   ') : 'No new or changed results files.'}`);
console.log(`   → src/data/recentlyAdded.ts ${prev === body ? '(unchanged)' : '(updated)'}`);
console.log('───────────────────────────────────────────────────────────────');
