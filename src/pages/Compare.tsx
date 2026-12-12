import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { track } from '@/lib/analytics';
import {
  YEARS, ROTORUA_YEARS,
  loadResults, getCachedResults,
  loadRotorua, getCachedRotorua,
  loadRotoruaHalf, getCachedRotoruaHalf,
  loadChc, getCachedChc,
  loadChcHalf, getCachedChcHalf,
  loadHb, getCachedHb,
  loadHbHalf, getCachedHbHalf,
  loadQt, getCachedQt,
  loadQtHalf, getCachedQtHalf,
  type ResultRow,
} from '@/data/logsDataExt';
import { CHC_YEARS } from '@/data/chcData';
import { HB_YEARS } from '@/data/hbData';
import { QT_YEARS } from '@/data/qtData';
import { AthleteNameDropdown } from '@/components/InlineSearch';
import { useSharedNames } from '@/lib/sharedNames';
import { resolveAthleteSlug } from '@/data/athleteProfiles';
import type { CanonProfile } from '@/lib/athleteProfileModel';
import {
  loadCanonProfile, loadFieldEvents, shareFaster, compareStats, careerBests,
  progression, meetings, DIST_KM, LARGE_FIELD,
  type CompareStats, type FieldEvent, type Meeting,
} from '@/lib/compareModel';
import { fmtTime, fmtSec as fmtSecBase } from '@/lib/formatTime';

// ── Helpers ──────────────────────────────────────────────

function parseTimeInput(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  const parts = t.split(':').map(p => p.trim());
  if (parts.some(p => !/^\d+(\.\d+)?$/.test(p))) return null;
  const nums = parts.map(parseFloat);
  if (nums.length === 2) return nums[0] * 60 + nums[1];
  if (nums.length === 3) return nums[0] * 3600 + nums[1] * 60 + nums[2];
  return null;
}

function fmtSec(sec: number | null | undefined): string {
  return sec == null || !isFinite(sec) ? '—' : fmtSecBase(sec);
}

/** Field share: extra decimals near the top, where front-runners differ by hundredths. */
function fmtShare(v: number): string {
  return `${v.toFixed(v >= 99 ? 2 : 1)}%`;
}
/** A gap in field-share points, signed; finer when the gap is small. */
function fmtPts(v: number): string {
  const a = Math.abs(v);
  return `${v >= 0 ? '+' : '−'}${a.toFixed(a < 1 ? 2 : 1)} pts`;
}

function ordSuffix(n: number): string {
  const v = n % 100;
  const sfx = ['th', 'st', 'nd', 'rd'];
  return n + (sfx[(v - 20) % 10] || sfx[v] || sfx[0]);
}

function fmtKm(km: number): string {
  if (Math.abs(km - 42.195) < 0.1) return 'Marathon';
  if (Math.abs(km - 21.0975) < 0.1) return 'Half marathon';
  if (Math.abs(km - 10) < 0.1) return '10 km';
  if (Math.abs(km - 5) < 0.1) return '5 km';
  return `${km} km`;
}

function slugToQuery(slug: string): string {
  return slug.replace(/-/g, ' ');
}

// ── Types ────────────────────────────────────────────────

type Mode = 'racetime' | 'athletes';
type Venue = 'akl' | 'chc' | 'rot' | 'hb' | 'qt';
type DistId = '42' | '21';

// ── Race config ──────────────────────────────────────────

function getRaceConfig(venue: Venue, distId: DistId) {
  const isHalf = distId === '21';
  const km = isHalf ? '21.1 km' : '42.2 km';
  if (venue === 'akl') return {
    name: isHalf ? 'Auckland Half Marathon' : 'Auckland Marathon',
    km, years: [...YEARS] as number[],
    loadYear: (y: number) => loadResults(y, km as '42.2 km' | '21.1 km'),
    getYear: (y: number) => getCachedResults(y, km as '42.2 km' | '21.1 km'),
  };
  if (venue === 'chc') return {
    name: isHalf ? 'Christchurch Half Marathon' : 'Christchurch Marathon',
    km, years: [...CHC_YEARS] as number[],
    loadYear: (y: number) => isHalf ? loadChcHalf(y) : loadChc(y),
    getYear: (y: number) => isHalf ? getCachedChcHalf(y) : getCachedChc(y),
  };
  if (venue === 'hb') return {
    name: isHalf ? "Hawke's Bay Half Marathon" : "Hawke's Bay Marathon",
    km, years: [...HB_YEARS] as number[],
    loadYear: (y: number) => isHalf ? loadHbHalf(y) : loadHb(y),
    getYear: (y: number) => isHalf ? getCachedHbHalf(y) : getCachedHb(y),
  };
  if (venue === 'qt') return {
    name: isHalf ? 'Queenstown Half Marathon' : 'Queenstown Marathon',
    km, years: [...QT_YEARS] as number[],
    loadYear: (y: number) => isHalf ? loadQtHalf(y) : loadQt(y),
    getYear: (y: number) => isHalf ? getCachedQtHalf(y) : getCachedQt(y),
  };
  return {
    name: isHalf ? 'Rotorua Half Marathon' : 'Rotorua Marathon',
    km, years: [...ROTORUA_YEARS] as number[],
    loadYear: (y: number) => isHalf ? loadRotoruaHalf(y) : loadRotorua(y),
    getYear: (y: number) => isHalf ? getCachedRotoruaHalf(y) : getCachedRotorua(y),
  };
}

// ROAD ONLY — standing decision: trail results never enter Compare's selectable
// pool. Trail races (trailEventConfig.ts) render as results-in-context on race
// and athlete pages; do not add trail families here when new data lands.

// ── Shared types ─────────────────────────────────────────

interface Placement { pos: number; total: number; beat: number; behind: number; ties?: number; pct: number; }
interface FieldStats { rows: ResultRow[]; winner: number; median: number; last: number; }
interface YearStripItem { year: number; cancelled?: boolean; percentile?: number; beat?: number; behind?: number; finishers?: number; medianSec?: number; loading?: boolean; }
interface BestRace { year: number; raceName: string; equivSec: number; pos: number; total: number; pct: number; }
interface H2HRow { name: string; time: string; pos: number; cat: string; sec: number; foundRace?: string; foundYear?: number; }
type SharedRace = Meeting;

// ── Athlete selection (canonical profiles) ───────────────

type SelStatus = 'idle' | 'loading' | 'ready' | 'notfound' | 'shared';

/**
 * Resolves one side's selection to its canonical profile. `value` is a profile
 * slug (URL params, dropdown picks) or a name (popular chips, old links);
 * a slug that matches no profile falls back to resolving it as a name.
 */
function useCanonSelection(value: string, shared: Set<string>) {
  const [state, setState] = useState<{ profile: CanonProfile | null; status: SelStatus }>(
    { profile: null, status: value ? 'loading' : 'idle' });
  useEffect(() => {
    if (!value) { setState({ profile: null, status: 'idle' }); return; }
    let live = true;
    setState({ profile: null, status: 'loading' });
    (async () => {
      const looksLikeSlug = /^[a-z0-9-]+$/.test(value);
      let p = looksLikeSlug ? await loadCanonProfile(value) : null;
      if (!p) {
        const slug = await resolveAthleteSlug(looksLikeSlug ? slugToQuery(value) : value);
        if (slug) p = await loadCanonProfile(slug);
      }
      if (!live) return;
      if (!p) setState({ profile: null, status: 'notfound' });
      else if (p.knownMultiPerson || shared.has(p.slug)) setState({ profile: null, status: 'shared' });
      else setState({ profile: p, status: 'ready' });
    })();
    return () => { live = false; };
  }, [value, shared]);
  return state;
}

/** The card's headline row: the athlete's most recent road finish. */
function rowOf(p: CanonProfile | null): H2HRow | null {
  if (!p) return null;
  const road = p.results.filter(r => !r.trail && r.sec > 0);
  const r = (road.length ? road : p.results).slice().sort((x, y) => x.year - y.year).pop();
  if (!r) return null;
  return { name: p.name, time: r.time, pos: r.pos, cat: r.cat, sec: r.sec, foundRace: r.race, foundYear: r.year };
}

