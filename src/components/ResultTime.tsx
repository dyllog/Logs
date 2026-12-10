import { useState } from 'react';
import { fmtSec, fmtTime } from '@/lib/formatTime';
import { asPublished } from '@/lib/asPublished';
import { secondTime, clockName, type Clock, type ClockInfo, type ClockRow } from '@/lib/secondTime';

/**
 * A results table's time cell. Shows the time of the clock the table is
 * ordered by; where the row has a second published time, hovering, focusing
 * or tapping the time shows the other one ("Chip 3:10:26"). Not hover alone:
 * a tap opens it too (docs/design-system.md: no information relies on hover).
 */
export function ResultTime({ r, info, shown, as: Cell = 'td', className = 'num time res-tcol' }: {
  r: ClockRow;
  info: ClockInfo | null;
  shown: Clock | 'official';
  /** 'div' for the full-results overlay, whose rows are grids. */
  as?: 'td' | 'div';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const other = secondTime(r);
  const viewingOther = shown !== 'official' && info && shown === info.other && r.officialSec !== undefined;
  // In the other clock's view `r.sec` already holds that clock's time.
  const main = viewingOther ? fmtSec(r.sec) : fmtTime(r.time);
  const corrected = viewingOther ? undefined : asPublished(r, 'time');

  if (!other || !info) {
    return <Cell className={className} title={corrected}>{main}</Cell>;
  }
  const alt = viewingOther
    ? `${clockName(info.official)} ${fmtTime(r.time)} · official`
    : `${clockName(other.clock)} ${fmtSec(other.sec)}`;
  return (
    <Cell className={className}>
      <button
        type="button"
        className={`res-t2${open ? ' open' : ''}`}
        aria-label={`${main}. ${alt}`}
        aria-expanded={open}
        title={corrected}
        onClick={() => setOpen(o => !o)}
        onBlur={() => setOpen(false)}
      >
        {main}
        <span className="res-t2-alt" aria-hidden="true">{alt}</span>
      </button>
    </Cell>
  );
}

/**
 * The gun / chip switch, and the line that says what the other order is.
 * Rendered only where the table's rows allow it (ClockInfo.canSwitch).
 */
export function ClockSwitch({ info, shown, onChange }: {
  info: ClockInfo;
  shown: Clock | 'official';
  onChange: (c: Clock | 'official') => void;
}) {
  const current = shown === 'official' ? info.official : shown;
  return (
    <div className="flex gap-8" role="group" aria-label="Order by">
      {([info.official, info.other] as const).map(c => (
        <button
          key={c}
          className={`pill ${current === c ? 'active' : ''}`}
          aria-pressed={current === c}
          onClick={() => onChange(c === info.official ? 'official' : c)}
        >
          {clockName(c)}{c === info.official ? ' · official' : ''}
        </button>
      ))}
    </div>
  );
}

/** The note under the bar while the other clock's order is shown. */
export function ClockNote({ info, untimed }: { info: ClockInfo; untimed: number }) {
  return (
    <div className="res-clock-note mb-16" role="status">
      Ordered by {clockName(info.other).toLowerCase()} time. This is not the official placing,
      which follows {clockName(info.official).toLowerCase()} time; each runner&rsquo;s official
      position is shown under their name.
      {untimed > 0 && ` ${untimed.toLocaleString()} finisher${untimed === 1 ? ' has' : 's have'} no ${clockName(info.other).toLowerCase()} time and ${untimed === 1 ? 'is' : 'are'} listed after.`}
    </div>
  );
}

