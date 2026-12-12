/**
 * publicData.mjs — the publication boundary between the archive and the site.
 * ─────────────────────────────────────────────────────────────────────────────
 * public/data/results-*.json is the converted archive: restricted source data,
 * kept exactly as the organiser published it, read by every generate step and
 * by the corrections layer. The production build does NOT copy it verbatim.
 * writePublicDir() copies the public directory into the build output and
 * writes every results file through publicRows() (src/lib/resultStatus.mjs),
 * so a withheld name never reaches a public asset while the finish (position,
 * bib, time and every other field) is still published.
 *
 * Used by the Vite plugin in scripts/lib/vitePublicData.mjs (build output and
 * dev server) and by the release check, scripts/verifyPublicBuild.mjs.
 * Design: docs/public-data-privacy.md.
 *
 * Nothing here prints a name: messages name the file and row key only.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { publicRows } from '../../src/lib/resultStatus.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const STATUS_PATH = path.join(ROOT, 'src', 'data', 'resultStatus.json');

/** A results file (projected on publication): data/results-*.json. */
export const isResultsFile = (rel) => /^data\/results-[^/]+\.json$/.test(rel.split(path.sep).join('/'));

/** resultStatus.json's per-file entries; empty when it has not been built (the email rule still applies). */
export function loadStatus(p = STATUS_PATH) {
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')).files ?? {} : {};
}

/**
 * The public bytes of one results file. Returns null when the projection
 * changes nothing, so the caller can copy the source bytes unchanged.
 */
export function projectResultsFile(srcPath, status) {
  const rows = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
  const out = publicRows(rows, status[path.basename(srcPath)]);
  if (!Array.isArray(rows) || out.every((r, i) => r === rows[i])) return null;
  return JSON.stringify(out);
}

/** Every file under dir, as paths relative to it. */
export function walk(dir, base = dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, base, acc);
    else if (ent.isFile()) acc.push(path.relative(base, p));
  }
  return acc;
}

/**
 * Copy publicDir into outDir, projecting every results file. A raw results
 * file is never written to outDir, not even for a moment.
 * Returns { files, projected, redactedRows }.
 */
export function writePublicDir({ publicDir, outDir, status = loadStatus() }) {
  let projected = 0, redactedRows = 0;
  const files = walk(publicDir);
  for (const rel of files) {
    const src = path.join(publicDir, rel);
    const dst = path.join(outDir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const body = isResultsFile(rel) ? projectResultsFile(src, status) : null;
    if (body == null) { fs.copyFileSync(src, dst); continue; }
    fs.writeFileSync(dst, body);
    projected++;
    redactedRows += JSON.parse(body).filter(r => r.withheld).length;
  }
  return { files: files.length, projected, redactedRows };
}
