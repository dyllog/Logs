#!/usr/bin/env node
/**
 * Identity review (step 8): splits a shared-name profile into people only where
 * the age evidence leaves no doubt. Read-only by default; `--apply` adds the
 * splits it finds to src/data/athleteIdentityOverrides.json (`splits`), each
 * with its evidence, then `npm run generate` rebuilds the profiles.
 *
 * A flagged profile (knownMultiPerson) is split only when ALL of these hold:
 *  1. Its results with a narrow age band (≤ 15 years wide) fall into two or
 *     more groups whose implied birth years overlap within each group (one
 *     year of slack for a birthday between races) and are more than 2 years
 *     apart between groups. No group holds two finishes of one race edition.
 *  2. A group with one result is accepted only when that result shares a race
 *     edition with another group (two finishers of one name in one race is
 *     proof of two people); otherwise one mis-entered category could be all
 *     that separates them, and the profile is left alone.
 *  3. Every other result (a wide band such as "0–34", or no band) fits exactly
 *     one group, by its band and by not repeating an edition that group ran.
 *     If any result could belong to two groups, or to none, nothing is split.
 * The group with the most results keeps the profile's URL; each other group
 * gets the next free "<slug>-N". Nothing is decided by time, nationality or
 * name similarity.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, DATA_DIR, ageRange, recordId } from './lib/archive.mjs';

const OVERRIDES = path.join(ROOT, 'src', 'data', 'athleteIdentityOverrides.json');
const ATHLETES = path.join(DATA_DIR, 'athletes');
const NARROW = 15, SLACK = 1, GAP = 2;

const ed = r => `${r.raceSlug}:${r.year}:${r.distId}`;
function win(r) {
  const g = ageRange(r.cat);
  if (!g) return null;
  const hi = Math.min(g.hi, g.lo + 60);
  return { lo: r.year - hi, hi: r.year - g.lo, width: hi - g.lo };
}
const meet = (a, b, s = SLACK) => Math.max(a.lo, b.lo) <= Math.min(a.hi, b.hi) + s;

export function resolve(p) {
  const rs = p.results.map(r => ({ r, w: win(r), e: ed(r), id: recordId(r) }));
  const narrow = rs.filter(x => x.w && x.w.width <= NARROW);
  const soft = rs.filter(x => !(x.w && x.w.width <= NARROW));
  if (narrow.length < 2) return { why: 'too few banded results' };
  const comps = []; const seen = new Set();
  for (const x of narrow) {
    if (seen.has(x)) continue;
    const c = [x]; seen.add(x);
    for (let i = 0; i < c.length; i++) for (const y of narrow) if (!seen.has(y) && meet(c[i].w, y.w)) { seen.add(y); c.push(y); }
    comps.push(c);
  }
  if (comps.length < 2) return { why: 'one age group' };
  const groups = [];
  for (const c of comps) {
    const lo = Math.max(...c.map(x => x.w.lo)), hi = Math.min(...c.map(x => x.w.hi));
    if (lo > hi + SLACK) return { why: 'bands chain across ages' };
    const eds = new Set(c.map(x => x.e));
    if (eds.size < c.length) return { why: 'one edition twice inside a group' };
    groups.push({ lo, hi, rows: [...c], eds });
  }
  groups.sort((a, b) => a.lo - b.lo);
  for (let i = 1; i < groups.length; i++) if (groups[i].lo - groups[i - 1].hi <= GAP) return { why: 'groups too close in age' };
  for (const g of groups) if (g.rows.length === 1 && !groups.some(h => h !== g && h.eds.has(g.rows[0].e))) return { why: 'one result alone, unproven' };
  for (const x of soft) {
    const fit = groups.filter(g => !g.eds.has(x.e) && (!x.w || meet(x.w, { lo: Math.min(g.lo, g.hi), hi: Math.max(g.lo, g.hi) }, 0)));
    if (fit.length !== 1) return { why: x.w ? 'a wide band fits more than one group' : 'an unbanded result fits more than one group' };
    fit[0].rows.push(x); fit[0].eds.add(x.e);
  }
  return { groups };
}

const born = g => (g.lo >= g.hi ? `${g.hi}` : `${g.lo}–${g.hi}`);

if (import.meta.url === `file://${process.argv[1]}`) {
  const apply = process.argv.includes('--apply');
  const profiles = []; const slugs = new Set();
  for (const f of fs.readdirSync(ATHLETES)) {
    for (const p of Object.values(JSON.parse(fs.readFileSync(path.join(ATHLETES, f), 'utf8')))) {
      slugs.add(p.slug);
      if (p.knownMultiPerson) profiles.push(p);
    }
  }
  for (const c of JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'athleteCanon.json'), 'utf8'))) slugs.add(c.slug);
  const ov = JSON.parse(fs.readFileSync(OVERRIDES, 'utf8'));
  for (const sp of ov.splits ?? []) for (const g of sp.groups) slugs.add(g.newSlug);
  const done = new Set((ov.splits ?? []).map(s => s.sourceSlug));
  const freeSlug = (base) => { const b = base.replace(/-\d+$/, ''); for (let n = 2; ; n++) if (!slugs.has(`${b}-${n}`)) { slugs.add(`${b}-${n}`); return `${b}-${n}`; } };

  const why = {}; const found = [];
  for (const p of profiles.sort((a, b) => a.slug.localeCompare(b.slug))) {
    if (done.has(p.slug)) continue;
    const r = resolve(p);
    if (!r.groups) { why[r.why] = (why[r.why] ?? 0) + 1; continue; }
    const gs = r.groups.slice().sort((a, b) => b.rows.length - a.rows.length || Math.min(...a.rows.map(x => x.r.year)) - Math.min(...b.rows.map(x => x.r.year)));
    const evidence = gs.map(g => `born ${born(g)}: ${g.rows.length} result${g.rows.length > 1 ? 's' : ''}`).join(' · ');
    found.push({
      sourceSlug: p.slug,
      _evidence: `Age bands (scripts/proposeAgeSplits.mjs, 11 Dec 2026): ${evidence}. The first group keeps the URL.`,
      groups: gs.slice(1).map(g => ({ newSlug: freeSlug(p.slug), recordIds: g.rows.map(x => x.id) })),
    });
  }
  console.log(`proposeAgeSplits: ${profiles.length} flagged profiles, ${found.length} split on age evidence`);
  for (const [k, v] of Object.entries(why).sort((a, b) => b[1] - a[1])) console.log(`   left alone: ${v} — ${k}`);
  if (apply && found.length) {
    ov.splits = [...(ov.splits ?? []), ...found];
    fs.writeFileSync(OVERRIDES, JSON.stringify(ov, null, 2) + '\n');
    console.log(`   added ${found.length} splits to ${path.relative(ROOT, OVERRIDES)}`);
  }
}
