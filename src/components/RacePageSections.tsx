// Race page sections (design: LOGS.html → RacePage). Everything numeric here
// comes from public/data/race-insights, i.e. from the results on file; copy is
// assembled from those figures rather than written per race, so a newly
// ingested race gets the same page without new prose.

import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type {
  DistInsight, MostFinishes, Performance, RaceIndexEntry, RaceInsights, SexInsight,
} from '@/data/raceInsights';
import type { RaceMeta, RaceRecord } from '@/data/raceMeta';
import { fmtTime } from '@/lib/formatTime';

// ── Shared bits ─────────────────────────────────────────────────────────────

export function RuleHead({ title, lead }: { title: string; lead?: ReactNode }) {
  return (
    <>
      <div className="section-rule-bar">
        <div className="line" />
        <h2 className="title">{title}</h2>
        <div className="line" />
      </div>
      {lead && <p className="sect-lead">{lead}</p>}
    </>
  );
}

/** "−64s" under two minutes, "−2:03" above. */
export function fmtDelta(sec: number) {
  const s = Math.round(sec);
  if (s < 120) return `−${s}s`;
  return `−${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function fmtClock(sec: number) {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
}

function AthleteName({ p, className }: { p: { name: string; slug: string | null }; className?: string }) {
  return p.slug
    ? <Link to={`/athletes/${p.slug}`} className={`${className ?? ''} athlete-link`}>{p.name}</Link>
    : <span className={className}>{p.name}</span>;
}

// ── Course records two-up ───────────────────────────────────────────────────
//
// Course records are AUTHORED per race in raceMeta (recordM / recordW): the
// fastest time in the archive is only the course record if the archive holds
// every edition on the current course, so it is never promoted on its own.
//   · Authored record present → shown as the course record. Where the fastest
//     time on file differs (a newer edition not yet reviewed, or a result from
//     an older course), the authored mark stands and the faster one is noted.
//   · No authored record → the section is "Best on file" and says the course
//     record is unconfirmed; the figures are the computed fastest on file.

interface MarkView {
  time: string;
  holder: { name: string; slug: string | null };
  sub: string;
  year: number;
  prevTime: string | null;
  prevSub: string;
  improvement: number | null;
  lede: string;
}

const toSec = (t: string) => t.split(':').map(Number).reduce((a, b) => a * 60 + b, 0);

function computedLede(sexWord: string, s: SexInsight, d: DistInsight, firstYear: number) {
  const r = s.record, prev = s.previous;
  const field = `Fastest of ${s.finishes.toLocaleString()} ${sexWord}'s finishes on file since ${firstYear}`;
  if (!prev) {
    const since = d.years.filter(y => y > r.year).length;
    return `Set at the first edition on file, ${r.year}, and unbeaten ${since === 0 ? 'so far' : `in the ${since} editions since`}. ${field}.`;
  }
  const own = prev.slug && prev.slug === r.slug;
  const by = own
    ? `improving on ${r.name}'s own ${prev.time} from ${prev.year}`
    : `${(s.improvement ?? 0) < 120 ? `${s.improvement} seconds` : fmtClock(s.improvement ?? 0)} inside ${prev.name}'s ${prev.time} from ${prev.year}`;
  return `${r.name} set it in ${r.year}, ${by}. ${field}.`;
}

function fromComputed(sexWord: string, s: SexInsight, d: DistInsight, firstYear: number): MarkView {
  const r = s.record;
  return {
    time: r.time,
    holder: r,
    sub: [r.cat, r.nat].filter(Boolean).join(' · '),
    year: r.year,
    prevTime: s.previous?.time ?? null,
    prevSub: s.previous ? `${s.previous.name} · ${s.previous.year}` : 'none on file',
    improvement: s.improvement,
    lede: computedLede(sexWord, s, d, firstYear),
  };
}

/** Authored record, enriched from the computed one when they are the same mark. */
function fromAuthored(sexWord: string, a: RaceRecord, s: SexInsight | null, d: DistInsight | undefined, firstYear: number): MarkView {
  const r = s?.record;
  const same = r && Math.abs(r.sec - toSec(a.time)) <= 1 && r.year === a.year;
  if (same && s && d) {
    const v = fromComputed(sexWord, s, d, firstYear);
    return { ...v, time: a.time };
  }
  // "2:20:36 — Oska Baynes (NZL) 2016" → time, and the rest as its caption.
  const [prevTime, prevRest] = a.previous && a.previous !== '—'
    ? a.previous.split(/\s+—\s+/, 2) : [null, ''];
  const faster = r && r.sec < toSec(a.time)
    ? ` A faster ${sexWord}'s time is on file — ${r.time} by ${r.name} in ${r.year} — and is not yet confirmed as the course record.`
    : '';
  return {
    time: a.time,
    holder: { name: a.holder, slug: null },
    sub: [a.club !== '—' ? a.club : '', a.nationality !== '—' ? a.nationality : ''].filter(Boolean).join(' · '),
    year: a.year,
    prevTime: prevTime ?? null,
    prevSub: prevRest ? prevRest.replace(/\s*\(([A-Z]{3})\)\s*/, ' · ').trim() : 'none recorded',
    improvement: prevTime ? toSec(prevTime) - toSec(a.time) : null,
    lede: `${a.holder} set the course record in ${a.year}.${faster}`,
  };
}

