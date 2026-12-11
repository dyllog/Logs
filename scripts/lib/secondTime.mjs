/**
 * secondTime.mjs — keep the second published time alongside the official one.
 *
 * Many results publish two times: the gun time (from the start signal) and the
 * chip or net time (from crossing the start mat). The converters store the time
 * the published positions follow as `time`/`sec` (the leaderboard rule). This
 * keeps the other one, as published, so the site can show it:
 *
 *   netTime / netSec   the other time is the faster (a chip time)
 *   gunTime / gunSec   the other time is the slower (a gun time)
 *
 * Column names do not say which it is: a `Run` column is the chip time at
 * Queenstown and the gun time at Rotorua. So the direction is read from the
 * file: if most rows where the times differ have the other time faster, it is
 * net; otherwise gun. Rules, in order:
 *
 *   1. A value that is blank, unreadable or under a minute ("00:00:00") is no
 *      time; that row keeps only its official time.
 *   2. A file where the two columns differ on 1% of rows or fewer has a copy of
 *      the official time, not a second time; nothing is kept for it.
 *   3. A row that goes against the file's direction (a "chip" time slower than
 *      the gun time) is not kept: labelled either way it would be wrong. It is
 *      counted so the converter can report it.
 *   4. Every other row keeps the other time, including where it equals the
 *      official one (that is a real reading: the runner started on the line).
 *
 * Stored data stays as published: the raw string is kept and only `*Sec` is
 * derived. Display goes through fmtTime like every other time.
 */

/** Share of rows that must differ before a column counts as a second time. */
export const COPY_LIMIT = 0.01;

/**
 * @param rows   result rows with `sec` set and the raw other time in `_other`
 * @param toSec  the converter's own time parser
 * @returns {{ rows, kind: 'net'|'gun'|null, kept, against, reason }}
 *          rows have `_other` removed and the second time attached where kept.
 */
export function attachSecondTime(rows, toSec) {
  const secOf = raw => {
    if (!raw || !String(raw).includes(':')) return null;
    const v = toSec(String(raw).trim());
    return Number.isFinite(v) && v >= 60 ? v : null;
  };
  const parsed = rows.map(r => secOf(r._other));
  const strip = rows.map(({ _other, ...r }) => r);

  const withOther = parsed.filter(v => v !== null).length;
  const differ = rows.filter((r, i) => parsed[i] !== null && parsed[i] !== r.sec);
  if (!withOther) return { rows: strip, kind: null, kept: 0, against: 0, reason: 'none' };
  if (differ.length <= rows.length * COPY_LIMIT) {
    return { rows: strip, kind: null, kept: 0, against: 0, reason: 'copy' };
  }

  const faster = differ.filter(r => secOf(r._other) < r.sec).length;
  const kind = faster > differ.length / 2 ? 'net' : 'gun';
  let kept = 0, against = 0;
  const out = strip.map((r, i) => {
    const v = parsed[i];
    if (v === null) return r;
    if ((kind === 'net' && v > r.sec) || (kind === 'gun' && v < r.sec)) { against++; return r; }
    kept++;
    const raw = String(rows[i]._other).trim();
    return kind === 'net' ? { ...r, netTime: raw, netSec: v } : { ...r, gunTime: raw, gunSec: v };
  });
  return { rows: out, kind, kept, against, reason: 'kept' };
}

/** One line for a converter's log. */
export function describeSecondTime(label, res, total) {
  if (res.reason === 'none') return '';
  if (res.reason === 'copy') return `  ${label}: second column copies the official time; not kept`;
  return `  ${label}: ${res.kind} time kept on ${res.kept}/${total} rows` +
    (res.against ? `, ${res.against} against direction dropped` : '');
}
