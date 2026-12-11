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
      return { rows: field as readonly T[], places: new Map<T, number>(field.map((r, i) => [r, i + 1])), untimed: 0 };
    }
    const { timed, untimed } = inOtherOrder(field);
    return {
      rows: [...timed, ...untimed] as readonly T[],
      places: new Map<T, number>(timed.map((r, i) => [r, i + 1])),
      untimed: untimed.length,
    };
  }, [field, otherView]);
  return { info, shown: otherView ? choice : ('official' as const), setShown: setChoice, otherView, ...view };
}
