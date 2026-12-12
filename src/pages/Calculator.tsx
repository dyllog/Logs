import { useState, useMemo, useEffect, useRef } from 'react';
import { track } from '@/lib/analytics';
import { Link } from 'react-router-dom';
import { fmtSec } from '@/lib/formatTime';
import '../styles/calculator.css';

// ── Helpers ──────────────────────────────────────────────────────────────────

function parseTimeStr(str: string): number | null {
  if (!str) return null;
  const s = str.trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  const parts = s.split(':').map(p => p.trim());
  if (parts.some(p => p === '' || isNaN(Number(p)))) return null;
  const nums = parts.map(Number);
  if (nums.length === 1) return nums[0];
  if (nums.length === 2) return nums[0] * 60 + nums[1];
  if (nums.length === 3) return nums[0] * 3600 + nums[1] * 60 + nums[2];
  return null;
}

// h:mm:ss, or m:ss under an hour — the archive's one time format.
function formatHMS(sec: number | null): string {
  if (sec == null || !isFinite(sec)) return '—';
  return fmtSec(Math.max(0, sec));
}
function formatMS(sec: number | null): string {
  if (sec == null || !isFinite(sec)) return '—';
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const RIEGEL = 1.06;
const equivTime = (t: number, fromKm: number, toKm: number) =>
  t * Math.pow(toKm / fromKm, RIEGEL);


const PRESET_DISTANCES = [
  { id: '5k',   label: '5 km',           km: 5 },
  { id: '10k',  label: '10 km',          km: 10 },
  { id: 'half', label: 'Half marathon',  km: 21.0975, short: '21.1 km' },
  { id: 'mar',  label: 'Marathon',       km: 42.195,  short: '42.2 km' },
  { id: '50k',  label: '50 km',          km: 50 },
];

const AKL_FIELD = 2775;
const AKL_MU = 15082, AKL_SIGMA = 1700;
function aklPlace(sec: number): number {
  const erf = (x: number) => {
    const a1=0.254829592,a2=-0.284496736,a3=1.421413741,a4=-1.453152027,a5=1.061405429,p=0.3275911;
    const sign = x < 0 ? -1 : 1; x = Math.abs(x);
    const t = 1 / (1 + p * x);
    const y = 1 - (((((a5*t+a4)*t)+a3)*t+a2)*t+a1)*t*Math.exp(-x*x);
    return sign * y;
  };
  const z = (sec - AKL_MU) / (AKL_SIGMA * Math.SQRT2);
  const cdf = 0.5 * (1 + erf(z));
  return Math.max(1, Math.min(AKL_FIELD, Math.round(cdf * AKL_FIELD)));
}

// Auckland Marathon men/women CRs in seconds
const AKL_CR = { men: 8263, women: 9490 };

// ── Types ─────────────────────────────────────────────────────────────────────

interface Segment {
  id: number;
  km: string;
  mode: 'pace' | 'time';
  value: string;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Calculator() {
  const [distId, setDistId] = useState('mar');
  const [customKm, setCustomKm] = useState('25');
  const [goalTime, setGoalTime] = useState('3:30:00');
  const [pace, setPace] = useState('');
  const [unit, setUnit] = useState<'km' | 'mi'>('km');
  const [advanced, setAdvanced] = useState(false);
  const [lastEdited, setLastEdited] = useState<'time' | 'pace'>('time');
  const [segMode, setSegMode] = useState(false);
  const [copied, setCopied] = useState(false);
  // Counted once per visit, on the first thing the visitor changes in the inputs card.
  const usedRef = useRef(false);
  const markUsed = () => {
    if (usedRef.current) return;
    usedRef.current = true;
    track('Calculator Used');
  };
  const [segments, setSegments] = useState<Segment[]>([
    { id: 1, km: '10', mode: 'pace', value: '4:15' },
    { id: 2, km: '11', mode: 'pace', value: '4:10' },
  ]);

  const dist = useMemo(() => {
    if (distId === 'custom') {
      const km = parseFloat(customKm);
      return { id: 'custom', label: `Custom (${isFinite(km) ? km : '—'} km)`, short: isFinite(km) ? `${km} km` : '— km', km: isFinite(km) && km > 0 ? km : 1 };
    }
    return PRESET_DISTANCES.find(d => d.id === distId)!;
  }, [distId, customKm]);

  const allDistances = useMemo(() => {
    const base = PRESET_DISTANCES.slice();
    if (distId === 'custom' && dist.km > 0) {
      base.push({ id: 'custom', label: dist.label, km: dist.km, short: dist.short! });
      base.sort((a, b) => a.km - b.km);
    }
    return base;
  }, [distId, dist]);

  // Scale time when distance changes (Riegel)
  const prevDistRef = useRef({ id: distId, km: dist.km });
  useEffect(() => {
    const prev = prevDistRef.current;
    if (prev.id === distId && prev.km === dist.km) return;
    const t = parseTimeStr(goalTime);
    if (t != null && prev.km > 0 && dist.km > 0) {
      setGoalTime(formatHMS(equivTime(t, prev.km, dist.km)));
      setLastEdited('time');
    }
    prevDistRef.current = { id: distId, km: dist.km };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [distId, dist.km]);

  const solved = useMemo(() => {
    if (lastEdited === 'time') {
      const t = parseTimeStr(goalTime);
      if (t == null) return { time: null, pace: null };
      return { time: t, pace: t / dist.km };
    } else {
      const p = parseTimeStr(pace);
      if (p == null) return { time: null, pace: null };
      return { time: p * dist.km, pace: p };
    }
  }, [goalTime, pace, distId, dist.km, lastEdited]);

  useEffect(() => {
    if (lastEdited === 'time' && solved.pace != null) setPace(formatMS(solved.pace));
    else if (lastEdited === 'pace' && solved.time != null) setGoalTime(formatHMS(solved.time));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved.time, solved.pace, lastEdited]);

  const paceKm = solved.pace;
  const paceMi = paceKm != null ? paceKm * 1.609344 : null;

  const segmentPlan = useMemo(() => {
    let cumKm = 0, cumTime = 0;
    const rows = segments.map(s => {
      const km = parseFloat(s.km);
      let segPace: number | null = null, segTime: number | null = null;
      if (isFinite(km) && km > 0) {
        if (s.mode === 'pace') {
          const p = parseTimeStr(s.value);
          if (p != null) { segPace = p; segTime = p * km; }
        } else {
          const t = parseTimeStr(s.value);
          if (t != null) { segTime = t; segPace = t / km; }
        }
      }
      const valid = segPace != null && isFinite(km) && km > 0;
      if (valid) { cumKm += km; cumTime += segTime!; }
      return { ...s, kmNum: isFinite(km) ? km : null, segPace, segTime, cumKm: valid ? cumKm : null, cumTime: valid ? cumTime : null, valid };
    });
    return { rows, totalKm: cumKm, totalTime: cumTime };
  }, [segments]);

  const splits = useMemo(() => {
    if (paceKm == null || !isFinite(paceKm)) return [];
    const out: { at: string; time: number }[] = [];
    if (unit === 'km') {
      const step = dist.km > 30 ? 5 : dist.km > 10 ? 5 : 1;
      for (let k = step; k <= dist.km - 0.01; k += step) out.push({ at: `${k} km`, time: paceKm * k });
      out.push({ at: (dist as { short?: string }).short || dist.label, time: solved.time! });
    } else {
      const totalMi = dist.km / 1.609344;
      for (let m = 1; m <= Math.floor(totalMi); m++) {
        if (m % 2 !== 0 && m !== 1 && m < totalMi - 1) continue;
        out.push({ at: `${m} mi`, time: paceMi! * m });
      }
      out.push({ at: `${totalMi.toFixed(2)} mi`, time: solved.time! });
    }
    return out;
  }, [paceKm, paceMi, unit, dist.km, solved.time]);

  const equiv = useMemo(() => {
    if (solved.time == null) return [];
    return allDistances.map(d => {
      const t = equivTime(solved.time!, dist.km, d.km);
      const isCurrent = d.id === distId || (d.id === 'custom' && distId === 'custom');
      const broken = d.id === 'mar' && t < AKL_CR.men;
      return { ...d, time: t, current: isCurrent, broken };
    });
  }, [solved.time, distId, dist.km, allDistances]);

  const place = solved.time != null && distId === 'mar' ? aklPlace(solved.time) : null;
  const segAvgPace = segmentPlan.totalKm > 0 ? segmentPlan.totalTime / segmentPlan.totalKm : null;

  const addSegment = () => setSegments(s => [...s, { id: Date.now(), km: '5', mode: 'pace', value: s[s.length - 1]?.value || '4:30' }]);
  const removeSegment = (id: number) => setSegments(s => s.filter(x => x.id !== id));
  const updateSegment = (id: number, patch: Partial<Segment>) => setSegments(s => s.map(x => x.id === id ? { ...x, ...patch } : x));

  const reset = () => {
    setDistId('mar'); setGoalTime('3:30:00'); setPace(''); setUnit('km');
    setAdvanced(false); setLastEdited('time'); setSegMode(false);
    setSegments([{ id: 1, km: '10', mode: 'pace', value: '4:15' }, { id: 2, km: '11', mode: 'pace', value: '4:10' }]);
  };

  const distShort = (dist as { short?: string }).short || dist.label;
  const strategy = segMode && segmentPlan.totalKm > 0;
  const legCount = segmentPlan.rows.filter(r => r.valid).length;

  const copy = () => {
    const txt = strategy
      ? `Strategy · ${segmentPlan.totalKm.toFixed(1)} km · ${formatHMS(segmentPlan.totalTime)}`
      : `${dist.label} · ${formatHMS(solved.time)} · ${formatMS(paceKm)}/km`;
    try { navigator.clipboard?.writeText(txt); } catch { /* clipboard unavailable */ }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const Driving = () => <span className="driving"><i className="mk mk-pb" />Driving</span>;

  return (
    <main className="calculator">
      {/* Breadcrumb */}
      <div className="crumb-bar">
        <span>Tools</span>
        <div className="mid hide-mobile">
          <span>Pace calculator</span><span className="sep">·</span><span>Pace + projection</span>
        </div>
        <Link to="/compare">Compare →</Link>
      </div>

      {/* Nameplate */}
      <section className="calc-plate">
        <div className="page">
          <div className="eyebrow">Tools · pace + projection</div>
          <h1>Pace Calculator</h1>
          <p className="calc-summary">
            Enter any two of distance, time, or pace. Equivalencies use Riegel's formula (t₂ = t₁ × (d₂/d₁)¹·⁰⁶).
          </p>
        </div>
      </section>

      <section className="calc-body">
        <div className="page">
          <div className="calc-shell">

            {/* Inputs — an index card */}
            <aside className="calc-rail" onInputCapture={markUsed} onClickCapture={markUsed}>
              <div className="hd"><span>Inputs</span><span>{distShort}</span></div>

              <div className="blk">
                <div className="k">Distance</div>
                <div className="pills">
                  {PRESET_DISTANCES.map(d => (
                    <button key={d.id} className={`pill ${distId === d.id ? 'active' : ''}`}
                            onClick={() => setDistId(d.id)}>{(d as { short?: string }).short || d.label}</button>
                  ))}
                  <button className={`pill ${distId === 'custom' ? 'active' : ''}`}
                          onClick={() => setDistId('custom')}>Custom</button>
                </div>
                {distId === 'custom' && (
                  <div className="calc-custom">
                    <input className="calc-in km" inputMode="decimal" placeholder="e.g. 25" aria-label="Custom distance in km"
                           value={customKm} onChange={e => setCustomKm(e.target.value.replace(/[^0-9.]/g, ''))} />
                    <span>km</span>
                  </div>
                )}
              </div>

              <div className={`fields${segMode ? ' off' : ''}`}>
                <div className="blk">
                  <div className="k k-row"><span>Goal time</span>{lastEdited === 'time' && <Driving />}</div>
                  <input className="calc-in big" placeholder="h:mm:ss" aria-label="Goal time" value={goalTime}
                         onChange={e => { setGoalTime(e.target.value); setLastEdited('time'); }} />
                  <div className="hint">e.g. 3:30:00 · 1:42:30 · 22:00</div>
                </div>
                <div className="blk">
                  <div className="k k-row"><span>Pace · /{unit}</span>{lastEdited === 'pace' && <Driving />}</div>
                  <input className="calc-in big" placeholder="mm:ss" aria-label="Pace"
                         value={unit === 'km' ? (lastEdited === 'pace' ? pace : formatMS(paceKm)) : formatMS(paceMi)}
                         onChange={e => {
                           const v = e.target.value;
                           if (unit === 'km') { setPace(v); setLastEdited('pace'); }
                           else {
                             const sec = parseTimeStr(v);
                             if (sec != null) { setPace(formatMS(sec / 1.609344)); setLastEdited('pace'); }
                           }
                         }} />
                  <div className="pills tight">
                    {(['km', 'mi'] as const).map(u => (
                      <button key={u} className={`pill sm ${unit === u ? 'active' : ''}`} onClick={() => setUnit(u)}>{u}</button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Race strategy */}
              <div className="blk last">
                <div className="calc-strat-hd">
                  <button className="calc-link" onClick={() => setAdvanced(a => !a)}>
                    <span>{advanced ? '▾' : '▸'}</span>Race strategy
                  </button>
                  {advanced && (
                    <button className="calc-toggle" onClick={() => setSegMode(m => !m)}>{segMode ? '● On' : '○ Off'}</button>
                  )}
                </div>
                {advanced && segMode && (
                  <div className="calc-segs">
                    {segmentPlan.rows.map((s, i) => (
                      <div key={s.id} className="calc-seg">
                        <div className="idx">{String(i + 1).padStart(2, '0')}</div>
                        <div>
                          <div className="sk">km</div>
                          <input className="calc-in" inputMode="decimal" placeholder="km" value={s.km}
                                 onChange={e => updateSegment(s.id, { km: e.target.value.replace(/[^0-9.]/g, '') })} />
                        </div>
                        <div>
                          <div className="sk-row">
                            <span className="sk">{s.mode === 'pace' ? '/km' : 'time'}</span>
                            <button className="swap" title="Switch between pace and time"
                                    onClick={() => updateSegment(s.id, { mode: s.mode === 'pace' ? 'time' : 'pace', value: '' })}>⇄</button>
                          </div>
                          <input className="calc-in" placeholder={s.mode === 'pace' ? 'mm:ss' : 'h:mm:ss'} value={s.value}
                                 onChange={e => updateSegment(s.id, { value: e.target.value })} />
                        </div>
                        <div className="meta">
                          <span>{s.valid ? formatHMS(s.segTime) : '—'}</span>
                          <button className="rm" disabled={segments.length <= 1} title="Remove"
                                  onClick={() => removeSegment(s.id)}>×</button>
                        </div>
                      </div>
                    ))}
                    <button className="calc-link add" onClick={addSegment}>+ Add segment</button>
                  </div>
                )}
              </div>

              <div className="acts">
                <button onClick={reset}>Reset</button>
                <button onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
              </div>
            </aside>

            <div className="calc-main">
              {/* Projection, or the strategy total when legs are set */}
              {strategy ? (
                <div className="calc-proj">
                  <div className="head">
                    <div className="pk"><i className="mk mk-pb" /><span>Strategy · {legCount} legs</span></div>
                    <div className="big">{formatHMS(segmentPlan.totalTime)}</div>
                    <div className="pn">Total time across all legs</div>
                  </div>
                  <div className="stats">
                    <div className="stat">
                      <div className="pk"><span>Total distance</span></div>
                      <div className="sv">{segmentPlan.totalKm.toFixed(2)}<small>km</small></div>
                    </div>
                    <div className="stat">
                      <div className="pk"><span>Avg pace</span></div>
                      <div className="sv">{formatMS(segAvgPace)}<small>/km</small></div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="calc-proj">
                  <div className="head">
                    <div className="pk"><i className="mk mk-pb" /><span>Finish time</span></div>
                    <div className="big">{formatHMS(solved.time)}</div>
                    <div className="pn">Projection · {distShort} · even-effort</div>
                  </div>
                  <div className="stats">
                    <div className="stat">
                      <div className="pk"><span>Pace · /km</span></div>
                      <div className="sv">{formatMS(paceKm)}<small>/km</small></div>
                      <div className="pn">per kilometre</div>
                    </div>
                    <div className="stat">
                      <div className="pk"><span>Pace · /mi</span></div>
                      <div className="sv">{formatMS(paceMi)}<small>/mi</small></div>
                      <div className="pn">per mile</div>
                    </div>
                    {place != null && (
                      <div className="stat">
                        <div className="pk"><i className="mk mk-pod" /><span>Approx. placing</span></div>
                        <div className="sv">{place.toLocaleString()}<small>of {AKL_FIELD.toLocaleString()}</small></div>
                        <div className="pn">On the 2025 Auckland Marathon field</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {segMode ? (
                <>
                  <div className="calc-rule"><div className="line" /><div className="title">Leg breakdown</div><div className="line" /></div>
                  <div className="calc-rule-sub">Cumulative time at end of leg</div>
                  <div className="calc-scroll">
                    <table className="calc-tbl">
                      <thead><tr>
                        <th>Leg</th><th>Distance</th><th className="r">Pace</th><th className="r">Leg time</th><th className="r">Cumulative</th>
                      </tr></thead>
                      <tbody>
                        {segmentPlan.rows.map((s, i) => (
                          <tr key={s.id}>
                            <td className="ser">{String(i + 1).padStart(2, '0')}</td>
                            <td>{s.kmNum != null ? `${s.kmNum} km` : '—'}</td>
                            <td className="r">{s.valid ? `${formatMS(s.segPace)}/km` : '—'}</td>
                            <td className="r">{s.valid ? formatHMS(s.segTime) : '—'}</td>
                            <td className="r">{s.valid ? `${formatHMS(s.cumTime)} · ${s.cumKm!.toFixed(1)} km` : '—'}</td>
                          </tr>
                        ))}
                        <tr className="tot">
                          <td className="tk">Total</td>
                          <td className="ser">{segmentPlan.totalKm.toFixed(2)} km</td>
                          <td className="r">{formatMS(segAvgPace)}/km <span className="dim">avg</span></td>
                          <td className="r">{formatHMS(segmentPlan.totalTime)}</td>
                          <td className="r">—</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <>
                  <div className="calc-rule"><div className="line" /><div className="title">Splits · Equivalents</div><div className="line" /></div>
                  <div className="calc-pair">
                    <div>
                      <div className="calc-th">
                        <div className="eyebrow">Even-effort splits</div>
                        <div className="note">cumulative · {unit}</div>
                      </div>
                      <table className="calc-tbl top">
                        <thead><tr><th>Mark</th><th className="r">Cumulative</th><th className="r">Pace</th></tr></thead>
                        <tbody>
                          {splits.map((s, i) => (
                            <tr key={i}>
                              <td>{s.at}</td>
                              <td className="r">{formatHMS(s.time)}</td>
                              <td className="r dim">{formatMS(unit === 'km' ? paceKm : paceMi)}/{unit}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div>
                      <div className="calc-th">
                        <div className="eyebrow">Race-distance equivalents</div>
                        <div className="note">Riegel · same fitness, different distance</div>
                      </div>
                      <table className="calc-tbl top">
                        <thead><tr><th>Distance</th><th className="r">Equivalent time</th><th className="r">Pace / km</th></tr></thead>
                        <tbody>
                          {equiv.map(e => (
                            <tr key={e.id} className="hov">
                              <td>
                                {e.current && <i className="given-sq" />}
                                <span className="ser">{e.label}</span>
                                {e.current && <span className="given">· given</span>}
                                {e.broken && <span className="cr">Beats Auckland CR</span>}
                              </td>
                              <td className="r">{formatHMS(e.time)}</td>
                              <td className="r dim">{formatMS(e.time / e.km)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="calc-foot">
                        Equivalencies assume comparable terrain, weather, and training. Treat as a target window, not a forecast.
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
