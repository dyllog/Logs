/**
 * Normalise all result JSON files to the World Athletics / AIMS 5-year band standard.
 *
 * Standard output bands:
 *   M/W Elite
 *   M/W youth bands as published (0–19, 16–19, 16–34 …)
 *   M/W 20–24  25–29  30–34  35–39  40–44  45–49  50–54  55–59  60–64  65–69  70–74  75+
 *
 * Broad historical bands that span multiple standard bands (e.g. "M 20–39") are kept as-is
 * because we lack individual birth years to split them.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import catCodes from './lib/categoryCodes.cjs';

const { decodePackedCat } = catCodes;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'public', 'data');

export function normalizeCat(cat) {
  if (!cat || cat === '—') return cat;

  // Archive-wide safety net: if a packed timing code (e.g. "M3039") ever leaks
  // through a converter, decode it here rather than passing it through raw.
  const packed = decodePackedCat(cat);
  if (packed) return packed;

  const m = cat.match(/^([MW])\s+(.+)$/);
  if (!m) return cat;
  const g = m[1];
  let rest = m[2].trim();

  // A packed code that picked up a separating space — "M 7099" rather than
  // "M7099". decodePackedCat above anchors on no space, so these slipped past
  // the safety net and reached the age-grader as an unreadable band (141
  // Devonport rows). Four bare digits after a gender letter is not a band in
  // any convention the archive uses, so this is unambiguous rather than a
  // guess; it decodes by exactly the same spec.
  if (/^\d{4}$/.test(rest)) {
    const repacked = decodePackedCat(`${g === 'W' ? 'F' : 'M'}${rest}`);
    if (repacked) return repacked;
  }

  if (/^elite$/i.test(rest)) return `${g} Elite`;
  if (/^open$/i.test(rest))  return `${g} Open`;

  // "Under 20" / "U20" → 0–19, as the road converters write it.
  if (/^(under\s*20|u\s*20)$/i.test(rest)) return `${g} 0–19`;

  // Normalise hyphen-minus to en-dash throughout
  rest = rest.replace(/-/g, '–');

  // Youth bands are kept as published (decided 11 Dec 2026). "16–19" and
  // "16–34" used to be clamped to "18–19" / "18–34", which said 16- and
  // 17-year-olds were adults; World Athletics' own age groups start at U18
  // and U20, so a band that admits 16-year-olds is a real band.

  // 75–xx, 76–xx → 75+
  if (/^7[56]–\d+$/.test(rest)) return `${g} 75+`;

  // 80–xx, 85–xx, 90–xx → 75+
  if (/^[89]\d–/.test(rest)) return `${g} 75+`;

  // 80+, 85+, 90+ → 75+
  if (/^[89]\d\+$/.test(rest)) return `${g} 75+`;

  // Already "75+"
  if (rest === '75+') return `${g} 75+`;

  // All other bands: return with normalised en-dash
  return `${g} ${rest}`;
}

// ── Apply to every JSON file in public/data ───────────────────────────────────
//
// Converters import this module for `normalizeCat` alone. Run directly, it is
// a READ-ONLY report: how many stored rows the band pass would still change.
// It used to rewrite public/data/results-*.json in place, which left stored
// bands that no converter reproduces (Hawke's Bay / Queenstown "16–19" kept as
// "18–19"). public/data changes only through a converter re-run now.

const isDirectRun = process.argv[1]
  && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));

if (isDirectRun) {
  let total = 0;
  const files = fs.readdirSync(dataDir).filter(f => f.startsWith('results-') && f.endsWith('.json'));
  for (const file of files) {
    const rows = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
    if (!Array.isArray(rows)) continue;
    const n = rows.filter(r => normalizeCat(r.cat) !== r.cat).length;
    if (n) { console.log(`  ${file}: ${n} rows differ from the band pass`); total += n; }
  }
  console.log(`\n${total} rows across ${files.length} files differ from the band pass (nothing written).`);
}
