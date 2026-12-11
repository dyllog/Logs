import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import ElevationChart from '@/components/ElevationChart';
import AveragesChart from '@/components/AveragesChart';
import RaceResultsBlock from '@/components/RaceResultsBlock';
import TrailRaceProfile from './TrailRaceProfile';
import { getRaceMeta, RACE_META } from '@/data/raceMeta';
import { useRaceInsights, useRaceIndex } from '@/data/raceInsights';
import { NZLocator } from '@/components/NZMap';
import {
  RuleHead, RecordsTwoUp, RecordPodium, ThroughThisRace, Neighbours, fmtClock, hasConfirmedRecords,
} from '@/components/RacePageSections';
import { getTrailFamily } from '@/data/trailEventConfig';
import NotFound from './NotFound';
import { fmtTime } from '@/lib/formatTime';
import '@/styles/race-page.css';

// Dispatcher: trail families (Event Family → Sub-Event → Edition → Course
// Instance model) get their own layout; everything else is the road page.
// Separate components keep hook order legal when the slug switches kinds.
export default function RaceProfile() {
  const { raceSlug } = useParams<{ raceSlug: string }>();
  const trailFamily = getTrailFamily(raceSlug);
  if (trailFamily) return <TrailRaceProfile key={trailFamily.familySlug} family={trailFamily} />;
  return <RoadRaceProfile />;
}

// Road races in title order: the crumb's previous/next and the nameplate number.
const ROAD_ORDER = RACE_META.slice().sort((a, b) => a.title.localeCompare(b.title));

/** "118 m" → ["118", "m"]; "+13 m" → ["+13", "m"]. */
const splitUnit = (v?: string): [string, string] => {
  const m = /^\s*([+−-]?[\d.,]+)\s*(.*)$/.exec(v ?? '');
  return m ? [m[1], m[2]] : [v ?? '—', ''];
};