function RecordCell({ label, sexWord, v, confirmed, fresh, editions }: {
  label: string; sexWord: string; v: MarkView; confirmed: boolean; fresh: boolean; editions: number | null;
}) {
  return (
    <div className="cell">
      <div className="kicker">
        <span>{label}</span>
        <span>{fresh
          ? <span style={{ color: 'var(--accent)' }}>● Set {v.year}</span>
          : `Set ${v.year}`}</span>
      </div>
      <h3>{confirmed ? `The standing ${sexWord}'s mark.` : `The fastest ${sexWord}'s time on file.`} <em>{fmtTime(v.time)}.</em></h3>
      <p className="lede">{v.lede}</p>
      <div className="feat-time accent">{fmtTime(v.time)}</div>
      <div className="feat-meta">
        <div>
          <span className="label">Holder</span>
          <div className="vm feat-holder"><AthleteName p={v.holder} /></div>
          <div className="vm" style={{ color: 'var(--meta)', fontSize: 11 }}>{v.sub}</div>
        </div>
        <div>
          <span className="label">Previous</span>
          <div className="v">{v.prevTime ?? '—'}</div>
          <div className="vm">{v.prevSub}</div>
        </div>
        <div>
          <span className="label">Improvement</span>
          <div className="v">{v.improvement && v.improvement > 0 ? fmtDelta(v.improvement) : '—'}</div>
          <div className="vm">{v.prevTime && v.improvement ? 'on the previous mark' : ''}</div>
        </div>
        <div>
          <span className="label">Set in</span>
          <div className="v">{v.year}</div>
          <div className="vm">{editions ? `of ${editions} on file` : ''}</div>
        </div>
      </div>
      {v.holder.slug && <Link className="read-more" to={`/athletes/${v.holder.slug}`}>Open athlete page →</Link>}
    </div>
  );
}

/** True when this distance has authored (confirmed) course records. */
export const hasConfirmedRecords = (m?: RaceRecord, w?: RaceRecord) =>
  !!(m && w && m.time && m.time !== '—' && w.time && w.time !== '—');

export function RecordsTwoUp({ insights, dist, recordM, recordW }: {
  insights: RaceInsights | null; dist: string; recordM?: RaceRecord; recordW?: RaceRecord;
}) {
  const d = insights?.dists[dist];
  const confirmed = hasConfirmedRecords(recordM, recordW);
  const first = insights?.firstYear ?? 0;
  const cells: [string, string, MarkView | null][] = confirmed
    ? [
        ['men', `Men · Open · ${dist}`, fromAuthored('men', recordM!, d?.men ?? null, d, first)],
        ['women', `Women · Open · ${dist}`, fromAuthored('women', recordW!, d?.women ?? null, d, first)],
      ]
    : [
        ['men', `Men · Fastest on file · ${dist}`, d?.men ? fromComputed('men', d.men, d, first) : null],
        ['women', `Women · Fastest on file · ${dist}`, d?.women ? fromComputed('women', d.women, d, first) : null],
      ];
  if (!cells.some(c => c[2])) return null;
  return (
    <div className="twoup">
      {cells.map(([sx, label, v]) => v && (
        <RecordCell key={sx} sexWord={sx} label={label} v={v} confirmed={confirmed}
                    fresh={!!insights && v.year === insights.lastYear}
                    editions={d ? d.years.length : null} />
      ))}
    </div>
  );
}

// ── Podium on file ──────────────────────────────────────────────────────────
//
// The three fastest athletes on file at this distance, men and women: each
// athlete once, at their best time here. Built from the same `top` lists as
// "Through this race" (unverified results already left out), so it is always
// "on file" — an authored course record set before the archive starts can sit
// above it, and the records two-up says so where it does.

