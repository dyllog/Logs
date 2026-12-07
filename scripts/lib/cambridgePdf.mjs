/**
 * Cambridge Half Marathon, 2011–2018 — every edition held only as an
 * all-results PDF (sporty.co.nz downloads). Three layouts:
 *
 *   2011       one table per distance per GENDER, under headings such as
 *              "10k results - Female" / "Half results -male" (a heading is
 *              repeated at a page break). Rows: Race # · Place · Time · Name,
 *              time printed with dots ("39.53", "1.20.38"). No overall
 *              placing — merged and ordered by time, as Whanganui 2016.
 *   2012       one table, an Event column per row:
 *              Event · Place · Name · Town/City · RaceNumber · Grade · Rank · Time
 *              (Grade is Male/Female; Rank is the gender place).
 *   2013–2018  one table, an Event column per row:
 *              Event · Place · Name · Number · City · Sex · Grade · Gender Rank
 *              · Grade Posn · Time
 *
 * All read with `pdftotext -layout`.
 *
 * EVENTS. Half Marathon Run → half; 10 km → 10k; 5 km → 5k. Every Walk, the
 * wheelchair entry and the 2 km kids' run are excluded. 2013 and 2014 publish
 * their short courses as one "Run/Walk" field — the only field there is for
 * that distance — and those are taken as the 10 km / 5 km, recorded in
 * DATA-SOURCES. 2011 and 2012 name no walk event at all.
 *
 * Splitting is by the per-row Event column (2012–2018), the strongest evidence
 * the splitter has; 2011 is split by its headings.
 */

import { execFileSync } from 'child_process';
import { splitByColumn, splitByHeading } from './splitMultiEvent.mjs';

function layoutLines(pdfPath) {
  const out = execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', pdfPath, '-'], {
    encoding: 'utf8', maxBuffer: 1 << 26,
  });
  return out.replace(/\r\n/g, '\n').split('\n');
}

/** Event label → archive distance. Unknown labels return null and stop the read. */
export function resolveCambridgeEvent(label) {
  const l = label.toLowerCase().replace(/\s+/g, ' ').trim();
  if (/walk$/.test(l) && !/run\/walk/.test(l)) return { exclude: 'walk — different discipline' };
  if (/wheel/.test(l))                           return { exclude: 'wheelchair' };
  if (/^2k kids/.test(l))                        return { exclude: "2 km kids' run" };
  if (/^half marathon( run)?$/.test(l))          return { distKey: 'half' };
  if (/^10km?( run| run\/walk)?$/.test(l))       return { distKey: '10k' };
  if (/^5km?( run| run\/walk)?$/.test(l))        return { distKey: '5k' };
  return null;
}

// ── 2013–2018 ────────────────────────────────────────────────────────────────

const EV = String.raw`(Half Marathon (?:Run|Walk|Wheel\w*)|\d+km? (?:Run\/Walk|Run|Walk)|2k Kids Run)`;
// Number may abut the name ("Leggett-Hilmarsdottir101") and Sex may abut the
// city ("Rd6 TaurangaM") when a column overflows, so neither gap is required.
// Names hold no digits, which is what makes the number a safe anchor.
// The name is optional: 2014's 5 km place 88 (bib 636) was published with no
// name at all. That row is read, and dropped by the converter's no-name rule.
const ROW_1318 = new RegExp(String.raw`^\s*${EV}\s+(\d+)\s+(?:(\D+?)\s*)?(\d+)\s+(.*?)\s*([MF])\s+(.+?)\s+(\d+)\s+(\d+)\s+(\d+:\d\d(?::\d\d)?)\s*$`);
const START_1318 = new RegExp(String.raw`^\s*${EV}\s+\d+\s`);

function tables1318(pdfPath) {
  const rows = [];
  for (const line of layoutLines(pdfPath)) {
    if (!START_1318.test(line)) continue;
    const m = line.match(ROW_1318);
    if (!m) throw new Error(`Cambridge ${pdfPath}: unreadable result row ${JSON.stringify(line.trim())}`);
    const [, event, place, name, bib, , sex, grade, , , time] = m;
    rows.push({
      event, pos: parseInt(place, 10), bibRaw: bib, name: (name ?? '').trim(),
      gender: sex === 'F' ? 'Female' : 'Male',
      // Grade codes (MM40, SW, YM U18, B14 …) are club-style grades, not the
      // archive's age bands; kept only as the gender they state.
      ageGroup: '', club: '', time,
    });
  }
  return splitByColumn(rows, (r) => r.event, resolveCambridgeEvent);
}

// ── 2012 ─────────────────────────────────────────────────────────────────────

const ROW_2012 = /^\s*(Half Marathon|10k|5k)\s+(\d+)\s+(.+?)\s+(\d+)\s+(Male|Female)\s+(\d+)\s+(\d+:\d\d:\d\d)\s*$/;
const START_2012 = /^\s*(Half Marathon|10k|5k)\s+\d+\s/;

