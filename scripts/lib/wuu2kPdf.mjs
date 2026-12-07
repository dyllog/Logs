/**
 * WUU2K 2017 — "All Results" PDF (the only source for that year), read with
 * `pdftotext -layout`. Three sections: "62KM RACE", "43KM Race" and "RELAY",
 * each women then men. Columns:
 *
 *   line no · Race Number · Name · Gender · Event · Division ·
 *   Division Place · Gender Place · Overall Place · Actual Performance
 *
 * The Event column ("62km Ultra Marathon", "42km Trail Marathon") says which
 * race a row belongs to; the course instance names it in `pdfEvent`. Relay
 * rows have no Gender column and are not individual results. Only the
 * Overall Place and time are taken (the published leaderboard).
 *
 * Returns the table as the trail converter's CSV parser would: a header row
 * then one row per finisher, sorted by overall place.
 */

import { execFileSync } from 'child_process';

const ROW = /^\s*\d+\s+(\d+)\s+(\S.*?)\s{2,}(Male|Female)\s+(\d+km [A-Za-z ]+?)\s{2,}(\S.*?)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d{1,2}:\d\d:\d\d)\s*$/;
// A line that has a clock time but isn't read is a row this reader missed.
const LOOKS_LIKE_RESULT = /\d:\d\d:\d\d\s*$/;

export function readWuu2kPdf(pdfPath, ci) {
  if (!ci?.pdfEvent) throw new Error(`WUU2K ${pdfPath}: course instance has no pdfEvent`);
  const text = execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', pdfPath, '-'], {
    encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'],
  });
  const body = [];
  const events = new Set();
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const m = raw.match(ROW);
    if (!m) {
      if (LOOKS_LIKE_RESULT.test(raw) && !/Relay/.test(raw)) {
        throw new Error(`WUU2K ${pdfPath}: unreadable row: ${raw.trim()}`);
      }
      continue;
    }
    const [, bib, name, gender, event, division, , , overall, time] = m;
    events.add(event);
    if (event !== ci.pdfEvent) continue;
    body.push([overall, name.trim(), bib, time, division.replace(/\s*-\s*/, '-'), gender]);
  }
  if (!events.has(ci.pdfEvent)) throw new Error(`WUU2K ${pdfPath}: no rows for "${ci.pdfEvent}" (events: ${[...events].join(', ')})`);
  // Sections are women then men; the converter wants overall order.
  body.sort((a, b) => Number(a[0]) - Number(b[0]));
  // Overall places must run 1..n, a tie repeating a place and the next row
  // resuming at its sequence number.
  body.forEach((r, i) => {
    const p = Number(r[0]);
    const prev = i ? Number(body[i - 1][0]) : 0;
    if (p !== i + 1 && p !== prev) throw new Error(`WUU2K ${pdfPath} "${ci.pdfEvent}": row ${i + 1} has overall place ${p}`);
  });
  console.log(`  ${pdfPath.split('/').pop()}: ${body.length} "${ci.pdfEvent}" finishers`);
  return [['Position', 'Name', 'Bib', 'Time', 'Category', 'Gender'], ...body];
}
