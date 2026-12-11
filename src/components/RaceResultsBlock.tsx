import { useState, useMemo, useEffect, useRef } from 'react';
import { fmtPlace } from '@/lib/formatPlace';
import { fmtCat } from '@/lib/formatCat';
import { useSearchParams } from 'react-router-dom';
import { loadResults, loadRotorua, loadRotoruaHalf, loadChc, loadChcHalf, loadHb, loadHbHalf, loadQt, loadQtHalf, loadWaterfrontHalf, loadWaterfront10k, loadDevHalf, loadDev10k, loadCoastHalf, loadOmahaHalf, loadOmaha10k, loadMaraetaiHalf, loadMaraetai10k, loadKerikeriHalf, loadWellingtonMar, loadWellingtonHalf, loadOnehungaHalf, loadOnehunga10k, loadOrewaHalf, loadOrewa10k, loadTamakiHalf, loadTamaki10k, loadMtmHalf, loadMtm10k, loadMtm5k, yearStats, halfStats, rotoruaStats, rotoruaHalfStats, YEARS, ROTORUA_YEARS, type ResultRow } from '@/data/logsDataExt';
import { loadRoadResults } from '@/data/logsDataExt';
import { ROAD_EVENTS } from '@/data/roadEvents.mjs';
import type { YearStat } from '@/data/logsDataExt';
import { chcStats, chcHalfStats, CHC_YEARS } from '@/data/chcData';
import { hbStats, hbHalfStats, HB_YEARS } from '@/data/hbData';
import { qtStats, qtHalfStats, QT_YEARS } from '@/data/qtData';
import { wfHalfStats, wf10kStats, WF_YEARS } from '@/data/waterfrontData';
import { devHalfStats, dev10kStats, DEV_HALF_YEARS, DEV_10K_YEARS } from '@/data/devonportData';
import { coastStats, COAST_YEARS } from '@/data/coatesvilleData';
import { omahaHalfStats, omaha10kStats, OMAHA_HALF_YEARS, OMAHA_10K_YEARS } from '@/data/omahaData';
import { maraetaiHalfStats, maraetai10kStats, MARAETAI_HALF_YEARS, MARAETAI_10K_YEARS } from '@/data/maraetaiData';
import { kerikeriStats, KERIKERI_YEARS } from '@/data/kerikeriData';
import { wellingtonMarStats, wellingtonHalfStats, WELLINGTON_MAR_YEARS, WELLINGTON_HALF_YEARS } from '@/data/wellingtonData';
import { onehungaHalfStats, onehunga10kStats, ONEHUNGA_HALF_YEARS, ONEHUNGA_10K_YEARS } from '@/data/onehungaData';
import { orewaHalfStats, orewa10kStats, OREWA_HALF_YEARS, OREWA_10K_YEARS } from '@/data/orewaData';
import { tamakiHalfStats, tamaki10kStats, TAMAKI_HALF_YEARS, TAMAKI_10K_YEARS } from '@/data/tamakiData';
import { mtmHalfStats, mtm10kStats, mtm5kStats, MTM_HALF_YEARS, MTM_10K_YEARS, MTM_5K_YEARS } from '@/data/mtmData';
import FullResultsOverlay from './FullResultsOverlay';
import { normalise, getAthleteSlug, preloadAthleteIndex } from '@/data/athleteProfiles';
import type { RaceResultsId } from '@/data/raceMeta';
import { ResultName } from '@/components/ResultName';
import { ResultTime, ClockSwitch, ClockNote } from '@/components/ResultTime';
import { useClockView } from '@/lib/useClockView';
import { asPublished } from '@/lib/asPublished';
import { raceDayLong } from '@/data/raceDates';
import '../styles/race-results.css';

interface RaceResultsBlockProps {
  dist: string;
  raceId?: RaceResultsId;
  /** Years this race actually has, newest-first order applied internally. */
  years?: readonly number[];
  /** This distance's own per-year stats. */
  stats?: YearStat[];
  initialYear?: number;
  /** Race + distance name, for the full-results overlay header. */
  title?: string;
  /** Race page slug, for the race day shown under the heading. */
  raceSlug?: string;
  onOpenAthlete?: (name: string) => void;
}

