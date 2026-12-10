/**
 * The second published time, for display.
 *
 * The converters store the time the published positions follow as `time`/`sec`
 * (the official time) and, where the source also publishes the other one, keep
 * it as `netSec` (it is the chip time; the official one is gun) or `gunSec`
 * (it is the gun time; the official one is chip). See scripts/lib/secondTime.mjs.
 *
 * Display rules (docs/display-standard.md §3, decided 10 Dec 2026):
 *  - the second time shows on hover or tap wherever a row has one;
 *  - a table can switch to the other clock's order only where at least 95% of
 *    its rows have both times;
 *  - that order is labelled as not the official placing, keeps the official
 *    position beside each runner, and lists rows without the time after;
 *  - the switch is chosen by hand each time and never remembered;
 *  - PBs, records, podiums and profiles use the official time only.
 */
import { fmtSec } from './formatTime';

export type Clock = 'gun' | 'chip';

export interface SecondTimeFields {
  sec: number;
  pos: number;
  netSec?: number;
  gunSec?: number;
}

/** A results row as the time cell and the clock view read it. */
export interface ClockRow extends SecondTimeFields {
  name: string;
  time: string;
  /** Set on rows in the other clock's order: the official time in seconds. */
  officialSec?: number;
  published?: { name?: string; cat?: string; time?: string };
}

/** A switch is offered only where this share of a table's rows has both times. */
export const CLOCK_SWITCH_MIN = 0.95;

/** The other time on this row, or null. */
export function secondTime(r: SecondTimeFields): { clock: Clock; sec: number } | null {
  if (r.netSec && r.netSec > 0) return { clock: 'chip', sec: r.netSec };
  if (r.gunSec && r.gunSec > 0) return { clock: 'gun', sec: r.gunSec };
  return null;
}

/** "Chip 3:10:26" / "Gun 3:12:04". */
export function secondTimeLabel(r: SecondTimeFields): string | undefined {
  const s = secondTime(r);
  return s ? `${clockName(s.clock)} ${fmtSec(s.sec)}` : undefined;
}

export const clockName = (c: Clock) => (c === 'chip' ? 'Chip' : 'Gun');

export interface ClockInfo {
  /** The clock the published positions follow. */
  official: Clock;
  /** The clock of the second time. */
  other: Clock;
  /** Share of rows that carry the second time. */
  coverage: number;
  /** Whether the table may switch to the other clock's order. */
  canSwitch: boolean;
}

/** What a table's rows allow, or null where none has a second time. */
export function clockInfo(rows: readonly SecondTimeFields[]): ClockInfo | null {
  if (!rows.length) return null;
  let n = 0, chip = 0;
  for (const r of rows) {
    const s = secondTime(r);
    if (!s) continue;
    n++;
    if (s.clock === 'chip') chip++;
  }
  if (!n) return null;
  const other: Clock = chip >= n - chip ? 'chip' : 'gun';
  const coverage = n / rows.length;
  return { official: other === 'chip' ? 'gun' : 'chip', other, coverage, canSwitch: coverage >= CLOCK_SWITCH_MIN };
}

/**
 * Rows in the other clock's order: rows with the second time, fastest first
 * (official position breaks ties), then rows without it, in official order.
 * `sec` in the result is the other clock's time and `officialSec` the
 * official one, so the table's time and gap columns read the clock shown.
 */
export function inOtherOrder<T extends SecondTimeFields>(rows: readonly T[]): {
  timed: (T & { officialSec: number })[];
  untimed: T[];
} {
  const timed: (T & { officialSec: number })[] = [];
  const untimed: T[] = [];
  for (const r of rows) {
    const s = secondTime(r);
    if (s) timed.push({ ...r, sec: s.sec, officialSec: r.sec });
    else untimed.push(r);
  }
  timed.sort((a, b) => a.sec - b.sec || a.pos - b.pos);
  return { timed, untimed };
}
