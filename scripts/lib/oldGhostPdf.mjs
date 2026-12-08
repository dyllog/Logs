/**
 * Old Ghost Ultra 2016–2017 — "All Results" PDFs (split-timing reports), read
 * with `pdftotext -layout`. No CSV exists for these years.
 *
 * The runners are grouped by category under a heading line ("Open Male",
 * "Vet Female", "Super Vet Male" …; 2016 also "Relay"). Columns:
 *
 *   ID · Name · five split legs (place, time) · Overall (place, time) · Category place
 *
 * Only the Overall place and time and the category are taken: the overall
 * place is the published leaderboard across every category. "=" marks a
 * shared place. DNF rows have no overall time and are not results. The relay
 * section is excluded (individual-results archive).
 *
 * Returns the table as the trail converter's CSV parser would: a header row
 * then one row per finisher, so the converter's checks apply unchanged.
 */

import { execFileSync } from 'child_process';

const CATEGORY = /^(Open|Vet|Super Vet) (Male|Female)$|^Relay$/;
// …  Overall place [=]  Overall time  Category place
const ROW = /^\s*(\d+)\s+(\S.*?)\s{2,}.*?\s(\d+)=?\s+(\d{1,2}:\d\d:\d\d)\s+(\d+)=?\s*$/;
const DNF = /\bDNF\b/;

export function readOldGhostPdf(pdfPath) {
  const text = execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', pdfPath, '-'], {
    encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'],
  });
  const table = [['Position', 'Name', 'Bib', 'Time', 'Category', 'Gender']];
  let cat = null;
  const seenCats = [];
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    const c = line.match(CATEGORY);
    if (c) { cat = c[0]; seenCats.push(cat); continue; }
    if (!/^\d+\s+\S/.test(line)) continue;          // headings, page furniture
    if (!cat) throw new Error(`Old Ghost ${pdfPath}: result row before any category heading: ${line}`);
    if (cat === 'Relay') continue;
    if (DNF.test(line)) continue;
    const m = raw.match(ROW);
    if (!m) throw new Error(`Old Ghost ${pdfPath}: unreadable row in "${cat}": ${line}`);
    const [, id, name, place, time] = m;
    const [, band, gender] = cat.match(CATEGORY);
    table.push([place, name.trim(), id, time, band, gender]);
  }
  if (table.length < 2) throw new Error(`Old Ghost ${pdfPath}: no rows read`);
  // The table is in category order; the converter wants overall order.
  const body = table.slice(1).sort((a, b) => Number(a[0]) - Number(b[0]));
  console.log(`  ${pdfPath.split('/').pop()}: ${body.length} finishers from ${[...new Set(seenCats)].join(', ')}`);
  return [table[0], ...body];
}