export default function RaceResultsBlock({ dist, raceId = 'auckland', years: yearsProp, stats: statsProp, initialYear, title, raceSlug, onOpenAthlete }: RaceResultsBlockProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const isRotorua = raceId === 'rotorua';
  const isRotoruaHalf = raceId === 'rotorua-half';
  const isChc = raceId === 'chc';
  const isChcHalf = raceId === 'chc-half';
  const isHb = raceId === 'hb';
  const isHbHalf = raceId === 'hb-half';
  const isQt = raceId === 'qt';
  const isQtHalf = raceId === 'qt-half';
  const isWfHalf = raceId === 'wf-half';
  const isWf10k = raceId === 'wf-10k';
  const isDevHalf = raceId === 'dev-half';
  const isDev10k = raceId === 'dev-10k';
  const isCoastHalf = raceId === 'coast-half';
  const isOmahaHalf = raceId === 'omaha-half';
  const isOmaha10k = raceId === 'omaha-10k';
  const isMaraetaiHalf = raceId === 'maraetai-half';
  const isMaraetai10k = raceId === 'maraetai-10k';
  const isKerikeriHalf = raceId === 'kerikeri-half';
  const isWellingtonMar = raceId === 'wellington-mar';
  const isWellingtonHalf = raceId === 'wellington-half';
  const isOnehungaHalf = raceId === 'onehunga-half';
  const isOnehunga10k = raceId === 'onehunga-10k';
  const isOrewaHalf = raceId === 'orewa-half';
  const isOrewa10k = raceId === 'orewa-10k';
  const isTamakiHalf = raceId === 'tamaki-half';
  const isTamaki10k = raceId === 'tamaki-10k';
  const isMtmHalf = raceId === 'mtm-half';
  const isMtm10k = raceId === 'mtm-10k';
  const isMtm5k = raceId === 'mtm-5k';
  // A race registered in ROAD_EVENTS carries its own year list (derived from
  // its stats); only the legacy races fall through to the chain below, whose
  // final fallback is Auckland's years and would otherwise be silently wrong.
  const availableYears = yearsProp?.length ? [...yearsProp].sort((a, b) => b - a)
    : (isChc || isChcHalf)
    ? [...CHC_YEARS].reverse()
    : (isRotorua || isRotoruaHalf) ? [...ROTORUA_YEARS].reverse()
    : (isHb || isHbHalf) ? [...HB_YEARS].reverse()
    : (isQt || isQtHalf) ? [...QT_YEARS].reverse()
    : (isWfHalf || isWf10k) ? [...WF_YEARS].reverse()
    : isDevHalf ? [...DEV_HALF_YEARS].reverse()
    : isDev10k ? [...DEV_10K_YEARS].reverse()
    : isCoastHalf ? [...COAST_YEARS].reverse()
    : isOmahaHalf ? [...OMAHA_HALF_YEARS].reverse()
    : isOmaha10k ? [...OMAHA_10K_YEARS].reverse()
    : isMaraetaiHalf ? [...MARAETAI_HALF_YEARS].reverse()
    : isMaraetai10k ? [...MARAETAI_10K_YEARS].reverse()
    : isKerikeriHalf ? [...KERIKERI_YEARS].reverse()
    : isWellingtonMar ? [...WELLINGTON_MAR_YEARS].reverse()
    : isWellingtonHalf ? [...WELLINGTON_HALF_YEARS].reverse()
    : isOnehungaHalf ? [...ONEHUNGA_HALF_YEARS].reverse()
    : isOnehunga10k ? [...ONEHUNGA_10K_YEARS].reverse()
    : isOrewaHalf ? [...OREWA_HALF_YEARS].reverse()
    : isOrewa10k ? [...OREWA_10K_YEARS].reverse()
    : isTamakiHalf ? [...TAMAKI_HALF_YEARS].reverse()
    : isTamaki10k ? [...TAMAKI_10K_YEARS].reverse()
    : isMtmHalf ? [...MTM_HALF_YEARS].reverse()
    : isMtm10k ? [...MTM_10K_YEARS].reverse()
    : isMtm5k ? [...MTM_5K_YEARS].reverse()
    : [...YEARS].reverse();
  const years = availableYears as number[];

  // Each block has a unique key so it only responds to deep-links aimed at it.
  // Auckland uses the same raceId for both distances, so we disambiguate via dist.
  const blockKey = (raceId === 'auckland')
    ? (dist === '42.2 km' ? 'auckland-full' : 'auckland-half')
    : raceId;

  const urlYear  = searchParams.get('year') ? Number(searchParams.get('year')) : null;
  const urlQ     = searchParams.get('q') ?? '';
  const urlRace  = searchParams.get('race');
  // Only honour the pos param when it targets this specific block (or no race key = legacy link)
  const urlPosRaw = searchParams.get('pos');
  const urlPos = urlPosRaw && (!urlRace || urlRace === blockKey)
    ? Number(urlPosRaw) : null;

  const resolvedInitial = (urlYear && (availableYears as number[]).includes(urlYear))
    ? urlYear
    : initialYear && (availableYears as number[]).includes(initialYear)
      ? initialYear
      : availableYears[0];
  const [year, setYear] = useState<number>(resolvedInitial);
  // If a position deep-link targets this block, start unfiltered so the full leaderboard shows
  const [q, setQ] = useState(urlPos ? '' : urlQ);
  // Jump straight to the page containing the highlighted position
  const [page, setPage] = useState(urlPos ? Math.ceil(urlPos / 10) : 1);
  const [sex, setSex] = useState<'all' | 'M' | 'W'>('all');
  const [fullOpen, setFullOpen] = useState(false);
  const [fullQ, setFullQ] = useState('');
  const [all, setAll] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(false);
  const perPage = 10;

  // Track whether dist has mounted yet so we don't clobber URL-based init on first render
  const distMounted = useRef(false);

  const hasData = true;

  useEffect(() => {
    if (!hasData) return;
    setLoading(true);
    setAll([]);
    const loader = isChcHalf ? loadChcHalf(year)
      : isChc ? loadChc(year)
      : isRotoruaHalf ? loadRotoruaHalf(year)
      : isRotorua ? loadRotorua(year)
      : isHbHalf ? loadHbHalf(year)
      : isHb ? loadHb(year)
      : isQtHalf ? loadQtHalf(year)
      : isQt ? loadQt(year)
      : isWf10k ? loadWaterfront10k(year)
      : isWfHalf ? loadWaterfrontHalf(year)
      : isDevHalf ? loadDevHalf(year)
      : isDev10k ? loadDev10k(year)
      : isCoastHalf ? loadCoastHalf(year)
      : isOmahaHalf ? loadOmahaHalf(year)
      : isOmaha10k ? loadOmaha10k(year)
      : isMaraetaiHalf ? loadMaraetaiHalf(year)
      : isMaraetai10k ? loadMaraetai10k(year)
      : isKerikeriHalf ? loadKerikeriHalf(year)
      : isWellingtonMar ? loadWellingtonMar(year)
      : isWellingtonHalf ? loadWellingtonHalf(year)
      : isOnehungaHalf ? loadOnehungaHalf(year)
      : isOnehunga10k ? loadOnehunga10k(year)
      : isOrewaHalf ? loadOrewaHalf(year)
      : isOrewa10k ? loadOrewa10k(year)
      : isTamakiHalf ? loadTamakiHalf(year)
      : isTamaki10k ? loadTamaki10k(year)
      : isMtmHalf ? loadMtmHalf(year)
      : isMtm10k ? loadMtm10k(year)
      : isMtm5k ? loadMtm5k(year)
      : (raceId && (raceId as string) in ROAD_EVENTS) ? loadRoadResults(raceId as string, year)
      : loadResults(year, dist as '42.2 km' | '21.1 km');
    loader.then(rows => { setAll(rows); setLoading(false); });
  }, [year, dist, raceId, hasData, isRotorua, isRotoruaHalf, isChc, isChcHalf, isHb, isHbHalf, isQt, isQtHalf, isWfHalf, isWf10k, isDevHalf, isDev10k, isCoastHalf, isOmahaHalf, isOmaha10k, isMaraetaiHalf, isMaraetai10k, isKerikeriHalf, isWellingtonMar, isWellingtonHalf, isOnehungaHalf, isOnehunga10k, isOrewaHalf, isOrewa10k, isTamakiHalf, isTamaki10k, isMtmHalf, isMtm10k, isMtm5k]);

  const ql = normalise(q.trim());
  const bibSearch = /^\d+$/.test(ql);
  // The field the table ranks within: everyone, or one sex. Places and gaps
  // are counted inside it, so "Women" shows women's places, not overall ones.
  const field = useMemo(
    () => (sex === 'all' ? all : all.filter(r => r.cat.startsWith(sex))),
    [all, sex],
  );
  // Official order, or the other clock's where the table allows it and the
  // reader chose it (src/lib/secondTime.ts). Places and gaps follow the order shown.
  const clock = useClockView(all, field);
  const placeOf = clock.places;
  const leadSec = clock.rows.length ? clock.rows[0].sec : 0;
  const filtered = useMemo(() => {
    const rows = clock.rows;
    if (!ql) return rows;
    if (bibSearch) {
      return rows.filter(r => String(r.bib).includes(ql) || String(r.pos) === ql);
    }
    return rows.filter(r =>
      normalise(r.name).includes(ql) ||
      r.nat.toLowerCase().includes(ql)
    );
  }, [clock.rows, ql, bibSearch]);

  // Reset to latest year when the *distance* prop changes (skip the initial mount so URL params survive)
  useEffect(() => {
    if (!distMounted.current) { distMounted.current = true; return; }
    setYear(availableYears[0] as number);
    setPage(1);
    setQ('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dist]);

  // Re-sync from URL params on same-page navigation (e.g. clicking a search result that
  // links to this race page with ?year=YYYY&pos=NNN&race=KEY while already on the page)
  useEffect(() => {
    const yr       = searchParams.get('year') ? Number(searchParams.get('year')) : null;
    const qq       = searchParams.get('q') ?? '';
    const raceParam = searchParams.get('race');
    const posRaw    = searchParams.get('pos');
    // Only apply pos navigation when this block is the intended target
    const posForUs  = posRaw && (!raceParam || raceParam === blockKey)
      ? Number(posRaw) : null;

    if (yr && (availableYears as number[]).includes(yr)) setYear(yr);

    if (posForUs) {
      setQ('');
      setPage(Math.ceil(posForUs / 10));
    } else {
      setQ(qq);
      setPage(1);
    }
    // availableYears and blockKey are stable derived values; searchParams is the real dep
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Page is reset in the search input's onChange so programmatic setQ() calls
  // (e.g. from the URL sync effect) don't accidentally clobber the page jump.

  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageRows = filtered.slice((page - 1) * perPage, page * perPage);

  // Resolve multi-race athlete profiles for the visible rows: preload the
  // athlete-index shards for their letters, then re-render so getAthleteSlug hits.
  const [, bumpIndex] = useState(0);
  const idxLoaded = useRef(new Set<string>());
  useEffect(() => {
    const letters = new Set(pageRows.map(r => {
      const c = normalise(r.name)[0];
      return c >= 'a' && c <= 'z' ? c : '_';
    }));
    const missing = [...letters].filter(l => !idxLoaded.current.has(l));
    if (!missing.length) return;
    missing.forEach(l => idxLoaded.current.add(l));
    let cancelled = false;
    Promise.all(pageRows.map(r => preloadAthleteIndex(r.name)))
      .then(() => { if (!cancelled) bumpIndex(v => v + 1); });
    return () => { cancelled = true; };
  }, [pageRows]);

  // Supplied by RaceProfile from the distance's own RACE_META entry. The chain
  // below is legacy-only: its final fallback is Auckland's stats, so a race
  // without a branch reported AUCKLAND's finisher count under its own name.
  const activeStats = statsProp ?? (isChcHalf ? chcHalfStats : isChc ? chcStats : isRotoruaHalf ? rotoruaHalfStats : isRotorua ? rotoruaStats : isHbHalf ? hbHalfStats : isHb ? hbStats : isQtHalf ? qtHalfStats : isQt ? qtStats : isWf10k ? wf10kStats : isWfHalf ? wfHalfStats : isDevHalf ? devHalfStats : isDev10k ? dev10kStats : isCoastHalf ? coastStats : isOmahaHalf ? omahaHalfStats : isOmaha10k ? omaha10kStats : isMaraetaiHalf ? maraetaiHalfStats : isMaraetai10k ? maraetai10kStats : isKerikeriHalf ? kerikeriStats : isWellingtonMar ? wellingtonMarStats : isWellingtonHalf ? wellingtonHalfStats : isOnehungaHalf ? onehungaHalfStats : isOnehunga10k ? onehunga10kStats : isOrewaHalf ? orewaHalfStats : isOrewa10k ? orewa10kStats : isTamakiHalf ? tamakiHalfStats : isTamaki10k ? tamaki10kStats : isMtmHalf ? mtmHalfStats : isMtm10k ? mtm10kStats : isMtm5k ? mtm5kStats : (dist === '21.1 km' ? halfStats : yearStats));
  const stat = activeStats.find(s => s.year === year)!;

  const yi = years.indexOf(year);
  const changeYear = (y: number) => {
    setYear(y);
    setPage(1);
    setSearchParams(prev => {
      const p = new URLSearchParams(prev);
      p.set('year', String(y));
      p.delete('q');   // clear deep-link filter
      p.delete('pos'); // clear position highlight
      return p;
    }, { replace: true });
  };
  const gap = (sec: number) => {
    const d = Math.round(sec - leadSec);
    if (d <= 0) return '—';
    const h = Math.floor(d / 3600), m = Math.floor((d % 3600) / 60), s2 = d % 60;
    return '+' + (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(s2).padStart(2, '0');
  };
  const sexLabel = sex === 'all' ? 'finishers' : sex === 'M' ? 'men' : 'women';
  const fieldCount = loading ? stat?.finishers ?? 0 : field.length;
  const raceDay = raceDayLong(raceSlug, year, dist);

  return (
    <div className="res-block">
      <div className="mb-24">
        <div className="eyebrow mb-8">Results · {dist}</div>
        <h2 className="section-title">
          {year} edition{' '}
          <span style={{ color: 'var(--meta)', fontStyle: 'italic' }}>
            — {fieldCount.toLocaleString()} {sexLabel}
          </span>
        </h2>
        {raceDay && <div className="res-date">{raceDay}</div>}
      </div>

      {/* One control bar: year · field · search · full results */}
      <div className="res-bar">
        <div className="res-year">
          <button className="res-step" disabled={yi >= years.length - 1} onClick={() => changeYear(years[yi + 1])} aria-label="Previous edition">‹</button>
          <div style={{ position: 'relative' }}>
            <select className="res-select" value={year} onChange={e => changeYear(Number(e.target.value))} aria-label="Edition">
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden="true" style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--meta)' }}><path d="M0 0l4 5 4-5z" fill="currentColor" /></svg>
          </div>
          <button className="res-step" disabled={yi <= 0} onClick={() => changeYear(years[yi - 1])} aria-label="Next edition">›</button>
        </div>
        <div className="flex gap-8" role="group" aria-label="Field">
          {([['all', 'All'], ['M', 'Men'], ['W', 'Women']] as const).map(([k, l]) => (
            <button key={k} className={`pill ${sex === k ? 'active' : ''}`} aria-pressed={sex === k}
                    onClick={() => { setSex(k); setPage(1); }}>{l}</button>
          ))}
        </div>
        {clock.info?.canSwitch && !loading && (
          <ClockSwitch info={clock.info} shown={clock.shown} onChange={c => { clock.setShown(c); setPage(1); }} />
        )}
        <div className="res-search">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"
               style={{ position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>
            <circle cx="5" cy="5" r="3.5" /><line x1="7.6" y1="7.6" x2="10.5" y2="10.5" />
          </svg>
          <input className="input" style={{ paddingLeft: 20 }} placeholder="Name, bib or nationality" aria-label="Search results"
                 value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
        </div>
        <button className="res-full" onClick={() => { setFullQ(q); setFullOpen(true); }}>Full results →</button>
      </div>
      {clock.otherView && clock.info && <ClockNote info={clock.info} untimed={clock.untimed} />}
      {ql && !loading && (
        <div className="label mb-16">
          {filtered.length.toLocaleString()} match{filtered.length === 1 ? '' : 'es'} in {year}
        </div>
      )}

      <table className="tbl res-compact">
        <thead>
          <tr>
            <th style={{ width: 56 }}>Pos</th>
            <th>Athlete</th>
            <th className="num res-tcol">Time</th>
            <th className="num res-gcol">Gap</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={4} className="dimmed" style={{ padding: 40, textAlign: 'center' }}>
              Loading {year} results…
            </td></tr>
          ) : pageRows.length === 0 ? (
            <tr><td colSpan={4} className="dimmed" style={{ padding: 40, textAlign: 'center' }}>
              {ql ? `No results match "${q}" in ${year}.` : `No ${sexLabel} recorded in ${year}.`}
            </td></tr>
          ) : pageRows.map((r, i) => {
            const slug = r.withheld ? null : getAthleteSlug(r.name);
            const place = placeOf.get(r);
            const isHighlighted = r.pos === urlPos && !ql && sex === 'all' && !clock.otherView;
            return (
              // Not keyed by position alone: tied finishers share one.
              <tr key={`${r.pos}:${r.sec}:${i}`} className={`row${isHighlighted ? ' row-hl' : ''}${r.unverified ? ' res-queried' : ''}`}>
                <td className={`pos ${place !== undefined && place <= 3 && !clock.otherView ? 'res-podium' : ''}`}>{fmtPlace(place, clock.tied.has(r))}</td>
                <td>
                  <div>
                    <ResultName r={r} slug={slug} />
                    {r.nat && r.nat !== '—' && <span className="dimmed" style={{ marginLeft: 8, fontSize: 11 }}>{r.nat}</span>}
                  </div>
                  <div className="res-sub">
                    <span title={asPublished(r, 'cat')}>{fmtCat(r.cat)}</span>
                    {clock.otherView ? ` · official ${r.pos.toLocaleString()}` : sex !== 'all' && ` · ${r.pos.toLocaleString()} overall`}
                    {(bibSearch || isHighlighted) && r.bib ? ` · Bib ${r.bib}` : ''}
                  </div>
                </td>
                <ResultTime r={r} info={clock.info} shown={clock.shown} />
                <td className="num time dimmed res-gcol">{place !== undefined ? gap(r.sec) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {!loading && filtered.length > 0 && (
        <div className="flex between ai-center mt-24" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="label">
            Showing {((page - 1) * perPage + 1).toLocaleString()}–{Math.min(page * perPage, filtered.length).toLocaleString()} of {filtered.length.toLocaleString()}
          </div>
          {pages > 1 && (
            <div className="flex gap-8 ai-center">
              <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>← Prev</button>
              <span className="label" style={{ padding: '0 8px' }}>Page {page} / {pages.toLocaleString()}</span>
              <button className="btn-ghost" disabled={page >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))}>Next →</button>
            </div>
          )}
        </div>
      )}

      <FullResultsOverlay
        open={fullOpen}
        year={year}
        dist={(isRotoruaHalf || isHbHalf || isQtHalf || isWfHalf || isWf10k || isDevHalf || isDev10k || isCoastHalf || isOmahaHalf || isOmaha10k || isWellingtonHalf || isOnehungaHalf || isOnehunga10k || isOrewaHalf || isOrewa10k || isTamakiHalf || isTamaki10k || isMtmHalf || isMtm10k || isMtm5k) ? '21.1 km' : (isRotorua || isHb || isQt || isWellingtonMar) ? '42.2 km' : dist as '42.2 km' | '21.1 km'}
        raceId={raceId}
        title={title}
        years={years}
        initialQ={fullQ}
        onClose={() => setFullOpen(false)}
        onOpenAthlete={name => { setFullOpen(false); onOpenAthlete?.(name); }}
      />
    </div>
  );
}
