/**
 * South Island Half Marathon (Ashburton), 2017–2022 — each edition held
 * only as an "Overall Results" PDF. One layout throughout, read with
 * `pdftotext -layout`:
 *
 *   Name · Time · Placing
 *
 * under section headings naming the field:
 *
 *   1/2 Marathon - 21km - Runners | Hybrid | Walkers
 *   1/6 Marathon - 7km - Runners | Walkers        (2017–2018)
 *   7km - Runners | Walkers                        (2019–2022)
 *   Kidz Dash - 3km / 1.5km
 *
 * Every section is its own leaderboard: places restart at 1st in each. The
 * half marathon is "1/2 Marathon - 21km - Runners" plus "- Hybrid" (run/walk),
 * bundled into one field and placed by time (see the end of tables()).
 * Walkers, the 7 km and the kids' dash are not taken.
 *
 * 2020's sections are headed "Virtual & Actual …": virtual entrants, who ran
 * wherever they chose, are listed among those who ran the course, and nothing
 * in the file tells them apart. Those tables are not attributed (see TODO).
 *
 * Quirks:
 *   - 2017 prints times as minutes:seconds ("74:57" = 1:14:57) and spaces the
 *     first name from the surname in columns ("Ben       Twyman").
 *   - 2019 pads hours ("01:18:23").
 *   - Ties print "54th equal".
 *   - A heading is repeated after a page break (2020's runners); a repeated
 *     heading continues the same table.
 *   - DNF / "No Time" lines have no placing and are not results.
 */

import { execFileSync } from 'child_process';
import { splitByHeading } from './splitMultiEvent.mjs';

function layoutLines(pdfPath) {
  const out = execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', pdfPath, '-'], {
    encoding: 'utf8', maxBuffer: 1 << 26,
  });
  return out.replace(/\r\n/g, '\n').split('\n');
}

const HEADING = /^\s*((?:Virtual & Actual\s+)?(?:1\/2 Marathon - 21km|1\/6 Marathon - 7km|7km)\s*-\s*(?:Runners|Walkers|Hybrid)|Kidz Dash - [\d.]+km)\s*$/i;

/** Section heading → archive distance. Unknown headings return null and stop the read. */
export function resolveSouthIslandSection(label) {
  const l = label.toLowerCase().replace(/\s+/g, ' ').trim();
  if (/^virtual & actual/.test(l)) return { exclude: 'virtual and on-course entrants mixed, not told apart' };
  if (/^kidz dash/.test(l))         return { exclude: "kids' dash" };
  if (/7km/.test(l))                return { exclude: '7 km — not an archived distance' };
  if (/- walkers$/.test(l))         return { exclude: 'walk — different discipline' };
  // Hybrid (run/walk) is bundled with the runners (Dylan, 2026-12-06), as
  // the 2023–25 CSVs already place them on one leaderboard.
  if (/^1\/2 marathon - 21km - hybrid$/.test(l)) return { distKey: 'half' };
  if (/^1\/2 marathon - 21km - runners$/.test(l)) return { distKey: 'half' };
  return null;
}

const ROW = /^\s*(\S.*?)\s{2,}(\d{1,3}:\d\d(?::\d\d)?)\s+(\d+)(?:st|nd|rd|th)(\s+equal)?\s*$/i;
// Anything else carrying a clock time is a result row this reader failed to
// read, and must stop the read rather than vanish.
const LOOKS_LIKE_RESULT = /\d:\d\d/;

function parseRow(line) {
  const m = line.match(ROW);
  if (!m) {
    // Kept as unread: fatal in a table that is taken, ignored in one that is
    // not (2019's kids' dash prints a stray column of bare times).
    if (LOOKS_LIKE_RESULT.test(line)) return { unread: line.trim() };
    return null; // blank, page furniture, DNF / No Time
  }
  const [, name, time, place, equal] = m;
  return {
    pos: parseInt(place, 10), bibRaw: '', name: name.replace(/\s+/g, ' ').trim(),
    gender: '', ageGroup: '', club: '', time, tie: !!equal,
  };
}

