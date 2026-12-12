#!/usr/bin/env node
/**
 * verifyPublicBuild.mjs — release check on the production build output.
 * ─────────────────────────────────────────────────────────────────────────────
 * Runs after `vite build` in `npm run build` and fails the release when the
 * built files (dist/, what is deployed) could expose a withheld name. It reads
 * the restricted source (public/data/results-*.json, src/data/resultStatus.json)
 * and the actual build output, never the app's in-memory state.
 *
 *   1. Every source results file is published, with the same rows in the same
 *      order: position, bib, time, seconds and every other field unchanged.
 *      Withheld results are kept, not dropped.
 *   2. Every withheld row (status file, or an email address as the name) is
 *      published as "Name withheld · bib N" with `withheld: true`; every other
 *      row keeps its published name.
 *   3. No published results row has an email address as its name.
 *   4. No email-shaped withheld value, nor the address inside it, appears in
 *      any built file: data, search shards, athlete shards, JS, HTML.
 *   5. No string shaped like an email address appears anywhere in dist/data.
 *
 * A name withheld at a person's request is checked at row level (2) rather
 * than by searching every file, since a namesake's own results are public.
 *
 * Messages name the file and row key, never the withheld value.
 *
 *   node scripts/verifyPublicBuild.mjs            # checks dist/
 *   node scripts/verifyPublicBuild.mjs <outDir>
 *
 * Design: docs/public-data-privacy.md.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cleanCorrectedName, isEmailName, rowKeys, withheldName, withheldRows } from '../src/lib/resultStatus.mjs';
import { ROOT, loadStatus, walk } from './lib/publicData.mjs';

/** An address-shaped string: local@domain.tld. "Together@SbiNz" (a club) is not one. */
export const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;

const TEXT_EXT = new Set(['.json', '.js', '.mjs', '.css', '.html', '.txt', '.svg', '.xml', '.csv', '.map', '.webmanifest']);

/**
 * The strings that must not appear in any public file for one withheld name:
 * the whole value and every "@" token in it (an address next to a real name).
 * Lower-cased, since search indexes store names lower-cased.
 */
export function sensitiveTokens(name) {
  const v = String(name ?? '').trim().toLowerCase();
  if (!v.includes('@')) return [];
  const toks = new Set([v]);
  for (const t of v.split(/\s+/)) if (t.includes('@') && t.length >= 5) toks.add(t);
  for (const m of v.matchAll(EMAIL_RE)) toks.add(m[0]);
  return [...toks];
}

/**
 * Check one build output against the source. Returns { problems, stats };
 * problems are strings that never contain a withheld value.
 */
export function verifyPublicBuild({
  sourceDir = path.join(ROOT, 'public', 'data'),
  distDir = path.join(ROOT, 'dist'),
  status = loadStatus(),
} = {}) {
  const problems = [];
  const stats = { files: 0, rows: 0, withheld: {}, scannedFiles: 0, scannedBytes: 0 };
  const distData = path.join(distDir, 'data');
  if (!fs.existsSync(distData)) return { problems: [`no build output at ${path.relative(ROOT, distData) || distData}: run vite build first`], stats };

  const tokens = new Map();                       // token → "file key" (for the message)
  const sourceFiles = fs.readdirSync(sourceDir).filter(f => /^results-.*\.json$/.test(f)).sort();

  for (const file of sourceFiles) {
    const src = JSON.parse(fs.readFileSync(path.join(sourceDir, file), 'utf8'));
    if (!Array.isArray(src)) continue;
    stats.files++; stats.rows += src.length;
    const held = withheldRows(src, status[file]);
    for (const h of held) {
      stats.withheld[h.reason] = (stats.withheld[h.reason] ?? 0) + 1;
      for (const t of sensitiveTokens(h.name)) tokens.set(t, `${file} ${h.key}`);
    }

    const pubPath = path.join(distData, file);
    if (!fs.existsSync(pubPath)) { problems.push(`${file}: missing from the build output`); continue; }
    let pub;
    try { pub = JSON.parse(fs.readFileSync(pubPath, 'utf8')); } catch { problems.push(`${file}: not valid JSON in the build output`); continue; }
    if (!Array.isArray(pub) || pub.length !== src.length) {
      problems.push(`${file}: ${Array.isArray(pub) ? pub.length : 'no'} rows published, ${src.length} in the source`);
      continue;
    }
    const heldAt = new Map(held.map(h => [h.index, h]));
    const keys = rowKeys(src);
    const rowKeyAt = (i) => keys[i];
    src.forEach((s, i) => {
      const p = pub[i] ?? {};
      const h = heldAt.get(i);
      const where = `${file} row ${i + 1} (p${s.pos})`;
      for (const k of Object.keys(s)) {
        if (k === 'name') continue;
        if (JSON.stringify(p[k]) !== JSON.stringify(s[k])) problems.push(`${where}: "${k}" differs from the source`);
      }
      for (const k of Object.keys(p)) {
        if (!(k in s) && !(k === 'withheld' && h)) problems.push(`${where}: unexpected field "${k}"`);
      }
      if (h) {
        if (p.name !== withheldName(s.bib) || p.withheld !== true) problems.push(`${file} ${h.key}: name withheld (${h.reason}) but not redacted in the build output`);
      } else if (p.name !== (cleanCorrectedName(s, status[file]?.[rowKeyAt(i)]) ?? s.name)) {
        problems.push(`${where}: name differs from the source`);
      }
      if (isEmailName(p.name) && !h) problems.push(`${where}: an email address is published as a name`);
    });
  }

  // Every built file: no withheld email value; nothing address-shaped in data.
  const tokenList = [...tokens.keys()];
  for (const rel of walk(distDir)) {
    if (!TEXT_EXT.has(path.extname(rel).toLowerCase())) continue;
    const text = fs.readFileSync(path.join(distDir, rel), 'utf8');
    stats.scannedFiles++; stats.scannedBytes += text.length;
    const lower = text.toLowerCase();
    for (const t of tokenList) {
      if (lower.includes(t)) problems.push(`${rel}: contains the withheld name of ${tokens.get(t)}`);
    }
    if (rel.split(path.sep)[0] === 'data') {
      const n = (text.match(EMAIL_RE) ?? []).length;
      if (n) problems.push(`${rel}: ${n} email address(es) in public data`);
    }
  }
  return { problems: [...new Set(problems)], stats };
}

// ─── CLI ─────────────────────────────────────────────────────────────────────
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const distDir = path.resolve(process.argv[2] ?? path.join(ROOT, 'dist'));
  const { problems, stats } = verifyPublicBuild({ distDir });
  const held = Object.entries(stats.withheld).map(([k, v]) => `${v} ${k}`).join(' · ') || 'none';
  console.log(`verifyPublicBuild: ${stats.files} results files, ${stats.rows.toLocaleString()} rows; withheld ${held}; `
    + `${stats.scannedFiles} built files scanned (${(stats.scannedBytes / 1e6).toFixed(1)} MB)`);
  if (problems.length) {
    console.error(`\n❌ verifyPublicBuild: ${problems.length} problem(s) in ${path.relative(ROOT, distDir) || distDir}. Do not release.`);
    for (const p of problems.slice(0, 50)) console.error(`   ${p}`);
    if (problems.length > 50) console.error(`   … and ${problems.length - 50} more`);
    process.exit(1);
  }
  console.log('✓ no withheld name in the build output; every finish is published');
}
