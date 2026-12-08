/**
 * Whanganui Three Bridges, 2016 — the one edition held only as a PDF.
 *
 * "2016 Pak'nSave Whanganui 3 Bridges Marathon Results": one table per race
 * per gender, each under a heading such as
 *
 *   Race 4 - Property Brokers Half Marathon Run - Men
 *   Race 6 - Unichem Whanganui 10km Run - Women(10.5km)1/4 Marathon
 *
 * EXTRACTION MODE. Unlike Taupō, this layout must be read with `-layout`:
 * `-raw` bunches headings together away from their tables (three headings in
 * a row, then rows that belong to the first), which would attribute results to
 * the wrong race. `-layout` keeps each heading directly above its table.
 *
 * PER-GENDER STANDINGS. Places are published separately for men and women and
 * there is no overall placing. The archive's `pos` is an overall finishing
 * position, so each race's two tables are merged and ordered by time. That
 * order is DERIVED, not published — recorded in DATA-SOURCES. Each gender
 * table's own places are checked to run 1..n before merging, and runners with
 * equal times keep the order they were read in (men's table first).
 *
 * What is ingested and what is not:
 *   Race 2 Marathon Run          → mar
 *   Race 4 Half Marathon Run     → half
 *   Race 6 10km Run (10.5 km)    → quarter (the heading itself says 10.5 km,
 *                                  1/4 marathon — the archive's existing key)
 *   Race 7 5km Fun Run           → 5k
 *   every Walk table             → excluded (different discipline)
 *   Race 5 Corporate Relay       → excluded (team results, not individuals)
 * Two unplaced lines are also left out: Damien Wood, "All Distances 80.0km"
 * (11.32.16, an ultra across every event, not a finish in any one), and a bare
 * "1:20:35 422" with no place and no name after the 10 km women's table.
 */

import { execFileSync } from 'child_process';

/** Every line of the PDF in layout mode — see EXTRACTION MODE above. */
export function wh2016Lines(pdfPath) {
  const out = execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', pdfPath, '-'], {
    encoding: 'utf8', maxBuffer: 1 << 26,
  });
  return out.replace(/\r\n/g, '\n').split('\n');
}

const HEADING_RE = /^\s*(Race \d+ - .+?)\s*$/;

/** The heading text (spaces collapsed) for a table header line, else null. */
export function wh2016HeadingOf(line) {
  const m = line.match(HEADING_RE);
  return m ? m[1].replace(/\s+/g, ' ') : null;
}

/** Heading → what the archive does with it. Anything unmatched halts the read. */
export function resolveWh2016Heading(label) {
  const l = label.toLowerCase();
  if (/corporate relay/.test(l)) return { exclude: 'relay — team results, not individuals' };
  if (/\bwalk\b/.test(l))        return { exclude: 'walk — different discipline' };
  if (!/\brun\b/.test(l))        return null;
  if (!/ - (men|women)\b/.test(l)) return null;
  if (/half marathon run/.test(l)) return { distKey: 'half' };
  if (/marathon run/.test(l))      return { distKey: 'mar' };
  if (/10km run/.test(l))          return { distKey: 'quarter' };
  if (/5km fun run/.test(l))       return { distKey: '5k' };
  return null;
}

const ROW_RE = /^\s*(\d+)\s+(\d{1,2}:\d{2}:\d{2})\s+(\d+)\s+(\S.*?)\s*$/;

/** One placed result row. Name columns (first, last) are joined with one space. */
export function parseWh2016Row(line) {
  const m = line.match(ROW_RE);
  if (!m) return null;
  return {
    pos:      parseInt(m[1], 10),
    bibRaw:   m[3],
    name:     m[4].split(/\s{2,}/).join(' '),
    gender:   '',
    ageGroup: '',
    club:     '',
    time:     m[2],
  };
}

const toSec = (t) => t.split(':').reduce((a, v) => a * 60 + Number(v), 0);

/**
 * Merge each race's men's and women's tables into one, in time order, with
 * overall positions. Excluded tables pass through untouched so the split
 * report still shows them.
 */
export function combineWh2016Tables(tables) {
  const out = [];
  const merged = new Map();
  for (const t of tables) {
    if (!t.distKey) { out.push(t); continue; }
    const gender = / - women\b/i.test(t.label) ? 'Female' : 'Male';
    t.rows.forEach((r, i) => {
      if (r.pos !== i + 1) {
        throw new Error(`Whanganui 2016 "${t.label}": row ${i + 1} prints place ${r.pos} — `
          + `per-gender places must run 1..n before tables are merged`);
      }
    });
    if (!merged.has(t.distKey)) {
      const m = { evidence: t.evidence, label: '', rows: [], distKey: t.distKey, parts: [] };
      merged.set(t.distKey, m);
      out.push(m);
    }
    const m = merged.get(t.distKey);
    m.parts.push(`${t.label} (${t.rows.length})`);
    for (const r of t.rows) m.rows.push({ ...r, gender });
  }
  for (const m of merged.values()) {
    if (m.parts.length !== 2) {
      throw new Error(`Whanganui 2016 ${m.distKey}: expected a men's and a women's table, found ${m.parts.length}`);
    }
    m.rows.sort((a, b) => toSec(a.time) - toSec(b.time)); // stable: ties keep read order
    m.rows.forEach((r, i) => { r.pos = i + 1; });
    m.label = `${m.parts.join(' + ')} → overall order derived from time`;
    delete m.parts;
  }
  return out;
}