/** Each athlete once (profile slug, else the name as shown), fastest first. */
export function podiumOf(top: Performance[], n = 3): Performance[] {
  const seen = new Set<string>();
  const out: Performance[] = [];
  for (const p of top) {
    const k = p.slug ?? `name:${p.name.toLowerCase()}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(p);
    if (out.length === n) break;
  }
  return out;
}

const PLACE = ['1st', '2nd', '3rd'];

function PodiumPanel({ label, ps }: { label: string; ps: Performance[] }) {
  // Source order 1 · 2 · 3 (what a screen reader hears); CSS order shows 2 · 1 · 3.
  const SHOW = [1, 0, 2];
  return (
    <div className="podium-panel">
      <div className="kicker"><span>{label}</span><span>Fastest {ps.length} on file</span></div>
      {ps.length === 0
        ? <div className="race-empty">None on file yet.</div>
        : (
          <ol className="podium" aria-label={label}>
            {ps.map((p, i) => {
              return (
                <li key={`${p.year}-${p.sec}-${p.name}`} className={`step p${i + 1}`} style={{ order: SHOW[i] }}>
                  <div className="who">
                    <div className="nm"><AthleteName p={p} /></div>
                    <div className="tm">{fmtTime(p.time)}</div>
                    <div className="yr">{p.year}</div>
                  </div>
                  <div className="block" aria-hidden="true" />
                  <div className="place">{PLACE[i]}</div>
                </li>
              );
            })}
          </ol>
        )}
    </div>
  );
}

export function RecordPodium({ insights, dist }: { insights: RaceInsights | null; dist: string }) {
  const d = insights?.dists[dist];
  if (!d || (!d.men && !d.women)) return null;
  return (
    <div className="podium-twoup">
      <PodiumPanel label={`Men · ${dist}`} ps={podiumOf(d.men?.top ?? [])} />
      <PodiumPanel label={`Women · ${dist}`} ps={podiumOf(d.women?.top ?? [])} />
    </div>
  );
}

// ── Through this race ───────────────────────────────────────────────────────

interface Row { key: string; nm: ReactNode; vv: ReactNode }

/** One "rabbit hole" card: five rows, expandable in place to the full list. */
function Hole({ num, title, desc, rows, more, controls }: {
  num: string; title: string; desc: ReactNode; rows: Row[]; more: string; controls?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const shown = open ? rows : rows.slice(0, 5);
  return (
    <div className="career-hole">
      <div className="num">{num}</div>
      <h4>{title}</h4>
      {controls}
      <div className="desc">{desc}</div>
      {rows.length === 0
        ? <div className="desc" style={{ fontStyle: 'italic' }}>Nothing on file yet.</div>
        : (
          <ol>
            {shown.map((r, i) => (
              <li key={r.key} className={!open && i >= 3 ? 'faded' : undefined}>
                <span className={typeof r.nm === 'number' ? 'nm fig' : 'nm'}>{r.nm}</span><span className="vv">{r.vv}</span>
              </li>
            ))}
          </ol>
        )}
      {rows.length > 5 && (
        <button className="more" onClick={() => setOpen(o => !o)} aria-expanded={open}>
          {open ? 'Show fewer ↑' : `${more.replace('{n}', String(rows.length))} →`}
        </button>
      )}
    </div>
  );
}

const perfRows = (ps: Performance[]): Row[] =>
  ps.map(p => ({
    key: `${p.year}-${p.sec}-${p.name}`,
    nm: <AthleteName p={p} />,
    vv: `${p.time} · ${p.year}`,
  }));

function SexToggle({ value, onChange }: { value: 'M' | 'W'; onChange: (v: 'M' | 'W') => void }) {
  return (
    <div className="flex gap-8" style={{ margin: '-4px 0 12px' }} role="group" aria-label="Men or women">
      {(['M', 'W'] as const).map(k => (
        <button key={k} className={`pill ${value === k ? 'active' : ''}`} aria-pressed={value === k}
                style={{ fontSize: 9.5, padding: '2px 9px' }} onClick={() => onChange(k)}>
          {k === 'M' ? 'Men' : 'Women'}
        </button>
      ))}
    </div>
  );
}

export function ThroughThisRace({ insights, dist, title }: { insights: RaceInsights; dist: string; title: string }) {
  const d = insights.dists[dist];
  const [progSex, setProgSex] = useState<'M' | 'W'>('M');
  if (!d) return null;
  const span = insights.firstYear === insights.lastYear
    ? `${insights.firstYear}`
    : `${insights.firstYear}–${insights.lastYear}`;

  const prog = (progSex === 'M' ? d.men : d.women)?.progression ?? [];
  const progRows: Row[] = prog.map(p => ({
    key: `${p.year}`, nm: p.year, vv: <>{p.time} · <AthleteName p={p} /></>,
  }));

  const fields = insights.fields.slice().sort((a, b) => b.finishers - a.finishers);
  const fieldRows: Row[] = fields.map(f => ({
    key: `${f.year}`, nm: f.year, vv: f.finishers.toLocaleString(),
  }));

  const masters = [
    ...(d.men?.masters ?? []).map(m => ({ ...m, sx: 'M' })),
    ...(d.women?.masters ?? []).map(m => ({ ...m, sx: 'W' })),
  ].sort((a, b) => a.cls.localeCompare(b.cls) || a.sx.localeCompare(b.sx));
  const masterRows: Row[] = masters.map(m => ({
    key: `${m.sx}${m.cls}`,
    nm: <>{m.sx} {m.cls} · <AthleteName p={m} /></>,
    vv: `${m.time} · ${m.year}`,
  }));

  const most = insights.mostFinishes;
  const mostRows: Row[] = most.top.map((m: MostFinishes) => ({
    key: m.slug,
    nm: <Link to={`/athletes/${m.slug}`} className="athlete-link">{m.name}</Link>,
    vv: `×${m.count}`,
  }));

  const multiDist = insights.distances.length > 1;

  return (
    <div className="career-holes">
      <Hole num="No. 01 · All-time" title="Fastest men's performances"
            desc={`The quickest men's ${dist} times on file at ${title}, ${span}.`}
            rows={perfRows(d.men?.top ?? [])} more="See the top {n}" />
      <Hole num="No. 02 · All-time" title="Fastest women's performances"
            desc={`The quickest women's ${dist} times on file at ${title}, ${span}.`}
            rows={perfRows(d.women?.top ?? [])} more="See the top {n}" />
      <Hole num="No. 03 · Longevity" title="Most finishes on file"
            desc={most.everyEdition > 0
              ? `${most.everyEdition.toLocaleString()} ${most.everyEdition === 1 ? 'athlete has' : 'athletes have'} finished every one of the ${insights.editions} editions on file${multiDist ? ', at any distance' : ''}.`
              : `Athletes with the most finishes here${multiDist ? ', across every distance' : ''}.`}
            rows={mostRows} more="See the top {n}" />
      <Hole num="No. 04 · Progression" title={`Best on file — ${progSex === 'M' ? 'men' : 'women'}`}
            controls={<SexToggle value={progSex} onChange={setProgSex} />}
            desc={`Each edition that lowered the ${progSex === 'M' ? "men's" : "women's"} ${dist} best, from the first on file in ${insights.firstYear}.`}
            rows={progRows} more="All {n} steps" />
      <Hole num="No. 05 · Field size" title="Largest fields, by year"
            desc={`Finishers on file per edition${multiDist ? `, across ${insights.distances.join(' · ')}` : ''}.`}
            rows={fieldRows} more="All {n} editions" />
      <Hole num="No. 06 · Age class" title="Standing masters marks"
            desc={`Best ${dist} on file in each masters decade. Source age bands that straddle a decade are left out.`}
            rows={masterRows} more="All {n} marks" />
    </div>
  );
}

