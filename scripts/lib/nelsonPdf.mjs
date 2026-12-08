/**
 * The Nelson Half Festival of Running — results PDFs printed by Sportscore
 * (Athletics Nelson): "All Results" for 2017, 2018 and 2023–2025, and
 * per-event files for the 2022 half and 10 km. Read with `pdftotext -layout`.
 *
 * Each event is a table under its name ("Half Marathon Run", "10km Walk",
 * "5km Fun Run & Walk - TBI Health" …), the name repeated at the top of every
 * page. Columns:
 *
 *   Place · Race No · Name · [Region] · Gender · Division · [DivP] · Time
 *
 * Region appears from 2024; DivP (division place) in every year but 2023.
 * Both are read from each page's header line, which is what decides how a row
 * is split — a division such as "F60 - 69" next to a DivP is otherwise
 * ambiguous.
 *
 * A tie prints "=" in place of the place: it shares the place of the row above.
 *
 * EVENTS. Half Marathon Run → half; 10km Run → 10k. Walks are excluded. The
 * 5 km and 2.5 km fun runs are excluded: they are fun runs, and from 2023 a
 * single "Fun Run & Walk" field with walkers mixed in (see TODO).
 */

import { execFileSync } from 'child_process';
import { splitByHeading } from './splitMultiEvent.mjs';

function layoutLines(pdfPath) {
  const out = execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', pdfPath, '-'], {
    encoding: 'utf8', maxBuffer: 1 << 26,
  });
  return out.replace(/\r\n/g, '\n').split('\n');
}

const HEADING = /^\s*(Half Marathon (?:Run|Walk)|10km (?:Run|Walk)|(?:2\.5|5)km Fun (?:Run|Walk)(?: & Walk)?)(?:\s*-\s*TBI Health)?\s*$/i;
const COLUMN_HEADER = /^\s*Place\s+Race No\s+Name\b/;

/** Event name → archive distance. Unknown names return null and stop the read. */
export function resolveNelsonEvent(label) {
  const l = label.toLowerCase();
  if (/walk$/.test(l) && !/fun run & walk/.test(l)) return { exclude: 'walk — different discipline' };
  if (/fun run/.test(l))            return { exclude: 'fun run' };
  if (l === 'half marathon run')    return { distKey: 'half' };
  if (l === '10km run')             return { distKey: '10k' };
  return null;
}

const TIME = String.raw`(\d{1,2}:\d\d(?::\d\d)?(?:\.\d+)?)`;  // 2022 10 km prints hundredths

function makeReader(pdfPath) {
  let cols = null;   // { region, divP } from the latest column header
  let lastPos = 0;
  const unread = [];

  const headingOf = (line) => {
    if (COLUMN_HEADER.test(line)) {
      cols = { region: /\bRegion\b/.test(line), divP: /\bDivP\b/.test(line) };
      return null;
    }
    const m = line.match(HEADING);
    return m ? m[1].replace(/\s+/g, ' ').trim() : null;
  };

  const parseRow = (line) => {
    if (!/^\s*(=|\d+)\s+\d+\s+\S/.test(line)) return null; // furniture, blank
    if (!cols) throw new Error(`Nelson ${pdfPath}: result row before any column header`);
    const re = new RegExp(String.raw`^\s*(=|\d+)\s+(\d+)\s+(.+?)\s+(Male|Female)\s+(\S.*?)\s+`
      + (cols.divP ? String.raw`(\d+)\s+` : '') + TIME + String.raw`\s*$`);
    const m = line.match(re);
    if (!m) { unread.push(line.trim()); return { unread: line.trim() }; }
    const [, place, bib, middle, gender, division] = m;
    const time = m[m.length - 1];
    let name = middle.trim();
    if (cols.region) {
      // Name and region are separate columns, two or more spaces apart; the
      // region is the last of them. A name can itself be column-spaced
      // ("Tania        Gardner   Nelson"), so everything before the region
      // is the name. A region left blank leaves the name alone.
      const parts = name.split(/\s{2,}/);
      if (parts.length >= 2) name = parts.slice(0, -1).join(' ');
    } else if (/\s{2,}/.test(name)) {
      throw new Error(`Nelson ${pdfPath}: unexpected column gap in name ${JSON.stringify(middle)}`);
    }
    const tie = place === '=';
    const pos = tie ? lastPos : parseInt(place, 10);
    lastPos = pos;
    return {
      pos, tie, bibRaw: bib, name, gender,
      // Divisions are age bands ("M40 - 49", "F20-39") or junior grades
      // ("Junior-Male", "Jnr-Male"); the latter carry no age band.
      ageGroup: /\d/.test(division) ? division : '',
      club: '', time,
    };
  };

  return { headingOf, parseRow };
}

const toSec = (x) => x.split(':').reduce((a, v) => a * 60 + Number(v), 0);

function tables(pdfPath) {
  const { headingOf, parseRow } = makeReader(pdfPath);
  const split = splitByHeading(layoutLines(pdfPath), headingOf, resolveNelsonEvent, parseRow);
  // The event name is repeated at the top of each page: same table, continuing.
  const byLabel = new Map();
  for (const t of split) {
    if (byLabel.has(t.label)) byLabel.get(t.label).rows.push(...t.rows);
    else byLabel.set(t.label, { ...t, rows: [...t.rows] });
  }
  const out = [...byLabel.values()];
  for (const t of out) {
    const bad = t.rows.filter((r) => r.unread);
    if (bad.length && t.distKey) throw new Error(`Nelson ${pdfPath} "${t.label}": unreadable result row ${JSON.stringify(bad[0].unread)}`);
    t.rows = t.rows.filter((r) => !r.unread);
    if (!t.distKey) continue;
    // Places rise 1..n; a tie repeats the place above and the next row
    // resumes at its sequence number. Anything else is reported (gaps) or
    // stops the read (a place or time going backwards).
    const notes = [];
    let run = 0;
    t.rows.forEach((r, i) => {
      const prev = t.rows[i - 1];
      if (!prev) { if (r.pos !== 1) throw new Error(`Nelson ${pdfPath} "${t.label}": first row prints place ${r.pos}`); run = 1; return; }
      if (r.pos < prev.pos) throw new Error(`Nelson ${pdfPath} "${t.label}": row ${i + 1} prints place ${r.pos} after ${prev.pos}`);
      if (toSec(r.time) < toSec(prev.time)) throw new Error(`Nelson ${pdfPath} "${t.label}": row ${i + 1} (${r.time}) is faster than the row above (${prev.time})`);
      if (r.pos === prev.pos) {
        if (r.time !== prev.time) notes.push(`place ${r.pos} shared by ${prev.time} and ${r.time}`);
        run++;
        return;
      }
      if (r.pos !== prev.pos + run) notes.push(`${prev.pos} → ${r.pos}`);
      run = 1;
    });
    if (notes.length) console.log(`  ${pdfPath.split('/').pop()} "${t.label}": published places — ${notes.join('; ')} — kept as printed`);
  }
  return out;
}

/** The converter's `pdf.reader`: a `split(pdfPath)` returning tables. */
export function nelsonReader() {
  return { split: tables, placesChecked: true };
}