// Two rows print name and town with a single space between them; the town is
// the last word, as everywhere else in the file.
const TOWN_ONLY_SINGLE_SPACED = new Set(['Auckland', 'Whangaparaoa']);

function splitNameTown(middle) {
  const parts = middle.trim().split(/\s{2,}/);
  if (parts.length === 2) return parts[0];
  if (parts.length === 1) {
    const words = parts[0].split(' ');
    if (TOWN_ONLY_SINGLE_SPACED.has(words[words.length - 1])) return words.slice(0, -1).join(' ');
    return parts[0]; // no town given
  }
  throw new Error(`Cambridge 2012: cannot separate name from town in ${JSON.stringify(middle)}`);
}

function tables2012(pdfPath) {
  const lines = layoutLines(pdfPath);
  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    if (!START_2012.test(lines[i])) continue;
    let line = lines[i];
    // One 5 km row wraps its name over three lines:
    //   5k  57  Alyssa NO SURNAME (Aspire / Cambridge / Gym)  2130  Female  30  0:40:03
    let j = i;
    while (!ROW_2012.test(line) && j < i + 3) { j++; line += ' ' + lines[j].trim(); }
    const m = line.match(ROW_2012);
    if (!m) throw new Error(`Cambridge 2012: unreadable result row ${JSON.stringify(lines[i].trim())}`);
    i = j;
    const [, event, place, middle, bib, grade, , time] = m;
    let name;
    if (/NO SURNAME/.test(middle)) {
      // Published as "Alyssa NO SURNAME (Aspire Cambridge Gym)": a first name
      // and a gym, no surname. Stored as the first name alone, which the
      // converter then records as an incomplete record.
      name = middle.trim().split(/\s+/)[0];
    } else {
      name = splitNameTown(middle);
    }
    rows.push({
      event, pos: parseInt(place, 10), bibRaw: bib, name,
      gender: grade, ageGroup: '', club: '', time,
    });
  }
  return splitByColumn(rows, (r) => r.event, resolveCambridgeEvent);
}

// ── 2011 ─────────────────────────────────────────────────────────────────────

const HEAD_2011 = /^\s*(10k|half)\s+results\s*-\s*(male|female)\s*$/i;
const ROW_2011 = /^\s*(\d+)\s+(\d+)\s+(\d{1,2})\.(\d\d)(?:\.(\d\d))?\s+(\S.*?)\s*$/;

function resolve2011(label) {
  const m = label.match(/^(10k|half) (male|female)$/);
  if (!m) return null;
  return { distKey: m[1] === 'half' ? 'half' : '10k' };
}

const toSec = (t) => t.split(':').reduce((a, v) => a * 60 + Number(v), 0);

function tables2011(pdfPath) {
  const split = splitByHeading(
    layoutLines(pdfPath),
    (line) => {
      const m = line.match(HEAD_2011);
      return m ? `${m[1].toLowerCase()} ${m[2].toLowerCase()}` : null;
    },
    resolve2011,
    (line) => {
      const m = line.match(ROW_2011);
      if (!m) return null; // DNS / DNF lines carry no place and are not results
      const [, bib, place, a, b, c, name] = m;
      const time = c === undefined ? `${a}:${b}` : `${a}:${b}:${c}`;
      return { pos: parseInt(place, 10), bibRaw: bib, name, gender: '', ageGroup: '', club: '', time };
    },
  );
  // A heading repeated after a page break is the same table continuing.
  const byLabel = new Map();
  for (const t of split) {
    if (byLabel.has(t.label)) byLabel.get(t.label).rows.push(...t.rows);
    else byLabel.set(t.label, { ...t, rows: [...t.rows] });
  }
  // Merge each distance's men's and women's tables into one, in time order.
  const out = [];
  const merged = new Map();
  for (const t of byLabel.values()) {
    if (!t.distKey) { out.push(t); continue; }
    t.rows.forEach((r, i) => {
      if (r.pos !== i + 1) throw new Error(`Cambridge 2011 "${t.label}": row ${i + 1} prints place ${r.pos} — per-gender places must run 1..n`);
    });
    const gender = /female$/.test(t.label) ? 'Female' : 'Male';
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
    if (m.parts.length !== 2) throw new Error(`Cambridge 2011 ${m.distKey}: expected a men's and a women's table, found ${m.parts.length}`);
    m.rows.sort((a, b) => toSec(a.time) - toSec(b.time)); // stable: ties keep read order
    m.rows.forEach((r, i) => { r.pos = i + 1; });
    m.label = `${m.parts.join(' + ')} → overall order derived from time`;
    delete m.parts;
  }
  return out;
}

/** The converter's `pdf.reader` for a given year: a `split(pdfPath)` returning tables. */
export function cambridgeReader(year) {
  if (year === 2011) return { split: tables2011 };
  if (year === 2012) return { split: tables2012 };
  if (year >= 2013 && year <= 2018) return { split: tables1318 };
  throw new Error(`Cambridge: no PDF layout known for ${year}`);
}