// ── Race-time canvas sub-components ──────────────────────

function FieldDistribution({ rows, sec, winner, last }: { rows: ResultRow[]; sec: number; winner: number; last: number }) {
  const W = 720, H = 60;
  const span = last - winner;
  const bins = 40;
  const counts = new Array(bins).fill(0);
  rows.forEach(r => {
    const i = Math.min(bins - 1, Math.max(0, Math.floor((r.sec - winner) / span * bins)));
    counts[i] += 1;
  });
  const max = Math.max(...counts);
  const bw = W / bins;
  const userX = span > 0 ? ((sec - winner) / span) * W : W / 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {counts.map((c, i) => {
        const h = max > 0 ? (c / max) * (H - 8) : 0;
        return <rect key={i} x={i * bw + 0.5} y={H - h} width={bw - 1} height={h} fill="var(--rule)" />;
      })}
      <line x1="0" x2={W} y1={H} y2={H} stroke="var(--rule)" strokeWidth="0.5" />
      {userX >= 0 && userX <= W && (
        <g>
          <line x1={userX} x2={userX} y1="0" y2={H} stroke="var(--aA)" strokeWidth="2" />
          <circle cx={userX} cy={2} r="3" fill="var(--aA)" />
        </g>
      )}
    </svg>
  );
}

