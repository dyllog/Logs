import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import NZMap, { PLACE_OF } from '../components/NZMap';
import { RACE_INDEX, type RaceCat } from '@/data/raceIndex';
import { SITE_STATS } from '@/data/siteStats';

type FilterCat = 'all' | RaceCat;
type SortOpt = 'est-asc' | 'est-desc' | 'alpha' | 'editions';

// Derived from the race pages that exist (src/data/raceIndex.ts): a new race
// appears here without a separate edit.
const RACES = RACE_INDEX;


const FILTERS: { key: FilterCat; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'road', label: 'Road' },
  { key: 'trail', label: 'Trail' },
  { key: 'ultra', label: 'Ultra' },
];


export default function Races() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterCat>('all');
  const [sort, setSort] = useState<SortOpt>('est-asc');
  const [place, setPlace] = useState<string | null>(null);

  const displayed = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = RACES.filter(r => {
      const matchSearch = !q ||
        r.name.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q);
      // Trail ultras are trail races too, so Trail lists both.
      const matchFilter = filter === 'all' || r.cat === filter || (filter === 'trail' && r.cat === 'ultra');
      const matchPlace = !place || PLACE_OF[r.slug] === place;
      return matchSearch && matchFilter && matchPlace;
    });
    out.sort((a, b) => {
      switch (sort) {
        case 'est-asc':  return a.since - b.since;
        case 'est-desc': return b.since - a.since;
        case 'alpha':    return a.name.localeCompare(b.name);
        case 'editions': return b.editions - a.editions;
        default:         return 0;
      }
    });
    return out;
  }, [search, filter, sort, place]);

  const toggleFilter = (cat: FilterCat) =>
    setFilter(prev => (prev === cat ? 'all' : cat));

  return (
    <main>
      {/* ── Hero ── */}
      <div className="page races-hero">
        {/* Left: heading */}
        <div>
          <div className="eyebrow" style={{ marginBottom: 18 }}>The Archive</div>
          <h1
            className="serif"
            style={{ fontSize: 'clamp(48px, 5.5vw, 76px)', lineHeight: 0.92, letterSpacing: '-0.025em', margin: '0 0 28px' }}
          >
            Race Archive
          </h1>
          <p style={{ fontSize: 14, color: 'var(--meta)', lineHeight: 1.75, margin: 0, maxWidth: 420 }}>
            The races we track. Results, records and histories
            <br />
            from across New Zealand road, trail, and ultra running.
          </p>
        </div>

        {/* Right: map + stats */}
        <div className="races-hero-right">
          <div className="races-hero-map hide-tablet">
            <NZMap races={RACES} selected={place} onSelect={setPlace} />
          </div>

          <div className="races-hero-stats">
            <div>
              <div className="serif" style={{ fontSize: 48, color: 'var(--accent)', lineHeight: 1, margin: 0 }}>
                {RACES.length}
              </div>
              <div className="label" style={{ marginTop: 5 }}>events on file</div>
            </div>

            <div style={{ marginTop: 28 }}>
              <div className="serif" style={{ fontSize: 34, color: 'var(--accent)', lineHeight: 1, margin: 0 }}>
                {SITE_STATS.finisherRecords.toLocaleString()}
              </div>
              <div className="label" style={{ marginTop: 5 }}>results indexed</div>
            </div>

            <div style={{ marginTop: 24 }}>
              <div className="label">Updated</div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, color: 'var(--ink)', letterSpacing: '0.04em', marginTop: 4 }}>
                {SITE_STATS.updated}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div style={{ borderTop: '0.5px solid var(--rule)', borderBottom: '0.5px solid var(--rule)' }}>
        <div className="page races-toolbar">
          {/* Breadcrumb / category links */}
          <div className="races-breadcrumb">
            <span className="label">Race Index</span>
            <span className="label races-sep">·</span>
            <span className="label">{RACES.length} Events on File</span>
            <span className="label races-sep">·</span>
            {(['road', 'trail', 'ultra'] as FilterCat[]).map((cat, i, arr) => (
              <span key={cat} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <button
                  className="label races-cat-link"
                  style={{ color: filter === cat ? 'var(--ink)' : undefined }}
                  onClick={() => toggleFilter(cat)}
                >
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
                {i < arr.length - 1 && <span className="label races-sep">·</span>}
              </span>
            ))}
          </div>

          {/* Search + pills + sort */}
          <div className="races-controls">
            {/* Search */}
            <div className="races-search-wrap">
              <svg
                width="13" height="13" viewBox="0 0 13 13" fill="none"
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--meta)', pointerEvents: 'none' }}
              >
                <circle cx="5.5" cy="5.5" r="4.5" stroke="currentColor" strokeWidth="1.2" />
                <path d="M9 9L12 12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <input
                className="races-search-input"
                type="text"
                placeholder="Search races..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {/* Filter pills */}
            <div style={{ display: 'flex', gap: 6 }}>
              {FILTERS.map(f => (
                <button
                  key={f.key}
                  className={`pill${filter === f.key ? ' active' : ''}`}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Place chosen on the map */}
            {place && (
              <button
                className="pill active races-place-chip"
                onClick={() => setPlace(null)}
                aria-label={`Clear place filter: ${place}`}
              >
                {place} <span aria-hidden="true">×</span>
              </button>
            )}

            {/* Sort dropdown */}
            <div className="races-sort">
              <span className="label">Sort by</span>
              <div style={{ position: 'relative' }}>
                <select
                  className="races-sort-select"
                  value={sort}
                  onChange={e => setSort(e.target.value as SortOpt)}
                >
                  <option value="est-asc">Established (oldest)</option>
                  <option value="est-desc">Established (newest)</option>
                  <option value="alpha">Alphabetical (A–Z)</option>
                  <option value="editions">Most editions</option>
                </select>
                <svg
                  width="8" height="5" viewBox="0 0 8 5"
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--meta)' }}
                >
                  <path d="M0 0l4 5 4-5z" fill="currentColor" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="page" style={{ paddingBottom: 80 }}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Race</th>
                <th>Location</th>
                <th>Distances</th>
                <th className="hide-mobile">Surface</th>
                <th className="hide-mobile">Est.</th>
                <th className="hide-mobile num">Editions</th>
                <th style={{ width: 32 }}></th>
              </tr>
            </thead>
            <tbody>
              {displayed.map(race => (
                <tr
                  key={race.slug}
                  className="row"
                  onClick={() => navigate(`/races/${race.slug}`)}
                >
                  <td style={{ width: '28%' }}>
                    <div className="serif" style={{ fontSize: 14, lineHeight: 1.25 }}>
                      {race.name}
                    </div>
                    <div style={{
                      fontSize: 11,
                      color: 'var(--meta)',
                      marginTop: 3,
                      fontFamily: "'DM Mono', monospace",
                      letterSpacing: '0.01em',
                    }}>
                      {race.tagline}
                    </div>
                  </td>
                  <td className="dimmed" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {race.location}
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {race.distances.map(d => (
                        <span key={d} className="pill" style={{ fontSize: 10 }}>
                          {d.toUpperCase()}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="dimmed hide-mobile" style={{ fontSize: 12 }}>
                    {race.surface}
                  </td>
                  <td className="dimmed hide-mobile" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {race.since}
                  </td>
                  <td className="hide-mobile num" style={{ fontSize: 12 }}>
                    {race.editions}
                    <span className="dimmed" style={{ fontSize: 10, marginLeft: 4 }}>ed.</span>
                  </td>
                  <td style={{ textAlign: 'right', paddingRight: 8 }}>
                    <span style={{ color: 'var(--accent)', fontSize: 14, lineHeight: 1 }}>→</span>
                  </td>
                </tr>
              ))}
              {displayed.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: '56px 12px', color: 'var(--meta)', fontStyle: 'italic', fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 15 }}
                  >
                    {place ? `No ${place} races match that search.` : 'No races match that search.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Row count */}
        <div style={{
          paddingTop: 14,
          borderTop: '0.5px solid var(--rule-soft)',
          fontSize: 11,
          color: 'var(--meta)',
          letterSpacing: '0.06em',
          fontFamily: "'DM Mono', monospace",
        }}>
          Showing {displayed.length > 0 ? `1–${displayed.length}` : '0'} of {RACES.length} races
        </div>
      </div>
    </main>
  );
}