function RoadRaceProfile() {
  const { raceSlug } = useParams<{ raceSlug: string }>();
  const meta = getRaceMeta(raceSlug);
  const { data: insights, loading: insightsLoading } = useRaceInsights(meta?.slug);
  const { data: raceIndex } = useRaceIndex();

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { hash } = useLocation();

  // Initial distance from ?dist= / ?race= (defaults to first distance).
  const distParam = searchParams.get('dist');
  const raceParam = searchParams.get('race');
  const initIdx = useMemo(() => {
    if (!meta) return 0;
    if (distParam || raceParam) {
      const found = meta.distances.findIndex(d =>
        (distParam && d.matchDist === distParam) ||
        (raceParam && d.matchRace === raceParam));
      if (found >= 0) return found;
    }
    return 0;
  }, [meta, distParam, raceParam]);

  const initYear = searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined;

  const [distIdx, setDistIdx] = useState(initIdx);
  // A new race page starts on its own first distance, not the last one's index.
  useEffect(() => { setDistIdx(initIdx); }, [raceSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hash === '#results') {
      const el = document.getElementById('results');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  if (!meta) return <NotFound />;

  const active = meta.distances[distIdx] ?? meta.distances[0];
  const stats = active.stats;
  const hasData = active.hasData !== false;
  // Elevation traces are authored estimates, not survey data, so a newly
  // ingested race legitimately has none. Presence of the trace — not a separate
  // flag — decides whether the course-profile chart and climb figures render.
  const hasCourseProfile = (active.elevation?.length ?? 0) > 0;

  const di = insights?.dists[active.distLabel];
  // Course records are authored, never derived (see RecordsTwoUp). Without
  // them the page shows the fastest times on file, labelled as such.
  const confirmed = hasConfirmedRecords(active.recordM, active.recordW);
  const markM = fmtTime(confirmed ? active.recordM!.time : di?.men?.record.time) || undefined;
  const markW = fmtTime(confirmed ? active.recordW!.time : di?.women?.record.time) || undefined;
  const order = ROAD_ORDER.findIndex(m => m.slug === meta.slug);
  const prev = order > 0 ? ROAD_ORDER[order - 1] : null;
  const next = order >= 0 && order < ROAD_ORDER.length - 1 ? ROAD_ORDER[order + 1] : null;

  const entryText = meta.entryText
    ?? (meta.entryUrl ? meta.entryUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '') : '');
  const secondaryBody = active.secondaryBody ?? meta.secondaryBody;
  const isCharacter = (meta.secondaryLabel ?? 'Character') === 'Character';
  const epithet = meta.epithet
    ?? (isCharacter ? (secondaryBody.match(/^.*?[.!?](?=\s|$)/) ?? [secondaryBody])[0] : '');
  const span = insights ? `${insights.firstYear}–${insights.lastYear}` : '';
  const distWord = active.profileLong.toLowerCase();
  const surfaceWord = meta.eyebrow.split('·')[0].trim();

  const [distNum, distUnit] = splitUnit(active.distLabel);
  const latest = stats.length ? stats[stats.length - 1] : null;

  return (
    <main className="race-page">
      {/* Crumb / index breadcrumb */}
      <nav className="crumb-rule" aria-label="Race navigation">
        <Link className="back" to="/races">Race index</Link>
        <div className="pager hide-mobile">
          <span>Race profile</span>
          <span className="sep">·</span>
          <span>{meta.eyebrow}</span>
          {insights && <><span className="sep">·</span><span>{insights.editions} editions on file</span></>}
        </div>
        <div className="pager">
          {prev && <Link to={`/races/${prev.slug}`}>← {prev.title}</Link>}
          {prev && next && <span className="sep">·</span>}
          {next && <Link to={`/races/${next.slug}`}>{next.title} →</Link>}
        </div>
      </nav>

      {/* NAMEPLATE */}
      <section className="nameplate">
        <div className="page">
          <div className="nameplate-grid">
            <div className="portrait">
              <div className="id">Race · No. {String(order + 1).padStart(2, '0')}</div>
              <NZLocator slug={meta.slug} />
            </div>

            <div className="name-block">
              <div className="eyebrow" style={{ marginBottom: 20 }}>
                Race profile{insights ? ` · ${insights.editions} editions on file · ${span}` : ''}
              </div>
              <h1 style={meta.titleClamp ? { fontSize: meta.titleClamp } : undefined}>{meta.title}</h1>
              {epithet && (
                <p className="epithet">
                  {epithet}
                  {markM && <> {confirmed ? `${active.distLabel} course record` : `Fastest ${active.distLabel} on file`}: <span className="epithet-mark">{markM}</span>.</>}
                </p>
              )}

              <div className="flex gap-8" style={{ marginTop: 24, flexWrap: 'wrap' }} role="group" aria-label="Distance">
                {meta.distances.map((d, i) => (
                  <button key={d.key}
                          className={`pill ${distIdx === i ? 'active' : ''}`}
                          aria-pressed={distIdx === i}
                          onClick={() => setDistIdx(i)}>
                    {d.distLabel}
                  </button>
                ))}
                {meta.decorativePills?.map(label => (
                  <span key={label} className="tag">{label}</span>
                ))}
              </div>

              <div className="name-meta">
                <div><span className="label">Location</span><div className="v">{meta.location}</div></div>
                {surfaceWord && <div><span className="label">Surface</span><div className="v">{surfaceWord}</div></div>}
                {insights && <div><span className="label">Editions on file</span><div className="v">{insights.editions}</div></div>}
                {meta.nextEdition && <div><span className="label">Next edition</span><div className="v">{meta.nextEdition}</div></div>}
                {insights && <div><span className="label">Archive depth</span><div className="v">{span}</div></div>}
              </div>
            </div>

            {/* Index card — figures for the selected distance */}
            <aside className="id-card" aria-label="Index card">
              <div className="head">
                <span>Index card</span>
                <span>{active.distLabel}</span>
              </div>
              <div className="row"><span className="k">Distances</span><span className="v">{meta.distances.map(d => d.distLabel.replace(' km', '')).join(' · ')} km</span></div>
              <div className="row"><span className="k">{confirmed ? "Men's CR" : "Men's best on file"}</span><span className="v">{markM ?? '—'}</span></div>
              <div className="row"><span className="k">{confirmed ? "Women's CR" : "Women's best on file"}</span><span className="v">{markW ?? '—'}</span></div>
              <div className="row"><span className="k">Fastest field</span><span className="v">{di?.fastestField ? `${di.fastestField.year} · ${fmtClock(di.fastestField.median)} median` : '—'}</span></div>
              <div className="row"><span className="k">Largest field</span><span className="v">{di ? `${di.largestField.finishers.toLocaleString()} · ${di.largestField.year}` : '—'}</span></div>
              <div className="row"><span className="k">Finishes on file</span><span className="v">{di ? di.finishers.toLocaleString() : '—'}</span></div>
              {meta.entryUrl && (
                <div className="row"><span className="k">Entry</span>
                  <a className="v" href={meta.entryUrl} target="_blank" rel="noopener noreferrer">{entryText} ↗</a>
                </div>
              )}
              <div className="actions">
                <a href="#results">Results ↓</a>
                <a href="#records">Records ↓</a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* COURSE STRIP */}
      <div className="pb-strip">
        <div className="pb-cell">
          <div className="pb-label"><span className="k">Distance · {active.profileLong}</span></div>
          <div className="pb-time">{distNum}<span className="pb-unit">{distUnit}</span></div>
          <div className="pb-meta">{active.overviewRight ?? meta.overviewRight ?? meta.courseField ?? ''}</div>
        </div>
        {hasCourseProfile ? (
          <>
            {([
              ['Climb', active.climb, '↑ cumulative'],
              ['Descent', active.descent, '↓ cumulative'],
              ['Net', active.net, active.netSub ?? 'finish vs start'],
            ] as const).map(([k, v, sub], i) => {
              const [n, u] = splitUnit(v);
              return (
                <div className="pb-cell" key={k}>
                  <div className="pb-label">
                    <span className="k">{k}</span>
                    {i === 2 && <span className="tag" title="Hand-estimated from known route characteristics, not surveyed">Indicative</span>}
                  </div>
                  <div className="pb-time">{n}<span className="pb-unit">{u}</span></div>
                  <div className="pb-meta">{sub}</div>
                </div>
              );
            })}
          </>
        ) : (
          <>
            <div className="pb-cell">
              <div className="pb-label"><span className="k">Editions on file</span></div>
              <div className="pb-time">{di ? di.years.length : '—'}</div>
              <div className="pb-meta">{di ? `${di.years[0]}–${di.years[di.years.length - 1]}` : ''}</div>
            </div>
            <div className="pb-cell">
              <div className="pb-label"><span className="k">Finishes on file</span></div>
              <div className="pb-time">{di ? di.finishers.toLocaleString() : '—'}</div>
              <div className="pb-meta">{active.distLabel}, every edition held</div>
            </div>
            <div className="pb-cell">
              <div className="pb-label"><span className="k">Median finish</span></div>
              <div className="pb-time">{latest ? fmtClock(latest.avg) : '—'}</div>
              <div className="pb-meta">{latest ? `${latest.year} edition · all finishers` : ''}</div>
            </div>
          </>
        )}
      </div>

      {/* RESULTS */}
      <section id="results" className="race-sect">
        <div className="page">
          <RuleHead title="Results · by edition" />
          {hasData ? (
            <RaceResultsBlock
              key={active.key}
              dist={active.distLabel}
              raceId={active.raceId}
              // The years this distance actually has, straight from its own
              // stats. Without it the block falls through a ternary chain whose
              // last branch is Auckland's year list.
              years={active.stats.map(s => s.year)}
              stats={active.stats}
              initialYear={initYear}
              title={`${meta.title} · ${active.distLabel}`}
              raceSlug={meta.slug}
              onOpenAthlete={() => navigate('/athletes')}
            />
          ) : (
            <div className="race-empty">{active.distLabel} results not yet archived.</div>
          )}
        </div>
      </section>

      {/* COURSE RECORDS */}
      <section id="records" className="race-sect">
        <div className="page">
          <RuleHead
            title={`${confirmed ? 'Course records' : 'Best on file'} · ${active.distLabel}`}
            lead={confirmed
              ? (insights ? `Confirmed course records. Results on file cover ${span}.` : undefined)
              : (di ? `${active.distLabel} course records are not yet confirmed: the archive may not hold every edition on the current course. These are the fastest times on file, ${span}.` : undefined)}
          />
          {(confirmed || di)
            ? <RecordsTwoUp insights={insights} dist={active.distLabel} recordM={active.recordM} recordW={active.recordW} />
            : <div className="race-empty">
                {insightsLoading ? 'Loading records…' : `${active.distLabel} records not yet archived.`}
              </div>}
        </div>
      </section>

      {/* PODIUM ON FILE */}
      {di && (
        <section id="podium" className="race-sect">
          <div className="page">
            <RuleHead
              title={`Podium on file · ${active.distLabel}`}
              lead={`The three fastest men and women on file at ${meta.title}, ${di.years[0] === di.years[di.years.length - 1] ? di.years[0] : `${di.years[0]}–${di.years[di.years.length - 1]}`}: each athlete once, at their best time here.`}
            />
            <RecordPodium insights={insights} dist={active.distLabel} />
          </div>
        </section>
      )}

      {/* COURSE */}
      <section className="race-sect">
        <div className="page">
          <RuleHead title={hasCourseProfile ? `Course profile · ${active.distLabel}` : 'The course'} />
          {hasCourseProfile && (
            <div className="prog-shell">
              <div className="prog-head">
                <div>
                  <div className="eyebrow">{active.distLabel} · elevation</div>
                  <h2>{active.profileLong} course profile</h2>
                </div>
                <div className="dimmed" style={{ fontSize: 12, maxWidth: 320, textAlign: 'right' }}>
                  {active.overviewRight ?? meta.overviewRight}
                </div>
              </div>
              <div className="race-chart"><ElevationChart key={active.key} data={active.elevation!} annotations={active.annotations ?? []} /></div>
              <div className="prog-footer">
                <span>{meta.surface}</span>
                <span>Indicative profile — from known route characteristics, not GPS or survey data</span>
              </div>
            </div>
          )}
          <div className="race-notes">
            {!hasCourseProfile && meta.surface && (
              <div><span className="label">Surface</span><p>{meta.surface}</p></div>
            )}
            <div>
              <span className="label">{meta.secondaryLabel ?? 'Character'}</span>
              <p>{secondaryBody}</p>
            </div>
          </div>
          {active.note && <blockquote className="race-note">{active.note}</blockquote>}
        </div>
      </section>

      {/* AVERAGES */}
      {hasData && stats.length > 1 && (
        <section className="race-sect">
          <div className="page">
            <RuleHead title="Median finish · winning times · by year" />
            <div className="prog-shell">
              <div className="prog-head">
                <div>
                  <div className="eyebrow">{active.distLabel} · averages</div>
                  <h2>{stats.length} editions, on one chart.</h2>
                </div>
                <div className="dimmed" style={{ fontSize: 12, maxWidth: 280, textAlign: 'right' }}>
                  {meta.averagesNote ?? `Computed from every ${distWord} finish on file.`}
                </div>
              </div>
              <AveragesChart key={active.key} stats={stats} />
            </div>
          </div>
        </section>
      )}

      {/* THROUGH THIS RACE */}
      {insights && di && (
        <section className="race-sect">
          <div className="page">
            <RuleHead title="Through this race"
                      lead="Connections into the archive, computed from every result on file. Each list opens in place; names open athlete pages." />
            <ThroughThisRace insights={insights} dist={active.distLabel} title={meta.title} />
          </div>
        </section>
      )}

      {/* ADJACENT */}
      <section className="race-sect race-sect-last">
        <div className="page">
          <Neighbours current={meta} all={RACE_META} index={raceIndex} dist={meta.distances[0].distLabel} />
        </div>
      </section>
    </main>
  );
}