function RaceTimeCanvas({
  sec, raceName, dist, year, gender, placement, fieldStats, yearStrip,
  hoveredYear, setHoveredYear, bestRace, interpretation,
}: {
  sec: number | null; raceName: string; dist: string; year: number; gender: string;
  placement: Placement | null; fieldStats: FieldStats | null;
  yearStrip: YearStripItem[]; hoveredYear: number | null;
  setHoveredYear: (y: number | null) => void;
  bestRace: BestRace | null;
  interpretation: { kind: string; [k: string]: unknown };
}) {
  const valid = yearStrip.filter(d => !d.cancelled && d.behind !== undefined) as Required<YearStripItem>[];
  const best = valid.length > 0 ? valid.reduce((a, b) => a.percentile < b.percentile ? a : b, valid[0]) : null;

  const gapToMedian = sec != null && fieldStats ? fieldStats.median - sec : null;

  return (
    <div>
      <div className="canvas-head">
        <div className="eyebrow">{`Field stack-up · ${raceName} ${year}`}</div>
        <button className="canvas-share">Share ↗</button>
      </div>

      {sec == null && interpretation.kind === 'empty' && (
        <div style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: 'var(--meta)', fontSize: 16, lineHeight: 1.6 }}>
          Enter a finish time, athlete name, or bib number in the left panel to compare.
        </div>
      )}

      {sec == null && interpretation.kind === 'unknown' && (
        <div style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: 'var(--meta)', fontSize: 16, lineHeight: 1.6 }}>
          Couldn't read "{(interpretation as { kind: string; text: string }).text}" — try a time like 3:15:00, a name, or a bib.
        </div>
      )}

      {sec != null && placement && (
        <>
          <div className="rt-hero">
            <div className="rt-cell">
              <div className="k">Overall placement</div>
              <div className="v">
                {placement.pos.toLocaleString()}
                <span className="sup-ord">th</span>
              </div>
              <div className="of">of <span className="v2">{placement.total.toLocaleString()}</span> finishers</div>
            </div>
            <div className="rt-cell">
              <div className="k">Percentile</div>
              <div className="v accent">
                {placement.pct < 1 ? '<1' : placement.pct.toFixed(1)}
                <span style={{ color: 'var(--meta)', fontSize: 32, verticalAlign: 6, marginLeft: 1 }}>%</span>
              </div>
              <div className="of">faster than <span className="v2">{placement.beat.toLocaleString()}</span> finishers</div>
            </div>
            <div className="rt-cell">
              <div className="k">Gap to median</div>
              <div className="v" style={{ fontSize: 40 }}>
                {gapToMedian != null ? (gapToMedian > 0 ? '−' : '+') + fmtSec(Math.abs(gapToMedian)) : '—'}
              </div>
              <div className="of">to <span className="v2">{fmtSec(fieldStats?.median)}</span> · {year}</div>
            </div>
          </div>

          {fieldStats && (
            <div style={{ marginTop: 32 }}>
              <div className="label mb-16">Field distribution · {gender === 'M' ? 'Men' : gender === 'W' ? 'Women' : 'All'} · {dist}</div>
              <FieldDistribution rows={fieldStats.rows} sec={sec} winner={fieldStats.winner} last={fieldStats.last} />
              <div className="flex between mt-8" style={{ fontSize: 11 }}>
                <span className="mono dimmed">{fmtSec(fieldStats.winner)} winner</span>
                <span className="mono dimmed">Median {fmtSec(fieldStats.median)}</span>
                <span className="mono dimmed">{fmtSec(fieldStats.last)} last</span>
              </div>
            </div>
          )}
        </>
      )}

      {sec != null && yearStrip.length > 0 && (
        <div className="cmp-sect">
          <div className="cmp-sect-head">
            <div className="cmp-sect-num">No. 01</div>
            <h2>Year on year · {raceName}</h2>
            <div className="cmp-sect-note">How {fmtSec(sec)} would have placed each year</div>
          </div>
          <div className="year-strip-scroll">
            <div className="year-strip">
              {yearStrip.map(d => {
                if (d.cancelled) return (
                  <div key={d.year} className="year-tile cancelled">
                    <div className="year-tile-y">{d.year}</div>
                    <div className="year-tile-cancelled">CXL</div>
                  </div>
                );
                if (d.loading || d.behind === undefined) return (
                  <div key={d.year} className="year-tile" style={{ opacity: 0.4 }}>
                    <div className="year-tile-y">{d.year}</div>
                    <div className="year-tile-cancelled">…</div>
                  </div>
                );
                const isBest = best?.year === d.year;
                return (
                  <button key={d.year}
                    className={`year-tile${isBest ? ' best' : ''}${hoveredYear === d.year ? ' hover' : ''}`}
                    onMouseEnter={() => setHoveredYear(d.year)}
                    onMouseLeave={() => setHoveredYear(null)}>
                    <div className="year-tile-y">{d.year}</div>
                    <div className="year-tile-pos serif">{ordSuffix((d.behind ?? 0) + 1)}</div>
                    <div className="year-tile-pct">{(d.percentile ?? 0) < 1 ? '<1%' : (d.percentile ?? 0).toFixed(1) + '%'}</div>
                  </button>
                );
              })}
            </div>
          </div>
          {best && (
            <div style={{ marginTop: 16, fontSize: 13, fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: 'var(--meta)' }}>
              Best placement:{' '}
              <span style={{ color: 'var(--aA)', fontStyle: 'normal', fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '0.04em' }}>
                {best.year} · {ordSuffix(best.behind + 1)} overall
              </span>
            </div>
          )}
        </div>
      )}

      {sec != null && bestRace && (
        <div className="cmp-sect">
          <div className="cmp-sect-head">
            <div className="cmp-sect-num">No. 02</div>
            <h2>Best race for your time</h2>
            <div className="cmp-sect-note">Highest-percentile finish · every event at this distance, fields of 100+</div>
          </div>
          <div className="cmp-card cmp-card-dark">
            <div className="label mb-8" style={{ color: 'var(--on-dark-meta)' }}>Same distance · all years</div>
            <div className="serif" style={{ fontSize: 36, lineHeight: 1.1, letterSpacing: '-0.02em', marginTop: 4 }}>{bestRace.raceName} {bestRace.year}</div>
            <div style={{ fontSize: 13, lineHeight: 1.6, marginTop: 12, color: 'var(--on-dark-meta)', fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
              {fmtSec(sec)}{Math.abs(bestRace.equivSec - sec) > 2 ? ` (${fmtSec(bestRace.equivSec)} equivalent)` : ''} would have placed highest here.
            </div>
            <div style={{ marginTop: 28, paddingTop: 24, borderTop: '0.5px solid var(--on-dark-rule)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              <div>
                <div className="label" style={{ color: 'var(--on-dark-meta)' }}>Overall</div>
                <div className="serif" style={{ fontSize: 40, lineHeight: 1, marginTop: 8, letterSpacing: '-0.02em' }}>{ordSuffix(bestRace.pos)}</div>
              </div>
              <div>
                <div className="label" style={{ color: 'var(--on-dark-meta)' }}>Percentile</div>
                <div className="serif" style={{ fontSize: 40, lineHeight: 1, marginTop: 8, letterSpacing: '-0.02em', color: 'var(--aA)' }}>
                  {bestRace.pct < 1 ? '<1' : bestRace.pct.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Athletes canvas sub-components ───────────────────────

function AthleteCard({ side, row, stats, careerBests, raceName, year,
  searchQuery, setSearchQuery, onSelectAthlete, onClearAthlete,
  dropOpen, setDropOpen, searchRef, loadingFromUrl, notice,
}: {
  side: 'a' | 'b';
  row: H2HRow | null;
  stats: CompareStats | null;
  careerBests: { km: number; sec: number; leadA: boolean }[];
  raceName: string;
  year: number;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  onSelectAthlete: (name: string, slug?: string) => void;
  onClearAthlete: () => void;
  dropOpen: boolean;
  setDropOpen: (v: boolean) => void;
  searchRef: React.RefObject<HTMLDivElement>;
  loadingFromUrl?: boolean;
  /** Why the last selection did not resolve (not found, or a shared name). */
  notice?: string;
}) {
  const num = side === 'a' ? '01' : '02';
  const firstName = row ? row.name.split(' ')[0] : '';
  const lastName = row ? row.name.split(' ').slice(1).join(' ') || row.name : (side === 'a' ? 'Athlete A' : 'Athlete B');

  if (!row) {
    if (loadingFromUrl) {
      return (
        <div className={`ath-card ${side}`}>
          <div className="ath-badge"><span className="no">{num}</span></div>
          <div className="ath-url-state">Searching…</div>
        </div>
      );
    }
    return (
      <div className={`ath-card ${side}`}>
        <div className="ath-badge"><span className="no">{num}</span></div>
        <h2 className="ath-card-title">{side === 'a' ? 'Athlete A' : 'Athlete B'}</h2>
        {notice && <div className="ath-url-state">{notice}</div>}
        <div ref={searchRef} style={{ position: 'relative' }}>
          <div className="ath-card-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ flex: '0 0 auto', color: 'var(--meta)' }}>
              <circle cx="10.5" cy="10.5" r="6.5" /><line x1="15.5" y1="15.5" x2="21" y2="21" />
            </svg>
            <input
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setDropOpen(e.target.value.length >= 2); }}
              onKeyDown={e => { if (e.key === 'Escape') setDropOpen(false); }}
              placeholder="Search athlete name…"
              spellCheck={false}
              autoComplete="off"
            />
            {searchQuery && (
              <button className="clear-btn" onClick={() => { setSearchQuery(''); setDropOpen(false); }}>×</button>
            )}
          </div>
          {dropOpen && (
            <AthleteNameDropdown
              query={searchQuery}
              onSelect={(name, slug) => { onSelectAthlete(name, slug); setDropOpen(false); }}
              onClose={() => setDropOpen(false)}
            />
          )}
        </div>
        <div className="ath-popular">
          <div className="ath-popular-lbl">Popular searches</div>
          <div className="ath-popular-chips">
            {POPULAR_ATHLETES.map(name => (
              <button key={name} className="ath-chip" onClick={() => { onSelectAthlete(name); setDropOpen(false); }}>
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`ath-card ${side}`}>
      <div className="ath-badge">
        <span className="no">{num}</span>
        <span className="first">{firstName}</span>
      </div>
      <button className="ath-change-btn" onClick={onClearAthlete} title="Change athlete">
        ↩ change
      </button>
      <h2 className="ath-last">{lastName}</h2>
      <div className="ath-club">{stats?.profile ?? row.cat}</div>
      {stats && (
        <div className="ath-id">
          {stats.firstYear === stats.lastYear ? stats.firstYear : `${stats.firstYear}–${stats.lastYear}`}
          {' · '}{stats.starts} road start{stats.starts !== 1 ? 's' : ''}
          {' · '}{stats.racesCovered} race{stats.racesCovered !== 1 ? 's' : ''}
        </div>
      )}
      <div className="ath-id">{row.foundRace ?? raceName} {row.foundYear ?? year} · {fmtTime(row.time)} · {ordSuffix(row.pos)}</div>

      {careerBests.length > 0 && (
        <>
          <div className="ath-section-title">Career bests on file</div>
          <ul className="ath-pbs">
            {careerBests.map(({ km, sec, leadA }) => {
              const isLead = (side === 'a' && leadA) || (side === 'b' && !leadA);
              return (
                <li key={km} className={isLead ? 'lead' : 'trail'}>
                  <span className="k">{fmtKm(km)}</span>
                  <span className="v">{fmtSec(sec)}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <div className="ath-section-title">Most recent finish</div>
      <div className="ath-summary">
        <div className="stat"><div className="k">Pos</div><div className="v">{row.pos}</div></div>
        <div className="stat"><div className="k">Time</div><div className="v" style={{ fontSize: 18 }}>{fmtTime(row.time)}</div></div>
        <div className="stat"><div className="k">Cat</div><div className="v" style={{ fontSize: 16 }}>{row.cat}</div></div>
        <div className="stat"><div className="k">Year</div><div className="v" style={{ fontSize: 18 }}>{row.foundYear ?? year}</div></div>
      </div>
    </div>
  );
}

function EdgeBar({ aName, bName, edgePct, avgGapSec, seriesRecord, narrowestGapSec, totalRaces }: {
  aName: string; bName: string; edgePct: number;
  avgGapSec: number; seriesRecord: [number, number];
  narrowestGapSec: number; totalRaces: number;
}) {
  const aLeads = edgePct >= 0;
  const absPct = Math.abs(edgePct);
  const markerPct = Math.max(2, Math.min(98, 50 - edgePct * 10));
  const fillLeft = aLeads ? markerPct : 50;
  const fillWidth = Math.abs(50 - markerPct);
  const aShort = aName.split(' ').pop() || aName;
  const bShort = bName.split(' ').pop() || bName;

  return (
    <div className="edge-bar">
      <div className="eb-head">
        <div>
          <div className="eb-label">Edge overall · {totalRaces} shared race{totalRaces !== 1 ? 's' : ''}</div>
        </div>
        <div className={`eb-featured${aLeads ? '' : ' b'}`}>
          <span className="who">{aLeads ? aName.split(' ')[0] + '. ' + (aName.split(' ').slice(1).join(' ') || '') : bName.split(' ')[0] + '. ' + (bName.split(' ').slice(1).join(' ') || '')}</span>
          <span className="pct">+{absPct.toFixed(1)}<span className="unit">%</span></span>
          <span className="by">faster</span>
        </div>
        <div className="eb-right">
          <div className="eb-label">Race time · actual</div>
        </div>
      </div>

      <div className="eb-axis-wrap">
        <span className="eb-name-a">{aShort}</span>
        <div className="eb-track" />
        <div
          className={`eb-fill${aLeads ? '' : ' b-side'}`}
          style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
        />
        <div className="eb-center-line" />
        <div
          className={`eb-marker${aLeads ? '' : ' b-side'}`}
          style={{ left: `${markerPct}%` }}
        />
        <span className="eb-name-b">{bShort}</span>
      </div>

      <div className="eb-ticks">
        <span>−5%</span>
        <span>−2.5%</span>
        <span>0</span>
        <span>+2.5%</span>
        <span>+5%</span>
      </div>

      <div className="eb-foot">
        <div className="eb-foot-stat">
          <div className="k">Average gap</div>
          <div className={`v ${aLeads ? 'a' : 'b'}`}>{aLeads ? '+' : '−'}{fmtSec(avgGapSec)}</div>
          <div className="vm">per shared meeting</div>
        </div>
        <div className="eb-foot-stat">
          <div className="k">Series record</div>
          <div className="v">{seriesRecord[0]} — {seriesRecord[1]}</div>
          <div className="vm">A — B convention</div>
        </div>
        <div className="eb-foot-stat">
          <div className="k">Narrowest meeting</div>
          <div className="v">{fmtSec(narrowestGapSec)}</div>
          <div className="vm">closest finish on file</div>
        </div>
        <div className="eb-foot-stat">
          <div className="k">Confidence</div>
          <div className="v">{totalRaces >= 5 ? 'High' : totalRaces >= 2 ? 'Moderate' : 'Low'}</div>
          <div className="vm">≥ 5 shared races = high</div>
        </div>
      </div>
    </div>
  );
}

function CareerSection({ aName, bName, a, b }: {
  aName: string; bName: string; a: CompareStats; b: CompareStats;
}) {
  const aShort = (aName.split(' ').pop() || aName).slice(0, 12);
  const bShort = (bName.split(' ').pop() || bName).slice(0, 12);
  const pct = fmtShare;
  const yrs = (s: CompareStats) => (s.firstYear === s.lastYear ? `${s.firstYear}` : `${s.firstYear}–${s.lastYear}`);
  const distName: Record<string, string> = { mar: 'Marathon', half: 'Half', '10k': '10 km', '5k': '5 km', quarter: 'Quarter', '12k': '12 km' };
  const dists = (s: CompareStats) => s.distances.slice(0, 2).map(d => `${distName[d.distId] ?? d.distId} ×${d.count}`).join(' · ');

  // Each row: label, two display values, and which side leads (if comparable).
  type Row = { k: string; a: string; b: string; lead?: 'a' | 'b' | null; note?: string };
  const lead = (x: number, y: number, higher = true): 'a' | 'b' | null =>
    x === y ? null : (x > y) === higher ? 'a' : 'b';
  const groups: { title: string; rows: Row[] }[] = [
    { title: 'Results record', rows: [
      { k: 'Road starts', a: `${a.starts}`, b: `${b.starts}`, lead: lead(a.starts, b.starts) },
      { k: 'Wins', a: `${a.wins}`, b: `${b.wins}`, lead: lead(a.wins, b.wins) },
      { k: 'Podiums', a: `${a.podiums}`, b: `${b.podiums}`, lead: lead(a.podiums, b.podiums) },
      { k: 'Top 10s', a: `${a.top10}`, b: `${b.top10}`, lead: lead(a.top10, b.top10) },
      { k: 'Best place', a: ordSuffix(a.bestPlace), b: ordSuffix(b.bestPlace), lead: lead(a.bestPlace, b.bestPlace, false) },
      { k: 'Median place', a: ordSuffix(Math.round(a.medianPlace)), b: ordSuffix(Math.round(b.medianPlace)), lead: lead(a.medianPlace, b.medianPlace, false) },
    ] },
    { title: 'Place in field', rows: [
      { k: 'Average field beaten', a: pct(a.avgShare), b: pct(b.avgShare), lead: lead(a.avgShare, b.avgShare) },
      { k: 'Median field beaten', a: pct(a.medianShare), b: pct(b.medianShare), lead: lead(a.medianShare, b.medianShare) },
      { k: 'Peak run', a: pct(a.peak.share), b: pct(b.peak.share), lead: lead(a.peak.share, b.peak.share),
        note: `${aShort}: ${a.peak.race} ${a.peak.year} · ${bShort}: ${b.peak.race} ${b.peak.year}` },
      { k: `Fields of ${LARGE_FIELD}+`,
        a: a.largeField ? `${pct(a.largeField.avgShare)} · ${a.largeField.starts}` : '—',
        b: b.largeField ? `${pct(b.largeField.avgShare)} · ${b.largeField.starts}` : '—',
        lead: a.largeField && b.largeField ? lead(a.largeField.avgShare, b.largeField.avgShare) : null },
      { k: 'Consistency (spread)', a: `±${a.spread.toFixed(a.spread < 1 ? 2 : 1)} pts`, b: `±${b.spread.toFixed(b.spread < 1 ? 2 : 1)} pts`,
        lead: a.starts > 1 && b.starts > 1 ? lead(a.spread, b.spread, false) : null },
    ] },
    { title: 'Career shape', rows: [
      { k: 'Active', a: yrs(a), b: yrs(b) },
      { k: 'Seasons raced', a: `${a.seasons}`, b: `${b.seasons}` },
      { k: 'Starts per season', a: a.perSeason.toFixed(1), b: b.perSeason.toFixed(1) },
      { k: 'Peak season', a: a.peakSeason ? `${a.peakSeason.year} · ${pct(a.peakSeason.avgShare)}` : '—',
        b: b.peakSeason ? `${b.peakSeason.year} · ${pct(b.peakSeason.avgShare)}` : '—' },
      { k: 'Races covered', a: `${a.racesCovered}`, b: `${b.racesCovered}` },
      { k: 'Most run', a: `${a.mostRun.race} ×${a.mostRun.count}`, b: `${b.mostRun.race} ×${b.mostRun.count}` },
      { k: 'Main distances', a: dists(a), b: dists(b) },
    ] },
  ];

  return (
    <section className="cmp-sect">
      <div className="cmp-sect-head">
        <div className="cmp-sect-num">No. 01</div>
        <h2>Career side by side</h2>
        <div className="cmp-sect-note">Every road finish on file · field beaten = share of finishers behind</div>
      </div>
      <table className="h2h-tbl cmp-career">
        <thead>
          <tr>
            <th>Measure</th>
            <th style={{ width: 190 }}>{aShort}</th>
            <th style={{ width: 190 }}>{bShort}</th>
          </tr>
        </thead>
        {groups.map(g => (
          <tbody key={g.title}>
            <tr className="cmp-career-group"><td colSpan={3}>{g.title}</td></tr>
            {g.rows.map(r => (
              <tr key={r.k}>
                <td>
                  <span className="race-em">{r.k}</span>
                  {r.note && <span className="race-lo">{r.note}</span>}
                </td>
                <td className={`ti ${r.lead === 'a' ? 'lead' : r.lead === 'b' ? 'trail' : ''}`}>{r.a}</td>
                <td className={`ti ${r.lead === 'b' ? 'lead' : r.lead === 'a' ? 'trail' : ''}`}>{r.b}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
      <div className="tbl-foot">
        <span>Road results only; trail finishes are left out.</span>
        <span>▸ marks the stronger figure</span>
      </div>
    </section>
  );
}

function SharedRaceLedger({ aName, bName, races }: {
  aName: string; bName: string; races: SharedRace[];
}) {
  const aShort = (aName.split(' ').pop() || aName).slice(0, 12);
  const bShort = (bName.split(' ').pop() || bName).slice(0, 12);
  const aWins = races.filter(r => r.aWon).length;
  const bWins = races.filter(r => !r.aWon).length;

  return (
    <section className="cmp-sect">
      <div className="cmp-sect-head">
        <div className="cmp-sect-num">No. 02</div>
        <h2>Shared race ledger</h2>
        <div className="cmp-sect-note">{races.length} meeting{races.length !== 1 ? 's' : ''} on file · A — B gap convention</div>
      </div>

      <table className="h2h-tbl">
        <thead>
          <tr>
            <th>Race · edition</th>
            <th style={{ width: 110 }}>{aShort}</th>
            <th style={{ width: 110 }}>{bShort}</th>
            <th style={{ width: 70 }}>Gap</th>
            <th style={{ width: 90 }}>Field edge</th>
            <th style={{ width: 100 }}>Leader</th>
          </tr>
        </thead>
        <tbody>
          {races.map((r, i) => (
            <tr key={i}>
              <td>
                <span className="race-em">{r.label}</span>
                <span className="race-lo">{r.dist}</span>
              </td>
              <td className={`ti ${r.aWon ? 'lead' : 'trail'}`}>
                {fmtSec(r.aSec)}
                <span className="race-lo">{ordSuffix(r.a.pos)} of {r.a.total}</span>
              </td>
              <td className={`ti ${r.aWon ? 'trail' : 'lead'}`}>
                {fmtSec(r.bSec)}
                <span className="race-lo">{ordSuffix(r.b.pos)} of {r.b.total}</span>
              </td>
              <td className={r.aWon ? 'gap-pos' : 'gap-neg'}>
                {r.aWon ? '+' : '−'}{fmtSec(Math.abs(r.aSec - r.bSec))}
              </td>
              <td className={r.shareEdge >= 0 ? 'gap-pos' : 'gap-neg'} title="Difference in share of the field beaten">
                {fmtPts(r.shareEdge)}
              </td>
              <td className={r.aWon ? 'leader-a' : 'leader-b'}>
                {r.aWon ? aShort : bShort}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="tbl-foot">
        <span>
          {aShort} leads {aWins} — {bWins} {bShort}
          {aWins === bWins ? ' · evenly matched' : ''}
        </span>
        <span>▸ marks the faster finisher · field edge in points of field beaten</span>
      </div>
    </section>
  );
}

function ProgressionSection({ aName, bName, aData, bData }: {
  aName: string; bName: string;
  aData: { year: number; sec: number; km: number }[];
  bData: { year: number; sec: number; km: number }[];
}) {
  const aShort = aName.split(' ').pop() || aName;
  const bShort = bName.split(' ').pop() || bName;

  const allKms = Array.from(new Set([...aData.map(d => d.km), ...bData.map(d => d.km)])).sort((a, b) => b - a);
  const kmsWithData = allKms.filter(km => {
    const a = aData.filter(d => d.km === km);
    const b = bData.filter(d => d.km === km);
    return a.length + b.length >= 2;
  });

  if (kmsWithData.length === 0) return null;

  const W = 220, H = 110, PAD = 22;
  const usableW = W - PAD;
  const usableH = H - 20;

  return (
    <section className="cmp-sect">
      <div className="cmp-sect-head">
        <div className="cmp-sect-num">No. 03</div>
        <h2>Progression · all courses</h2>
        <div className="cmp-sect-note">Faster sits higher · each point is a recorded finish</div>
      </div>

      <div className="prog-shell">
        <div className="prog-legend">
          <span className="item"><span className="swatch" /><span className="name">{aShort}</span></span>
          <span className="item"><span className="swatch b" /><span className="name">{bShort}</span></span>
        </div>

        <div className="shape-grid">
          {kmsWithData.map(km => {
            const aKm = aData.filter(d => d.km === km).sort((a, b) => a.year - b.year);
            const bKm = bData.filter(d => d.km === km).sort((a, b) => a.year - b.year);
            const allYears = Array.from(new Set([...aKm.map(d => d.year), ...bKm.map(d => d.year)])).sort();
            const allSecs = [...aKm.map(d => d.sec), ...bKm.map(d => d.sec)];
            const minSec = Math.min(...allSecs);
            const maxSec = Math.max(...allSecs);
            const range = maxSec - minSec || 1;

            const toX = (year: number) => PAD + ((year - allYears[0]) / (allYears[allYears.length - 1] - allYears[0] || 1)) * usableW;
            const toY = (sec: number) => 10 + ((sec - minSec) / range) * usableH;
            const path = (pts: { year: number; sec: number }[]) => pts.map((d, i) => `${i === 0 ? 'M' : 'L'}${toX(d.year).toFixed(1)},${toY(d.sec).toFixed(1)}`).join(' ');

            const aBest = aKm.length ? aKm.reduce((a, b) => a.sec < b.sec ? a : b) : null;
            const bBest = bKm.length ? bKm.reduce((a, b) => a.sec < b.sec ? a : b) : null;
            const aLeads = aBest && bBest ? aBest.sec < bBest.sec : null;

            return (
              <div key={km} className="shape-cell">
                <div className="sh">
                  <span>{fmtKm(km)}</span>
                  {aBest && bBest && aLeads !== null && (
                    <span className={`edge-mark ${aLeads ? 'a' : 'b'}`}>
                      {aLeads ? 'A' : 'B'} · {fmtSec(Math.abs(aBest.sec - bBest.sec))} ahead
                    </span>
                  )}
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: 'block', overflow: 'visible' }}>
                  <line x1={PAD} x2={W} y1={H / 3} y2={H / 3} stroke="currentColor" strokeOpacity="0.06" />
                  <line x1={PAD} x2={W} y1={H * 2 / 3} y2={H * 2 / 3} stroke="currentColor" strokeOpacity="0.06" />
                  {aKm.length > 0 && <path d={path(aKm)} fill="none" stroke="var(--aA)" strokeWidth="1.2" />}
                  {aKm.map(d => <circle key={d.year} cx={toX(d.year)} cy={toY(d.sec)} r="2" fill="var(--aA)" />)}
                  {bKm.length > 0 && <path d={path(bKm)} fill="none" stroke="var(--aB)" strokeWidth="1.2" />}
                  {bKm.map(d => <circle key={d.year} cx={toX(d.year)} cy={toY(d.sec)} r="2" fill="var(--aB)" />)}
                </svg>
                <div className="yrs">
                  {allYears.map(y => <span key={y}>'{String(y).slice(2)}</span>)}
                </div>
              </div>
            );
          })}
        </div>

        <div className="prog-foot">
          <span>Best per year per distance across all courses on file</span>
          <span>Edge marks · A — B sign convention</span>
        </div>
      </div>
    </section>
  );
}

function DistributionSection({ aName, bName, races }: {
  aName: string; bName: string; races: SharedRace[];
}) {
  const aShort = aName.split(' ').pop() || aName;
  const bShort = bName.split(' ').pop() || bName;
  if (races.length === 0) return null;

  const aWins = races.filter(r => r.aWon).length;
  const bWins = races.filter(r => !r.aWon).length;

  const byDist: Record<string, { a: number; b: number }> = {};
  const byYear: Record<number, { a: number; b: number }> = {};
  races.forEach(r => {
    byDist[r.dist] ??= { a: 0, b: 0 };
    byYear[r.year] ??= { a: 0, b: 0 };
    if (r.aWon) { byDist[r.dist].a++; byYear[r.year].a++; }
    else { byDist[r.dist].b++; byYear[r.year].b++; }
  });

  const distEntries = Object.entries(byDist).sort((a, b) => {
    const aKm = parseFloat(a[0]);
    const bKm = parseFloat(b[0]);
    return bKm - aKm;
  });
  const yearEntries = Object.entries(byYear).map(([y, v]) => ([parseInt(y), v] as [number, { a: number; b: number }])).sort((a, b) => a[0] - b[0]);

  return (
    <section className="cmp-sect">
      <div className="cmp-sect-head">
        <div className="cmp-sect-num">No. 04</div>
        <h2>Distribution of shared races</h2>
        <div className="cmp-sect-note">{races.length} meetings · faster finisher counted toward leading column</div>
      </div>

      <div className="dist-grid">
        <div className="dist-cell">
          <div className="dh"><span>By distance</span><span>{races.length} meetings</span></div>
          <div className="dist-head-row"><span /><span>Distance</span><span className="a-h">A</span><span className="b-h">B</span><span className="t-h">T</span></div>
          <ul className="dist-stack">
            {distEntries.map(([dist, v]) => {
              const tot = v.a + v.b;
              return (
                <li key={dist} style={{ '--a': `${v.a}fr`, '--b': `${v.b}fr`, '--t': '0fr' } as React.CSSProperties}>
                  <span className="nm">{dist}</span>
                  <span className="bar"><span className="ba" /><span className="bb" /><span className="bt" /></span>
                  <span className="a-v">{v.a}</span>
                  <span className="b-v">{v.b}</span>
                  <span className="t-v">{tot}</span>
                </li>
              );
            })}
          </ul>
          <div className="dist-totals">
            <span /><span>Total</span>
            <span className="a-tt">{aWins}</span>
            <span className="b-tt">{bWins}</span>
            <span className="t-tt">{races.length}</span>
          </div>
        </div>

        <div className="dist-cell">
          <div className="dh"><span>By year</span><span>{yearEntries.length} seasons</span></div>
          <div className="dist-head-row"><span /><span>Year</span><span className="a-h">A</span><span className="b-h">B</span><span className="t-h">T</span></div>
          <ul className="dist-stack">
            {yearEntries.map(([year, v]) => {
              const tot = v.a + v.b;
              return (
                <li key={year} style={{ '--a': `${v.a}fr`, '--b': `${v.b}fr`, '--t': '0fr' } as React.CSSProperties}>
                  <span className="nm">{year}</span>
                  <span className="bar"><span className="ba" /><span className="bb" /><span className="bt" /></span>
                  <span className="a-v">{v.a}</span>
                  <span className="b-v">{v.b}</span>
                  <span className="t-v">{tot}</span>
                </li>
              );
            })}
          </ul>
          <div className="dist-totals">
            <span /><span>Total</span>
            <span className="a-tt">{aWins}</span>
            <span className="b-tt">{bWins}</span>
            <span className="t-tt">{races.length}</span>
          </div>
        </div>

        <div className="dist-cell">
          <div className="dh"><span>Summary</span></div>
          <div style={{ marginTop: 8 }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 36, letterSpacing: '-0.02em', lineHeight: 1, color: 'var(--ink)' }}>
              {aWins}
              <span style={{ color: 'var(--meta)', fontSize: 22, margin: '0 8px' }}>—</span>
              {bWins}
            </div>
            <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: 10.5, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--meta)' }}>
              {aWins > bWins ? `${aShort} leads` : aWins < bWins ? `${bShort} leads` : 'Evenly matched'} · {races.length} races
            </div>
            <div style={{ marginTop: 24, fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontSize: 13, lineHeight: 1.6, color: 'var(--meta)' }}>
              {aShort} holds a {((aWins / races.length) * 100).toFixed(0)}% win rate across {races.length} shared meeting{races.length !== 1 ? 's' : ''}.
            </div>
          </div>
        </div>
      </div>

      <div className="tbl-foot">
        <span>Sample may be uneven across years. Road finishes dominate.</span>
      </div>
    </section>
  );
}

function MethodologySection({ raceName }: { raceName: string }) {
  return (
    <section className="cmp-sect">
      <div className="cmp-sect-head">
        <div className="cmp-sect-num">No. 05</div>
        <h2>Methodology · assumptions in force</h2>
        <div className="cmp-sect-note">Reflects current settings</div>
      </div>

      <div className="methodology-grid">
        <div className="meth-col-l">
          <div className="k">On reading these results</div>
          <h3>What the figures do and do not claim.</h3>
          <p>LOGS is a reference, not a verdict. Edge values describe an observed lean across a defined sample; they should not be read as a forecast.</p>
        </div>
        <div className="meth-col-r">
          <ol>
            {/* States what is actually enforced. The archive certifies and
                verifies nothing — it records results as each event published
                them — and the one real exclusion is the shared-name guard in
                useCanonSelection, which every entry path passes through. */}
            <li><span className="k">Cohort</span><span className="v">Individual road finishes recorded in the archive, as published by each event. Trail results are excluded, and so are profiles that may combine several runners of the same name.</span></li>
            <li><span className="k">Equivalency</span><span className="v">Cross-distance equivalency uses the Riegel formula t₂ = t₁ · (d₂/d₁)^1.06. Applied only where same-distance data is unavailable.</span></li>
            <li><span className="k">Normalization</span><span className="v">Default mode is race time, actual — no age or gender adjustment.</span></li>
            <li><span className="k">Course parity</span><span className="v">Re-measured or re-routed courses are flagged in the race page; figures treat each edition as a distinct cohort.</span></li>
            <li><span className="k">Identity</span><span className="v">Each athlete is their canonical profile, the same record as their athlete page. A meeting is the same race, year and distance on both profiles.</span></li>
            <li><span className="k">Field share</span><span className="v">Field beaten is the share of other finishers behind: (finishers − place) ÷ (finishers − 1). It lets a 40th of 4,000 be read beside a 4th of 120.</span></li>
            <li><span className="k">Best race</span><span className="v">In race-time mode the best-placed edition is estimated from each edition's field quantiles, across every registered road event at the same distance with at least 100 finishers.</span></li>
            <li><span className="k">Confidence</span><span className="v">High when shared-race sample ≥ 5 meetings; otherwise reported as moderate or low.</span></li>
          </ol>
        </div>
      </div>
    </section>
  );
}

function ExtendSection({ aName, bName, raceName, year }: {
  aName: string; bName: string; raceName: string; year: number;
}) {
  const aShort = aName.split(' ').pop() || aName;
  const bShort = bName.split(' ').pop() || bName;

  return (
    <section className="cmp-sect">
      <div className="cmp-sect-head">
        <div className="cmp-sect-num">No. 06</div>
        <h2>Extend this analysis</h2>
        <div className="cmp-sect-note">Each card opens a configured query</div>
      </div>

      <div className="related-grid">
        <div className="related-cell">
          <div className="k">No. 01 · Re-cast as cohort</div>
          <h4>Both athletes against the {year} field</h4>
          <ul>
            <li><span className="nm">{aShort}</span><span className="vv">{year} {raceName}</span></li>
            <li><span className="nm">{bShort}</span><span className="vv">{year} {raceName}</span></li>
            <li><span className="nm">Field</span><span className="vv">{raceName} {year}</span></li>
          </ul>
          <span className="more">Switch to Race time mode →</span>
        </div>
        <div className="related-cell">
          <div className="k">No. 02 · Adjacent pairings</div>
          <h4>Athletes with overlapping shared races</h4>
          <ul>
            <li><span className="nm">Similar matchup profiles</span><span className="vv">archive</span></li>
            <li><span className="nm">Athletes index A–Z</span><span className="vv">index</span></li>
          </ul>
          <span className="more">Open athletes index ↗</span>
        </div>
        <div className="related-cell">
          <div className="k">No. 03 · Saved queries</div>
          <h4>Analytical templates</h4>
          <ul>
            <li><span className="nm">Age-graded comparison</span><span className="vv">mode 03 · preview</span></li>
            <li><span className="nm">Course revision splits</span><span className="vv">historic</span></li>
            <li><span className="nm">Surface penalty audit</span><span className="vv">trail / road</span></li>
          </ul>
          <span className="more">Open query library ↗</span>
        </div>
      </div>
    </section>
  );
}

function AthletesCanvas({
  aRow, bRow, careerBests, aStats, bStats, sharedRaces, aProgression, bProgression,
  raceName, currentYear, distLabel, h2hA, h2hB, setH2hA, setH2hB,
  gender, setGender, loadingA, loadingB, noticeA, noticeB,
}: {
  aRow: H2HRow | null; bRow: H2HRow | null;
  careerBests: { km: number; aSecBest: number | null; bSecBest: number | null }[];
  aStats: CompareStats | null; bStats: CompareStats | null;
  sharedRaces: SharedRace[]; aProgression: { year: number; sec: number; km: number }[];
  bProgression: { year: number; sec: number; km: number }[]; raceName: string;
  currentYear: number; distLabel: string; h2hA: string; h2hB: string;
  setH2hA: (v: string) => void; setH2hB: (v: string) => void;
  gender: string; setGender: (v: string) => void;
  loadingA?: boolean; loadingB?: boolean;
  noticeA?: string; noticeB?: string;
}) {
  const [dropA, setDropA] = useState(false);
  const [dropB, setDropB] = useState(false);
  const refA = useRef<HTMLDivElement>(null);
  const refB = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Local query state for the search inputs — kept separate from h2hA/h2hB
  // (the committed selections, as slugs) so keystrokes don't trigger a load.
  const [queryA, setQueryA] = useState(() => slugToQuery(h2hA));
  const [queryB, setQueryB] = useState(() => slugToQuery(h2hB));

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (refA.current && !refA.current.contains(e.target as Node)) setDropA(false);
      if (refB.current && !refB.current.contains(e.target as Node)) setDropB(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const hasAny = aRow || bRow;

  const edgePct = useMemo(() => {
    if (!sharedRaces.length) return 0;
    const diffs = sharedRaces.map(r => (r.bSec - r.aSec) / Math.max(r.aSec, r.bSec) * 100);
    return diffs.reduce((a, b) => a + b, 0) / diffs.length;
  }, [sharedRaces]);

  const avgGapSec = useMemo(() => {
    if (!sharedRaces.length) return 0;
    const gaps = sharedRaces.map(r => Math.abs(r.aSec - r.bSec));
    return gaps.reduce((a, b) => a + b, 0) / gaps.length;
  }, [sharedRaces]);

  const narrowestGapSec = useMemo(() => {
    if (!sharedRaces.length) return 0;
    return Math.min(...sharedRaces.map(r => Math.abs(r.aSec - r.bSec)));
  }, [sharedRaces]);

  const seriesRecord: [number, number] = useMemo(() => {
    const a = sharedRaces.filter(r => r.aWon).length;
    const b = sharedRaces.filter(r => !r.aWon).length;
    return [a, b];
  }, [sharedRaces]);

  const aName = aRow?.name || h2hA || 'Athlete A';
  const bName = bRow?.name || h2hB || 'Athlete B';

  // Map career bests with lead markers
  const aPbs = careerBests.map(({ km, aSecBest, bSecBest }) => ({
    km, sec: aSecBest!, leadA: aSecBest != null && (bSecBest == null || aSecBest < bSecBest),
  })).filter(x => x.sec != null);
  const bPbs = careerBests.map(({ km, aSecBest, bSecBest }) => ({
    km, sec: bSecBest!, leadA: aSecBest != null && (bSecBest == null || aSecBest < bSecBest),
  })).filter(x => x.sec != null);

  function handleShare() {
    track('Compare Shared');
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div>
      <div className="compare-hero">
        <AthleteCard
          side="a" row={aRow} stats={aStats} careerBests={aPbs} raceName={raceName} year={currentYear}
          searchQuery={queryA} setSearchQuery={setQueryA}
          onSelectAthlete={(name, slug) => { setQueryA(name); setH2hA(slug ?? name); }}
          onClearAthlete={() => { setQueryA(''); setH2hA(''); }}
          dropOpen={dropA} setDropOpen={setDropA} searchRef={refA}
          loadingFromUrl={loadingA} notice={noticeA}
        />
        <AthleteCard
          side="b" row={bRow} stats={bStats} careerBests={bPbs} raceName={raceName} year={currentYear}
          searchQuery={queryB} setSearchQuery={setQueryB}
          onSelectAthlete={(name, slug) => { setQueryB(name); setH2hB(slug ?? name); }}
          onClearAthlete={() => { setQueryB(''); setH2hB(''); }}
          dropOpen={dropB} setDropOpen={setDropB} searchRef={refB}
          loadingFromUrl={loadingB} notice={noticeB}
        />
      </div>

      {aRow && bRow && (
        <div className="cmp-share-strip">
          <button className="cmp-share-btn" onClick={handleShare}>
            {copied ? 'Copied!' : 'Share comparison'}
          </button>
        </div>
      )}

      {aStats && bStats && (
        <CareerSection aName={aName} bName={bName} a={aStats} b={bStats} />
      )}

      {sharedRaces.length > 0 && (
        <EdgeBar
          aName={aName} bName={bName}
          edgePct={edgePct} avgGapSec={avgGapSec}
          seriesRecord={seriesRecord} narrowestGapSec={narrowestGapSec}
          totalRaces={sharedRaces.length}
        />
      )}

      {sharedRaces.length > 0 && (
        <SharedRaceLedger aName={aName} bName={bName} races={sharedRaces} />
      )}

      {(aProgression.length > 0 || bProgression.length > 0) && (
        <ProgressionSection aName={aName} bName={bName} aData={aProgression} bData={bProgression} />
      )}

      {sharedRaces.length > 1 && (
        <DistributionSection aName={aName} bName={bName} races={sharedRaces} />
      )}

      <MethodologySection raceName={raceName} />

      {hasAny && (
        <ExtendSection aName={aName} bName={bName} raceName={raceName} year={currentYear} />
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────

// ── Popular athlete chips ────────────────────────────────
const POPULAR_ATHLETES = ['Jack Moody', 'Ben Twyman', 'Brent Godfrey', 'Josh Voss', 'Daniel Balchin'];

export default function Compare() {
  const [searchParams] = useSearchParams();
  const initialTime = searchParams.get('time') || '3:15:10';
  const initialDist = (searchParams.get('dist') as DistId) || '42';
  const paramA = searchParams.get('a');
  const paramB = searchParams.get('b');

  // Race-time view when a time is linked (the athlete page's "compare this
  // time" button); otherwise the athletes view.
  const [mode] = useState<Mode>(searchParams.get('time') ? 'racetime' : 'athletes');
  const [input, setInput] = useState(initialTime);
  const [committed, setCommitted] = useState(initialTime);
  const [venue] = useState<Venue>('akl');
  const [distId] = useState<DistId>(initialDist);
  const [gender, setGender] = useState('all');
  const [ag] = useState('all');
  // Selected athletes, as canonical profile slugs (also the ?a= / ?b= params).
  const [h2hA, setH2hA] = useState(() => paramA ?? '');
  const [h2hB, setH2hB] = useState(() => paramB ?? '');
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [loadedKeys, setLoadedKeys] = useState<Set<string>>(new Set());

  // Shared-name clusters are not comparable: a profile that may combine
  // several runners would put one person's time beside another's name.
  const sharedNames = useSharedNames();
  const profA = useCanonSelection(h2hA, sharedNames);
  const profB = useCanonSelection(h2hB, sharedNames);

  // Analytics: one 'Compare' per head-to-head pair that loads, and one per
  // race-time visit. Never athlete names or the time entered. `source` says
  // whether the comparison came in on a link (?a=&b= or ?time=) or was picked here.
  const trackedPairRef = useRef('');
  const [linkedPair] = useState(() => `${paramA ?? ''}|${paramB ?? ''}`);
  useEffect(() => {
    if (mode !== 'athletes' || !profA.profile || !profB.profile) return;
    const pair = `${h2hA}|${h2hB}`;
    if (trackedPairRef.current === pair) return;
    trackedPairRef.current = pair;
    track('Compare', { mode: 'athletes', source: pair === linkedPair ? 'link' : 'picked' });
  }, [mode, profA.profile, profB.profile, h2hA, h2hB, linkedPair]);
  useEffect(() => {
    if (mode === 'racetime') track('Compare', { mode: 'racetime', source: 'link' });
  }, [mode]);

  const race = useMemo(() => getRaceConfig(venue, distId), [venue, distId]);
  const currentYear = race.years[race.years.length - 1];
  const currentKm = distId === '42' ? 42.195 : 21.0975;
  const distLabel = distId === '42' ? 'Marathon · 42.2 km' : 'Half marathon · 21.1 km';

  const markLoaded = useCallback((key: string) => {
    setLoadedKeys(prev => { const n = new Set(prev); n.add(key); return n; });
  }, []);

  // Race-time view: the selected course's editions only. Every other field
  // comes from the build's quantile summary (fields.json), not its results file.
  useEffect(() => {
    if (mode !== 'racetime') return;
    race.years.forEach(y => { race.loadYear(y).then(() => markLoaded(`${venue}-${distId}-${y}`)); });
  }, [mode, race, venue, distId, markLoaded]);

  const [fieldEvents, setFieldEvents] = useState<FieldEvent[]>([]);
  useEffect(() => {
    if (mode !== 'racetime') return;
    let live = true;
    loadFieldEvents().then(f => { if (live) setFieldEvents(f); });
    return () => { live = false; };
  }, [mode]);

  const currentRows = useMemo(
    () => race.getYear(currentYear),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [venue, distId, currentYear, loadedKeys]
  );

  // Race-time mode
  const interpretation = useMemo(() => {
    const t = committed.trim();
    if (!t) return { kind: 'empty' as const };
    if (/^\d{1,5}$/.test(t)) {
      const bib = parseInt(t, 10);
      const hit = currentRows.find(r => r.bib === bib);
      if (hit) return { kind: 'athlete' as const, row: hit, sec: hit.sec };
    }
    const s = parseTimeInput(t);
    if (s != null && s > 30 && s < 24 * 3600) return { kind: 'time' as const, sec: s };
    const lower = t.toLowerCase();
    const hit = currentRows.find(r => r.name.toLowerCase().includes(lower));
    if (hit) return { kind: 'athlete' as const, row: hit, sec: hit.sec };
    return { kind: 'unknown' as const, text: t };
  }, [committed, currentRows]);

  const sec = interpretation.kind === 'time' || interpretation.kind === 'athlete'
    ? interpretation.sec : null;

  const cohortRows = useMemo(() => {
    return currentRows.filter(r => {
      if (gender !== 'all' && !r.cat.startsWith(gender)) return false;
      if (ag !== 'all' && !r.cat.includes(ag)) return false;
      return true;
    });
  }, [currentRows, gender, ag]);

  const placement = useMemo((): Placement | null => {
    if (sec == null || cohortRows.length === 0) return null;
    let beat = 0, behind = 0, ties = 0;
    for (const r of cohortRows) {
      if (r.sec > sec) beat++;
      else if (r.sec < sec) behind++;
      else ties++;
    }
    return { beat, behind, ties, pos: behind + 1, pct: ((beat + ties / 2) / cohortRows.length) * 100, total: cohortRows.length };
  }, [sec, cohortRows]);

  const fieldStats = useMemo((): FieldStats | null => {
    if (currentRows.length === 0) return null;
    const sorted = [...currentRows].sort((a, b) => a.sec - b.sec);
    return { rows: currentRows, winner: sorted[0].sec, median: sorted[Math.floor(sorted.length / 2)].sec, last: sorted[sorted.length - 1].sec };
  }, [currentRows]);

  const yearStrip = useMemo((): YearStripItem[] => {
    const prefix = `${venue}-${distId}`;
    return race.years.map(y => {
      const key = `${prefix}-${y}`;
      const rows = race.getYear(y);
      if (!loadedKeys.has(key)) return { year: y, loading: true };
      if (rows.length === 0) return { year: y, cancelled: true };
      if (sec == null) return { year: y, loading: true };
      const sorted = [...rows].sort((a, b) => a.sec - b.sec);
      let behind = 0;
      for (const r of rows) if (r.sec < sec) behind++;
      return {
        year: y, percentile: (behind / rows.length) * 100,
        beat: rows.length - behind, behind, finishers: rows.length,
        medianSec: sorted[Math.floor(sorted.length / 2)].sec,
      };
    });
  }, [sec, venue, distId, race, loadedKeys]);

  // Every registered road event and year (fields.json is built from
  // roadEvents.mjs, so a new race is included with no edit here).
  const bestRace = useMemo((): BestRace | null => {
    if (sec == null) return null;
    let best: BestRace | null = null;
    // Same distance only (the Riegel factor then just absorbs small course
    // differences), and fields of 100+: converting a marathon time down to a
    // 5k, or winning a 40-runner field, says little about the time itself.
    for (const ev of fieldEvents) {
      if (Math.abs(ev.km / currentKm - 1) > 0.05) continue;
      const equivSec = sec * Math.pow(ev.km / currentKm, 1.06);
      for (const [y, f] of Object.entries(ev.years)) {
        if (f.n < 100) continue;
        const pct = shareFaster(f.q, equivSec);
        const pos = Math.round((pct / 100) * f.n) + 1;
        const candidate: BestRace = { year: Number(y), raceName: ev.label, equivSec, pos, total: f.n, pct };
        if (!best || candidate.pct < best.pct) best = candidate;
      }
    }
    return best;
  }, [sec, currentKm, fieldEvents]);

  // Athletes view: everything derives from the two canonical profiles.
  const aRow = useMemo(() => rowOf(profA.profile), [profA.profile]);
  const bRow = useMemo(() => rowOf(profB.profile), [profB.profile]);
  const aStats = useMemo(() => (profA.profile ? compareStats(profA.profile) : null), [profA.profile]);
  const bStats = useMemo(() => (profB.profile ? compareStats(profB.profile) : null), [profB.profile]);

  // Keep the URL shareable: canonical slugs once both are resolved.
  // Keyed on the slugs, not the profile objects, so a re-fetch of the same
  // athlete doesn't push a duplicate history entry.
  const slugA = profA.profile?.slug;
  const slugB = profB.profile?.slug;
  useEffect(() => {
    if (mode !== 'athletes') return;
    if (slugA && slugB) {
      const url = new URL(window.location.href);
      url.searchParams.set('a', slugA);
      url.searchParams.set('b', slugB);
      history.pushState(null, '', url.toString());
    }
  }, [slugA, slugB, mode]);

  const loadingA = profA.status === 'loading';
  const loadingB = profB.status === 'loading';
  const noticeOf = (s: SelStatus) => (s === 'notfound' ? 'Athlete not found — try another search'
    : s === 'shared' ? 'Shared name — this profile may combine several runners, so it is not compared'
    : undefined);
  const noticeA = noticeOf(profA.status);
  const noticeB = noticeOf(profB.status);

  const careerBestRows = useMemo(() => {
    const aMap = profA.profile ? careerBests(profA.profile) : new Map<string, number>();
    const bMap = profB.profile ? careerBests(profB.profile) : new Map<string, number>();
    const ids = [...new Set([...aMap.keys(), ...bMap.keys()])].sort((x, y) => DIST_KM[y] - DIST_KM[x]);
    return ids.map(id => ({ km: DIST_KM[id], aSecBest: aMap.get(id) ?? null, bSecBest: bMap.get(id) ?? null }));
  }, [profA.profile, profB.profile]);

  const aProgression = useMemo(() => (profA.profile ? progression(profA.profile) : []), [profA.profile]);
  const bProgression = useMemo(() => (profB.profile ? progression(profB.profile) : []), [profB.profile]);

  const sharedRaces = useMemo((): SharedRace[] => (
    profA.profile && profB.profile ? meetings(profA.profile, profB.profile) : []
  ), [profA.profile, profB.profile]);

  const commit = () => setCommitted(input);
  const onKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter') commit(); };

  return (
    <main>
      {/* Tool head */}
      <section className="page-head">
        <div className="page">
          <div className="eyebrow mb-16">Compare · Statistical analysis</div>
          <div className="page-head-row">
            <h1 className="page-title">Compare</h1>
            <p className="page-lede">
              Place any finish time, or any two athletes with finisher data, into the field of recorded New Zealand results — percentile, equivalent placement, historical context.
            </p>
          </div>
        </div>
      </section>


      {mode === 'athletes' ? (
        <div className="cmp-athletes-shell page">
          <AthletesCanvas
            aRow={aRow} bRow={bRow}
            careerBests={careerBestRows}
            aStats={aStats} bStats={bStats}
            sharedRaces={sharedRaces}
            aProgression={aProgression}
            bProgression={bProgression}
            raceName={race.name}
            currentYear={currentYear}
            distLabel={distLabel}
            h2hA={h2hA} h2hB={h2hB}
            setH2hA={setH2hA} setH2hB={setH2hB}
            gender={gender} setGender={setGender}
            loadingA={loadingA} loadingB={loadingB}
            noticeA={noticeA} noticeB={noticeB}
          />
        </div>
      ) : (
        <div className="compare-shell-new">
          <aside className="rail-new">
            <div className="rail-head-label">Race-time inputs</div>
            <div className="rail-field">
              <div className="rail-label"><span>Finish time</span></div>
              <input
                className="rail-input"
                placeholder="h:mm:ss"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={onKey}
                onBlur={commit}
              />
            </div>
            <div className="rail-field" style={{ marginTop: 4 }}>
              <div className="rail-label"><span>Normalise</span></div>
              <select className="rail-sel">
                <option>Race time (actual)</option>
                <option>Age-graded</option>
              </select>
            </div>
            <hr className="rail-hr" />
            <button className="rail-reset" onClick={() => { setInput('3:15:10'); setCommitted('3:15:10'); }}>
              Reset ↻
            </button>
          </aside>
          <section className="canvas-new">
            <RaceTimeCanvas
              sec={sec}
              raceName={race.name}
              dist={race.km}
              year={currentYear}
              gender={gender}
              placement={placement}
              fieldStats={fieldStats}
              yearStrip={yearStrip}
              hoveredYear={hoveredYear}
              setHoveredYear={setHoveredYear}
              bestRace={bestRace}
              interpretation={interpretation}
            />
          </section>
        </div>
      )}
    </main>
  );
}