function tables(pdfPath) {
  const split = splitByHeading(
    layoutLines(pdfPath),
    (line) => { const m = line.match(HEADING); return m ? m[1].replace(/\s+/g, ' ').trim() : null; },
    resolveSouthIslandSection,
    parseRow,
  );
  // A heading repeated after a page break is the same table continuing.
  const byLabel = new Map();
  for (const t of split) {
    if (byLabel.has(t.label)) byLabel.get(t.label).rows.push(...t.rows);
    else byLabel.set(t.label, { ...t, rows: [...t.rows] });
  }
  // Places rise down the table. A tie prints the same place on each tied row
  // ("54th equal") and the next row resumes at its sequence number. The
  // places were set by hand and are not always consistent: 2017's runners
  // skip 144th, and print "355th equal" on 178:17 and 179:12 (the 178:17
  // above them is 354th). The printed order and places are the published
  // leaderboard and are kept as printed; every departure from a clean
  // sequence is reported. A place that goes DOWN, or a time that is faster
  // than the row above it, is not a leaderboard and stops the read.
  const toSec = (x) => x.split(':').reduce((a, v) => a * 60 + Number(v), 0);
  const out = [...byLabel.values()];
  for (const t of out) {
    const unread = t.rows.filter((r) => r.unread);
    if (unread.length && t.distKey) throw new Error(`South Island ${pdfPath} "${t.label}": unreadable result row ${JSON.stringify(unread[0].unread)}`);
    t.rows = t.rows.filter((r) => !r.unread);
    const notes = [];
    let run = 0; // rows sharing the previous row's place
    t.rows.forEach((r, i) => {
      const prev = t.rows[i - 1];
      if (!prev) { if (r.pos !== 1) throw new Error(`South Island ${pdfPath} "${t.label}": first row prints place ${r.pos}`); run = 1; return; }
      if (r.pos < prev.pos) throw new Error(`South Island ${pdfPath} "${t.label}": row ${i + 1} prints place ${r.pos} after ${prev.pos}`);
      if (t.distKey && toSec(r.time) < toSec(prev.time)) {
        // The Hybrid places are re-derived from time when bundled, so an
        // out-of-order Hybrid row (2021: 2:06:39 placed 2nd behind 2:08:54)
        // is reported, not fatal. In the Runners field it stops the read.
        if (!/hybrid$/i.test(t.label)) throw new Error(`South Island ${pdfPath} "${t.label}": row ${i + 1} (${r.time}) is faster than the row above (${prev.time})`);
        notes.push(`${r.time} printed below ${prev.time}`);
      }
      if (r.pos === prev.pos) {
        if (r.time !== prev.time) notes.push(`${r.pos}th shared by ${prev.time} and ${r.time}`);
        run++;
        return;
      }
      const expected = prev.pos + run;
      if (r.pos !== expected) notes.push(`${prev.pos} → ${r.pos}`);
      run = 1;
    });
    if (notes.length && t.distKey) {
      const fate = /hybrid$/i.test(t.label) ? 're-placed by time when bundled' : 'kept as printed';
      console.log(`  ${pdfPath.split('/').pop()} "${t.label}": published places — ${notes.join('; ')} — ${fate}`);
    }
  }
  // Runners and Hybrid are printed as two fields with their own places.
  // Bundled, they are merged into one table in time order and placed again:
  // equal times share a place (as the PDFs' own "equal" places do). These
  // places are DERIVED, not published; the label says so.
  const halves = out.filter((t) => t.distKey === 'half');
  if (halves.length > 1) {
    const rows = halves.flatMap((t) => t.rows.map((r) => ({ ...r })));
    rows.sort((a, b) => toSec(a.time) - toSec(b.time)); // stable: runners first on equal times
    rows.forEach((r, i) => {
      const prev = rows[i - 1];
      r.pos = prev && toSec(prev.time) === toSec(r.time) ? prev.pos : i + 1;
    });
    const merged = {
      evidence: 'heading', distKey: 'half', rows,
      label: `${halves.map((t) => `${t.label} (${t.rows.length})`).join(' + ')} → places derived from time`,
    };
    return [...out.filter((t) => t.distKey !== 'half'), merged];
  }
  return out;
}

/** The converter's `pdf.reader`: a `split(pdfPath)` returning tables. */
export function southIslandReader(year) {
  // Places are checked above, so the converter's repair of truncated
  // positions (a defect of Taupō's PDFs) does not apply.
  if (year >= 2017 && year <= 2022) return { split: tables, placesChecked: true };
  throw new Error(`South Island: no PDF layout known for ${year}`);
}
