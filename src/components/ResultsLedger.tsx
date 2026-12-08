import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  eventLabel,
  nationalPlacing,
  nfmt,
  ordinal,
  resultLocation,
  type CanonResult,
  type NatCohorts,
} from '../lib/athleteProfileModel';

/**
 * Athlete results as a season ledger with filters (handoff 2a).
 *
 * Seasons run newest first, with the year set once in the left column. Two
 * filters combine: Surface (only when the athlete has run both) and Race (only
 * when there is more than one). A race filter includes all of its sub-events.
 * Choosing a filter that conflicts with the other resets the other, so the
 * ledger never filters down to nothing. Seasons left empty by a filter are
 * hidden; order never changes.
 */

type Surface = 'all' | 'road' | 'trail';

interface Props {
  results: CanonResult[];        // already chronological, newest first
  multiSurface: boolean;
  /** Shared-name profiles: every row stays, but PB tags are withheld. */
  flagged: boolean;
  natCohorts: NatCohorts;
  /** e.g. "24 results logged" / "24 records under this name". */
  countLabel: string;
}

const surfaceOf = (r: CanonResult): Exclude<Surface, 'all'> => (r.trail ? 'trail' : 'road');

export default function ResultsLedger({ results, multiSurface, flagged, natCohorts, countLabel }: Props) {
  const navigate = useNavigate();
  const [surface, setSurface] = useState<Surface>('all');
  const [race, setRace] = useState<string>('all');

  // One option per race, in order of first appearance in the ledger.
  const races = useMemo(() => {
    const m = new Map<string, { slug: string; name: string; count: number; surface: Exclude<Surface, 'all'> }>();
    for (const r of results) {
      const cur = m.get(r.raceSlug);
      if (cur) cur.count++;
      else m.set(r.raceSlug, { slug: r.raceSlug, name: eventLabel(r).ev, count: 1, surface: surfaceOf(r) });
    }
    return [...m.values()];
  }, [results]);

  const showSurface = multiSurface;
  const showRace = races.length > 1;
  const filtered = surface !== 'all' || race !== 'all';

  const rows = results.filter(
    r => (surface === 'all' || surfaceOf(r) === surface) && (race === 'all' || r.raceSlug === race),
  );

  const seasons: { year: number; rows: CanonResult[] }[] = [];
  for (const r of rows) {
    const last = seasons[seasons.length - 1];
    if (last && last.year === r.year) last.rows.push(r);
    else seasons.push({ year: r.year, rows: [r] });
  }

  const pickSurface = (s: Surface) => {
    setSurface(s);
    if (s !== 'all' && race !== 'all' && races.find(x => x.slug === race)?.surface !== s) setRace('all');
  };
  const pickRace = (slug: string) => {
    setRace(slug);
    if (slug !== 'all' && surface !== 'all' && races.find(x => x.slug === slug)?.surface !== surface) setSurface('all');
  };
  const clear = () => { setSurface('all'); setRace('all'); };

  const go = (r: CanonResult) =>
    navigate(r.trail ? `/races/${r.raceSlug}?sub=${r.distId}&year=${r.year}` : `/races/${r.raceSlug}?year=${r.year}`);

  return (
    <>
      {(showSurface || showRace) && (
        <div className="res-filter">
          {showSurface && (
            <div className="res-filter-group" role="group" aria-label="Surface">
              <span className="res-filter-k">Surface</span>
              <div className="res-filter-pills">
                {(['all', 'road', 'trail'] as Surface[]).map(s => (
                  <button
                    key={s}
                    type="button"
                    className={`pill${surface === s ? ' active' : ''}`}
                    aria-pressed={surface === s}
                    onClick={() => pickSurface(s)}
                  >
                    {s === 'all' ? 'All' : s === 'road' ? 'Road' : 'Trail'}
                  </button>
                ))}
              </div>
            </div>
          )}
          {showRace && (
            <div className="res-filter-group">
              <label className="res-filter-k" htmlFor="res-race">Race</label>
              <select id="res-race" className="select res-filter-sel" value={race} onChange={e => pickRace(e.target.value)}>
                <option value="all">All races</option>
                {races.map(x => (
                  <option key={x.slug} value={x.slug}>{x.name} ({x.count})</option>
                ))}
              </select>
            </div>
          )}
          <div className="res-filter-status" aria-live="polite">
            {filtered && (
              <>
                <span>{rows.length} of {results.length} shown</span>
                <button type="button" className="link-action" onClick={clear}>Clear filters</button>
              </>
            )}
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <p className="empty-note">No results match these filters.</p>
      ) : (
        <div className="ledger" role="table" aria-label="Results by season" aria-rowcount={rows.length + 1}>
          <div role="rowgroup">
            <div className="ledger-season ledger-head" role="row">
              <span className="ledger-year" role="columnheader">Season</span>
              <div className="ledger-rows">
                <div className="ledger-row">
                  <span role="columnheader">Event</span>
                  <span role="columnheader">Distance</span>
                  <span role="columnheader" className="r">Time</span>
                  <span role="columnheader">Position</span>
                  <span role="columnheader" className="r">Age band</span>
                </div>
              </div>
            </div>
          </div>

          {seasons.map(s => (
            <div className="ledger-season" role="rowgroup" key={s.year}>
              <div className="ledger-year" aria-hidden="true">{s.year}</div>
              <div className="ledger-rows">
                {s.rows.map((r, i) => {
                  const { ev, sub } = eventLabel(r);
                  const loc = resultLocation(r);
                  const np = nationalPlacing(r, natCohorts);
                  const pb = r.isPB && !flagged;
                  return (
                    <div
                      className="ledger-row row"
                      role="row"
                      key={`${r.raceSlug}-${r.distId}-${i}`}
                      tabIndex={0}
                      onClick={() => go(r)}
                      onKeyDown={e => { if (e.key === 'Enter') go(r); }}
                    >
                      <span className="sr-only" role="cell">{r.year}</span>
                      <span className="lc-ev" role="cell">
                        <span className="lc-name">{ev}{sub && <span className="subev"> · {sub}</span>}</span>
                        {loc && <span className="lc-loc">{loc}</span>}
                      </span>
                      <span className="lc-ds" role="cell">
                        {r.dist}
                        {r.trail && <span className="surf-tag trail">trail</span>}
                      </span>
                      <span className="lc-ti" role="cell">
                        {pb && <span className="tag accent lc-pb">PB</span>}
                        {r.time}
                      </span>
                      <span className="lc-pos" role="cell">
                        <i className={`lc-sq${r.pos <= 3 ? ' podium' : ''}`} aria-hidden="true" />
                        <span className="x">{nfmt(r.pos)}</span> / {nfmt(r.total)}
                        {np && <> · {ordinal(np.pos)} {np.nat}</>}
                      </span>
                      <span className="lc-cat" role="cell">{r.cat}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="tbl-foot">
        <span>{countLabel} · showing {rows.length}</span>
      </div>
    </>
  );
}