// ── Adjacent in the archive ─────────────────────────────────────────────────

export function Neighbours({ current, all, index, dist }: {
  current: RaceMeta; all: RaceMeta[]; index: Record<string, RaceIndexEntry> | null; dist: string;
}) {
  if (!index) return null;
  // Races holding this page's headline distance, alphabetical, two either side.
  const peers = all
    .filter(m => index[m.slug]?.records[dist])
    .sort((a, b) => a.title.localeCompare(b.title));
  const at = peers.findIndex(m => m.slug === current.slug);
  if (at < 0 || peers.length < 2) return null;
  const start = Math.max(0, Math.min(at - 2, peers.length - 5));
  const win = peers.slice(start, start + 5);
  const noun = dist === '42.2 km' ? 'marathons' : dist === '21.1 km' ? 'half marathons' : `${dist} races`;

  return (
    <div className="neighbours">
      <div>
        <div className="eyebrow">Adjacent in the archive</div>
        <h3>Other New&nbsp;Zealand {noun}, indexed.</h3>
        <p>
          {peers.length} races in the archive hold {dist} results. Each opens to a full profile with
          results, records, and the course. <Link to="/races" className="athlete-link">Full race index →</Link>
        </p>
      </div>
      <div className="neighbour-list">
        {win.map(m => {
          const e = index[m.slug];
          const cur = m.slug === current.slug;
          const row = (
            <>
              <div className="nm">{m.title}</div>
              <div className="ct">{e.editions} editions · {e.firstYear}–{e.lastYear}</div>
              <div className="pb">Best {e.records[dist]?.men ?? '—'}</div>
            </>
          );
          return cur
            ? <div key={m.slug} className="nrow current" aria-current="page">{row}</div>
            : <Link key={m.slug} className="nrow" to={`/races/${m.slug}`}>{row}</Link>;
        })}
      </div>
    </div>
  );
}
