/**
 * The archive's category band standard (World Athletics / AIMS 5-year bands),
 * applied by the converters as they write each file.
 *
 * This module used to rewrite every public/data/results-*.json in place when run
 * directly. That pass is retired: stored data is written only by the converters,
 * so a re-conversion reproduces what is published.
 *
 * Standard output bands:
 *   M/W Elite
 *   M/W 18–19
 *   M/W 20–24  25–29  30–34  35–39  40–44  45–49  50–54  55–59  60–64  65–69  70–74  75+
 *
 * Broad historical bands that span multiple standard bands (e.g. "M 20–39") are kept as-is
 * because we lack individual birth years to split them.
 */

import catCodes from './lib/categoryCodes.cjs';

const { decodePackedCat } = catCodes;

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

  // "Under 20" / "U20" → 18–19
  if (/^(under\s*20|u\s*20)$/i.test(rest)) return `${g} 18–19`;

  // Normalise hyphen-minus to en-dash throughout
  rest = rest.replace(/-/g, '–');

  // 15–19, 16–19 → 18–19
  if (/^1[456]–19$/.test(rest)) return `${g} 18–19`;

  // Any sub-18 start to 34 → 18–34 (historical broad band, retain)
  if (/^\d{1,2}–34$/.test(rest) && parseInt(rest, 10) < 18) return `${g} 18–34`;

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
