/**
 * The archive's one display format for race times: no leading zeros.
 *
 *   02:19:55 → 2:19:55     00:47:32 → 47:32     00:07:05 → 7:05
 *
 * Display only. Stored results keep the time exactly as the source published
 * it; sorting, matching and maths use the `sec` field, never this string.
 * Anything that isn't a clock time (a dash, "DNF", empty) passes through.
 */
export function fmtTime(t: string | null | undefined): string {
  if (t == null) return '';
  const s = String(t).trim();
  const m = /^(\d{1,3}):(\d{1,2}):(\d{2})(\.\d+)?$/.exec(s);
  if (m) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    const frac = m[4] ?? '';
    return h > 0
      ? `${h}:${String(min).padStart(2, '0')}:${m[3]}${frac}`
      : `${min}:${m[3]}${frac}`;
  }
  const ms = /^(\d{1,3}):(\d{2})(\.\d+)?$/.exec(s);
  if (ms) return `${Number(ms[1])}:${ms[2]}${ms[3] ?? ''}`;
  return s;
}

/** Seconds → the same display format (h:mm:ss, or m:ss under an hour). */
export function fmtSec(sec: number): string {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
