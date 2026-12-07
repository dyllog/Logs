/**
 * North Shore Marathon (Auckland) — RaceResult "Finisher List" PDFs: one per
 * event for 2019 (half, quarter, 5 km), one for all events 2022–2025. Read
 * with `pdftotext -layout`.
 *
 * Each event is a table under its name ("Marathon", "Half Marathon Run",
 * "Quarter Marathon Walk", "Kids Marathon Mile" …). Columns:
 *
 *   Place. · Bib · Name · Gender (gender place) · AG (AG place) · Team · times
 *
 * The two time columns are "Official" (gun) and "Net", in either order; each
 * page's column header says which, and it can change between files. 2023
 * prints Official only. 2024's Net column is cut to one digit of seconds
 * ("2:50:2") and is not used.
 *
 * Narrow columns lose their labels: "Male" with no gender place, an AG
 * column of just "(1)" (2022's 5 km). Official pacers appear as entrants
 * named "Pacer 04:15:00" with gender "Pacer"; they are rows with no person,
 * and are dropped (their places stay published, so the runners keep theirs).
 *
 * EVENTS. Marathon → mar; Half Marathon Run → half; Quarter Marathon Run →
 * quarter; 5km Run → 5k. Walks and the kids' mile are excluded.
 */

import { execFileSync } from 'child_process';
import { splitByHeading } from './splitMultiEvent.mjs';

function layoutLines(pdfPath) {
  const out = execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', pdfPath, '-'], {
    encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'],
  });
  return out.replace(/\r\n/g, '\n').split('\n');
}

const HEADING = /^\s*(Marathon|(?:Half|Quarter) Marathon (?:Run|Walk)|5km (?:Run|Walk)|Kids Marathon Mile)\s*$/;
const COLUMN_HEADER = /^\s*Plac?\s+Bib\s+Name\b/;

/** Event name → archive distance. Unknown names return null and stop the read. */
export function resolveNorthShoreEvent(label) {
  if (/walk$/i.test(label))            return { exclude: 'walk — different discipline' };
  if (/^kids/i.test(label))            return { exclude: "kids' mile" };
  if (label === 'Marathon')            return { distKey: 'mar' };
  if (label === 'Half Marathon Run')   return { distKey: 'half' };
  if (label === 'Quarter Marathon Run') return { distKey: 'quarter' };
  if (label === '5km Run')             return { distKey: '5k' };
  return null;
}

const ROW = /^\s*(\d+)\.\s+(\d+)\s+(.*?)\s+((?:\d+:)?\d{1,2}:\d{1,2})(?:\s+((?:\d+:)?\d{1,2}:\d{1,2}))?\s*$/;
// Gender column: a word, its place optional; or a bare place where the word
// was cut off.
const GENDER = /\s(Male|Female|Pacer)(?:\s*\(\d+\))?(?=\s|$)/;

function makeReader(pdfPath) {
  let order = null; // e.g. ['official', 'net'] from the latest column header

  const headingOf = (line) => {
    if (COLUMN_HEADER.test(line)) {
      const o = line.search(/\bOfficial\b/), n = line.search(/\bNet\b/);
      if (o < 0) throw new Error(`North Shore ${pdfPath}: column header without Official: ${line.trim()}`);
      order = n < 0 ? ['official'] : (o < n ? ['official', 'net'] : ['net', 'official']);
      return null;
    }
    const m = line.match(HEADING);
    return m ? m[1] : null;
  };

  const parseRow = (line) => {
    if (!/^\s*\d+\.\s/.test(line)) return null; // furniture, DNF lines
    const m = line.match(ROW);
    if (!m) return { unread: line.trim() };
    const [, place, bib, middle, t1, t2] = m;
    const times = t2 ? [t1, t2] : [t1];
    if (!order) throw new Error(`North Shore ${pdfPath}: result row before any column header`);
    if (times.length !== order.length) return { unread: line.trim() };
    const official = times[order.indexOf('official')];
    const net = order.includes('net') ? times[order.indexOf('net')] : '';

    let name, gender = '', ageGroup = '', club = '';
    const g = (' ' + middle).match(GENDER);
    if (g) {
      name = (' ' + middle).slice(0, g.index).trim();
      gender = g[1];
      const rest = (' ' + middle).slice(g.index + g[0].length).trim();
      // AG then team, two or more spaces apart: "Male 40-44 (2)   Matsumoto City Hall RC"
      const ag = rest.match(/^((?:Male|Female|Pacer)?[^()]*?)\s*\((\d+)\)\s*(.*)$/);
      if (ag) { ageGroup = ag[1].trim(); club = ag[3].trim(); }
      else club = rest;
    } else {
      // No gender word: the name is the first column, two or more spaces on.
      name = middle.split(/\s{2,}/)[0].trim();
    }
    if (gender === 'Pacer' || /^pacer\b/i.test(name)) return { pacer: true, pos: parseInt(place, 10) };
    return {
      pos: parseInt(place, 10), bibRaw: bib, name,
      gender: gender || '', ageGroup: /\d/.test(ageGroup) || /under/i.test(ageGroup) ? ageGroup : '',
      club, time: official,
      // A Net cut to one digit of seconds (2024) is not a time.
      netTime: /:\d\d$/.test(net) ? net : '',
    };
  };

  return { headingOf, parseRow };
}

const toSec = (x) => x.split(':').reduce((a, v) => a * 60 + Number(v), 0);

function tables(pdfPath) {
  const { headingOf, parseRow } = makeReader(pdfPath);
  const split = splitByHeading(layoutLines(pdfPath), headingOf, resolveNorthShoreEvent, parseRow);
  const byLabel = new Map();
  for (const t of split) {
    if (byLabel.has(t.label)) byLabel.get(t.label).rows.push(...t.rows);
    else byLabel.set(t.label, { ...t, rows: [...t.rows] });
  }
  const out = [...byLabel.values()];
  for (const t of out) {
    const bad = t.rows.filter((r) => r.unread);
    if (bad.length && t.distKey) throw new Error(`North Shore ${pdfPath} "${t.label}": unreadable result row ${JSON.stringify(bad[0].unread)}`);
    const pacers = t.rows.filter((r) => r.pacer);
    t.rows = t.rows.filter((r) => !r.unread);
    if (!t.distKey) { t.rows = t.rows.filter((r) => !r.pacer); continue; }
    // Places must run 1..n (pacers included, as published) with no repeats.
    t.rows.forEach((r, i) => {
      if (r.pos !== i + 1) throw new Error(`North Shore ${pdfPath} "${t.label}": row ${i + 1} prints place ${r.pos}`);
    });
    t.rows = t.rows.filter((r) => !r.pacer);
    if (pacers.length) console.log(`  ${pdfPath.split('/').pop()} "${t.label}": ${pacers.length} pacer row(s) dropped (places ${pacers.map((p) => p.pos).join(', ')} stay published)`);
    // Which time the places follow.
    let invOfficial = 0, invNet = 0;
    for (let i = 1; i < t.rows.length; i++) {
      if (toSec(t.rows[i].time) < toSec(t.rows[i - 1].time)) invOfficial++;
      const a = t.rows[i - 1].netTime, b = t.rows[i].netTime;
      if (a && b && toSec(b) < toSec(a)) invNet++;
    }
    t.label += ` (order inversions: official ${invOfficial}, net ${invNet})`;
  }
  return out;
}

/** The converter's `pdf.reader`: a `split(pdfPath)` returning tables. */
export function northShoreReader() {
  return { split: tables, placesChecked: true };
}
