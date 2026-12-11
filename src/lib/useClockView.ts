import { useEffect, useMemo, useState } from 'react';
import { clockInfo, inOtherOrder, type Clock, type ClockRow } from '@/lib/secondTime';

/**
 * A table's rows in the order being shown. `field` is the rows the table ranks
 * within (everyone or one sex), in official order; `all` is the whole file,
 * which decides whether the switch is offered. The choice resets to the
 * official order whenever the rows change (another edition or course): it is
 * made by hand each time and never remembered.
 */
export function useClockView<T extends ClockRow>(all: readonly T[], field: readonly T[]) {
  const info = useMemo(() => clockInfo(all), [all]);
  const [choice, setChoice] = useState<Clock | 'official'>('official');
  useEffect(() => { setChoice('official'); }, [all]);
  const otherView = choice !== 'official' && !!info?.canSwitch;
  const view = useMemo(() => {
    if (!otherView) {
      // Organiser ties: rows that share a published position and time share a place
      // ("=12"), and the next runner takes the place after both (14).
      const places = new Map<T, number>();
      const tied = new Set<T>();
      field.forEach((r, i) => {
        const prev = i > 0 ? field[i - 1] : undefined;
        if (prev && prev.pos === r.pos && prev.sec === r.sec) {
          places.set(r, places.get(prev)!);
          tied.add(prev).add(r);
        } else {
          places.set(r, i + 1);
        }
      });
      return { rows: field as readonly T[], places, tied: tied as ReadonlySet<T>, untimed: 0 };
    }
    const { timed, untimed } = inOtherOrder(field);
    return {
      rows: [...timed, ...untimed] as readonly T[],
      places: new Map<T, number>(timed.map((r, i) => [r, i + 1])),
      tied: new Set<T>() as ReadonlySet<T>,
      untimed: untimed.length,
    };
  }, [field, otherView]);
  return { info, shown: otherView ? choice : ('official' as const), setShown: setChoice, otherView, ...view };
}
