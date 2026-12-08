import { useState, type FocusEvent } from 'react';
import {
  parseTimeStr, formatHMS, formatMS, PRESET_DISTANCES, AKL_FIELD, maskTime, type Segment,
} from '@/lib/paceCalc';

/* Pace calculator — phone layout (≤ 700px).
   Pure view: every value and calculation comes from pages/Calculator.tsx, so
   desktop and mobile can never disagree. Local state here is view-only
   (active tab, the "Copied" flash, and the /mi field while it is being typed). */

type Dist = { id: string; label: string; km: number; short?: string };
type PlanRow = Segment & {
  kmNum: number | null; segPace: number | null; segTime: number | null;
  cumKm: number | null; cumTime: number | null; valid: boolean;
};
type EquivRow = Dist & { time: number; current: boolean; broken: boolean };

interface Props {
  distId: string; setDistId: (id: string) => void;
  dist: Dist; customKm: string; setCustomKm: (v: string) => void;
  goalTime: string; setGoalTime: (v: string) => void;
  pace: string; setPace: (v: string) => void;
  lastEdited: 'time' | 'pace'; setLastEdited: (v: 'time' | 'pace') => void;
  unit: 'km' | 'mi'; setUnit: (u: 'km' | 'mi') => void;
  segMode: boolean; setSegMode: (on: boolean) => void;
  segments: Segment[];
  segmentPlan: { rows: PlanRow[]; totalKm: number; totalTime: number };
  segAvgPace: number | null;
  addSegment: () => void; removeSegment: (id: number) => void;
  updateSegment: (id: number, patch: Partial<Segment>) => void;
  solved: { time: number | null; pace: number | null };
  paceKm: number | null; paceMi: number | null;
  splits: { at: string; time: number }[];
  equiv: EquivRow[];
  place: number | null;
  reset: () => void; copyText: () => string;
}

const SEG_LABEL: Record<string, string> = { '5k': '5', '10k': '10', half: '21.1', mar: '42.2', '50k': '50' };
const MI = 1.609344;

// Tapping a figure selects it, so the next digits replace it.
const selectAll = (e: FocusEvent<HTMLInputElement>) => {
  const el = e.currentTarget;
  setTimeout(() => { try { el.select(); } catch { /* not selectable */ } }, 0);
};
const shown = (v: number | null, f: (n: number) => string) => (v == null || !isFinite(v) ? '' : f(v));

export default function CalculatorMobile(p: Props) {
  const [tab, setTab] = useState<'splits' | 'equiv'>('splits');
  const [copied, setCopied] = useState(false);
  const [miDraft, setMiDraft] = useState<string | null>(null);

  const { dist, segMode, segmentPlan: plan } = p;
  const short = dist.short || dist.label;
  const legs = plan.rows.filter(r => r.valid).length;
  const hasStrategy = segMode && plan.totalKm > 0;

  const barLabel = segMode
    ? `Strategy · ${plan.totalKm.toFixed(2)} km`
    : p.distId === 'custom' ? `Custom · ${short}` : dist.short ? `${dist.label} · ${dist.short}` : dist.label;

  const timeVal = p.lastEdited === 'time' ? p.goalTime : shown(p.solved.time, formatHMS);
  const kmVal = p.lastEdited === 'pace' ? p.pace : shown(p.paceKm, formatMS);
  const miVal = miDraft ?? shown(p.paceMi, formatMS);

  const onMi = (raw: string) => {
    const m = maskTime(raw);
    setMiDraft(m);
    const sec = parseTimeStr(m);
    if (sec != null) { p.setPace(formatMS(sec / MI)); p.setLastEdited('pace'); }
  };

  const copy = () => {
    try { void navigator.clipboard?.writeText(p.copyText()).catch(() => {}); } catch { /* no clipboard */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const reset = () => { p.reset(); setTab('splits'); setMiDraft(null); };

  return (
    <main className="cm">
      <div className="page">
        <header className="page-head">
          <div className="eyebrow mb-12">Tools · Pace + projection</div>
          <h1 className="page-title">Pace Calculator</h1>
          <p className="page-lede">Enter any two of distance, time, or pace.</p>
        </header>

        {/* ── Inputs ── */}
        <section className="cm-card" aria-label="Inputs">
          <div className="cm-bar"><span>Inputs</span><span>{barLabel}</span></div>

          <div className={`cm-block${segMode ? ' is-locked' : ''}`}>
            <div className="cm-label">Distance · km</div>
            <div className="cm-seg">
              {PRESET_DISTANCES.map(d => (
                <button key={d.id} type="button" aria-pressed={p.distId === d.id}
                        aria-label={d.short ? `${d.label}, ${d.short}` : d.label}
                        onClick={() => p.setDistId(d.id)}>{SEG_LABEL[d.id]}</button>
              ))}
              <button type="button" aria-pressed={p.distId === 'custom'} aria-label="Custom distance"
                      onClick={() => p.setDistId('custom')}>Custom</button>
            </div>
            {p.distId === 'custom' && (
              <div className="cm-custom fade-up">
                <div className="cm-field custom">
                  <input id="cm-custom" inputMode="decimal" placeholder="e.g. 25" aria-label="Custom distance in km"
                         value={p.customKm} onChange={e => p.setCustomKm(e.target.value.replace(/[^0-9.]/g, ''))} />
                </div>
                <label htmlFor="cm-custom">km</label>
              </div>
            )}
          </div>

          <div className="cm-block">
            {!segMode ? (
              <>
                <div className="cm-label">
                  <label htmlFor="cm-time">Finish time</label>
                  {p.lastEdited === 'time' && <span className="cm-driving"><span className="cm-mark" aria-hidden="true" />Driving</span>}
                </div>
                <div className="cm-field time">
                  <input id="cm-time" inputMode="numeric" placeholder="h:mm:ss" value={timeVal} onFocus={selectAll}
                         onChange={e => { p.setGoalTime(maskTime(e.target.value)); p.setLastEdited('time'); setMiDraft(null); }} />
                </div>
                <div className="cm-label">
                  <span>Pace</span>
                  {p.lastEdited === 'pace' && <span className="cm-driving"><span className="cm-mark" aria-hidden="true" />Driving</span>}
                </div>
                <div className="cm-pair">
                  <div className="cm-field pace">
                    <input id="cm-pace-km" inputMode="numeric" placeholder="m:ss" aria-label="Pace per kilometre"
                           value={kmVal} onFocus={selectAll}
                           onChange={e => { p.setPace(maskTime(e.target.value)); p.setLastEdited('pace'); setMiDraft(null); }} />
                    <label htmlFor="cm-pace-km" className="unit">/km</label>
                  </div>
                  <div className="cm-field pace">
                    <input id="cm-pace-mi" inputMode="numeric" placeholder="m:ss" aria-label="Pace per mile"
                           value={miVal} onFocus={selectAll} onBlur={() => setMiDraft(null)}
                           onChange={e => onMi(e.target.value)} />
                    <label htmlFor="cm-pace-mi" className="unit">/mi</label>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="cm-label">Total time · {legs} {legs === 1 ? 'leg' : 'legs'}</div>
                <div className="cm-static">{hasStrategy ? formatHMS(plan.totalTime) : '—'}</div>
                <div className="cm-label">Avg pace</div>
                <div className="cm-pair">
                  <div className="cm-static pace">{formatMS(p.segAvgPace)}<span className="unit">/km</span></div>
                  <div className="cm-static pace">{formatMS(p.segAvgPace != null ? p.segAvgPace * MI : null)}<span className="unit">/mi</span></div>
                </div>
              </>
            )}
          </div>

          {!segMode && p.place != null && (
            <div className="cm-row">
              <div style={{ minWidth: 0 }}>
                <div className="cm-label" style={{ justifyContent: 'flex-start' }}>
                  <span className="cm-mark sage" aria-hidden="true" />Approx. placing
                </div>
                <div className="sub">2025 Auckland Marathon field</div>
              </div>
              <div className="fig">{p.place.toLocaleString()}<small>of {AKL_FIELD.toLocaleString()}</small></div>
            </div>
          )}

          <div className="cm-strategy">
            <button type="button" className="cm-strategy-toggle" aria-pressed={segMode}
                    onClick={() => p.setSegMode(!segMode)}>
              <span>Race strategy</span>
              <span className="tag">{segMode ? '● On' : '○ Off'}</span>
            </button>
            {segMode && (
              <div className="cm-legs fade-up">
                {plan.rows.map((r, i) => {
                  const idx = String(i + 1).padStart(2, '0');
                  const byPace = r.mode === 'pace';
                  const only = p.segments.length <= 1;
                  return (
                    <div key={r.id} className="cm-leg">
                      <div className="cm-leg-row">
                        <div className="cm-leg-idx" aria-hidden="true">{idx}</div>
                        <div className="cm-field small cm-leg-km">
                          <input inputMode="decimal" placeholder="km" aria-label={`Leg ${idx} distance in km`}
                                 value={r.km} onFocus={selectAll}
                                 onChange={e => p.updateSegment(r.id, { km: e.target.value.replace(/[^0-9.]/g, '') })} />
                          <span className="unit" aria-hidden="true">km</span>
                        </div>
                        <div className="cm-field small cm-leg-val">
                          <input inputMode="numeric" placeholder={byPace ? 'm:ss' : 'h:mm:ss'}
                                 aria-label={byPace ? `Leg ${idx} pace per km` : `Leg ${idx} time`}
                                 value={r.value} onFocus={selectAll}
                                 onChange={e => p.updateSegment(r.id, { value: maskTime(e.target.value) })} />
                        </div>
                        {/* Switching pace ⇄ time keeps the leg: the value converts instead of clearing. */}
                        <button type="button" className="cm-hit"
                                aria-label={byPace ? `Leg ${idx}: switch to entering a time` : `Leg ${idx}: switch to entering a pace`}
                                onClick={() => p.updateSegment(r.id, {
                                  mode: byPace ? 'time' : 'pace',
                                  value: r.valid ? (byPace ? formatHMS(r.segTime) : formatMS(r.segPace)) : '',
                                })}>
                          <span className="tag">{byPace ? '/km' : 'time'}<span aria-hidden="true">⇄</span></span>
                        </button>
                        <button type="button" className="cm-hit cm-remove" disabled={only}
                                aria-label={`Remove leg ${idx}`} onClick={() => p.removeSegment(r.id)}>×</button>
                      </div>
                      <div className="cm-leg-derived">
                        {!r.valid ? '—' : byPace ? `Leg time ${formatHMS(r.segTime)}` : `Pace ${formatMS(r.segPace)}/km`}
                      </div>
                    </div>
                  );
                })}
                <button type="button" className="cm-add" onClick={p.addSegment}>+ Add segment</button>
              </div>
            )}
          </div>

          <div className="cm-actions">
            <button type="button" onClick={reset}>Reset</button>
            <button type="button" onClick={copy} aria-live="polite">{copied ? 'Copied' : 'Copy'}</button>
          </div>
        </section>

        {/* ── Results ── */}
        <section className="cm-results">
          {!segMode && (
            <>
              <div className="cm-tabs" role="tablist" aria-label="Results">
                <button type="button" role="tab" aria-selected={tab === 'splits'} onClick={() => setTab('splits')}>Splits</button>
                <button type="button" role="tab" aria-selected={tab === 'equiv'} onClick={() => setTab('equiv')}>Equivalents</button>
              </div>

              {tab === 'splits' && (
                <div role="tabpanel">
                  <div className="cm-subhead">
                    <span>Even-effort · cumulative</span>
                    <div className="cm-units">
                      {(['km', 'mi'] as const).map(u => (
                        <button key={u} type="button" className="cm-hit" aria-pressed={p.unit === u}
                                aria-label={u === 'km' ? 'Splits in kilometres' : 'Splits in miles'}
                                onClick={() => p.setUnit(u)}>
                          <span className={`pill${p.unit === u ? ' active' : ''}`}>{u}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <table className="tbl cm-tbl">
                    <thead><tr><th>Mark</th><th className="num">Cumulative</th><th className="num">Pace</th></tr></thead>
                    <tbody>
                      {p.splits.map((s, i) => (
                        <tr key={i}>
                          <td>{s.at}</td>
                          <td className="num time">{formatHMS(s.time)}</td>
                          <td className="num time dimmed">{formatMS(p.unit === 'km' ? p.paceKm : p.paceMi)}/{p.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'equiv' && (
                <div role="tabpanel">
                  <div className="cm-subhead"><span>Riegel · same fitness, different distance</span></div>
                  <table className="tbl cm-tbl">
                    <thead><tr><th>Distance</th><th className="num">Time</th><th className="num" style={{ whiteSpace: 'nowrap' }}>Pace /km</th></tr></thead>
                    <tbody>
                      {p.equiv.map(e => (
                        <tr key={e.id}>
                          <td>
                            {e.current && <span className="given-mark" aria-hidden="true" />}
                            <span className="ev">{e.label}</span>
                            {e.current && <span className="label" style={{ marginLeft: 8, whiteSpace: 'nowrap' }}>· given</span>}
                            {e.broken && <span className="cr"><span className="cm-mark" aria-hidden="true" />Beats Auckland CR</span>}
                          </td>
                          <td className="num time">{formatHMS(e.time)}</td>
                          <td className="num time dimmed">{formatMS(e.time / e.km)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="cm-note">
                    Equivalencies use Riegel's formula (t₂ = t₁ × (d₂/d₁)¹·⁰⁶) and assume comparable terrain,
                    weather, and training. Treat as a target window, not a forecast.
                  </p>
                </div>
              )}
            </>
          )}

          {segMode && (
            <>
              <div className="rule-head"><span className="line" /><span className="title">Leg breakdown</span><span className="line" /></div>
              <p className="cm-note">Cumulative time at end of leg</p>
              <table className="tbl cm-tbl compact">
                <thead><tr><th>Leg</th><th>Dist</th><th className="num">Pace</th><th className="num">Time</th><th className="num">Cumulative</th></tr></thead>
                <tbody>
                  {plan.rows.map((r, i) => (
                    <tr key={r.id}>
                      <td className="ev">{String(i + 1).padStart(2, '0')}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{r.kmNum != null ? `${r.kmNum} km` : '—'}</td>
                      <td className="num time" style={{ whiteSpace: 'nowrap' }}>{r.valid ? `${formatMS(r.segPace)}/km` : '—'}</td>
                      <td className="num time">{r.valid ? formatHMS(r.segTime) : '—'}</td>
                      <td className="num time">{r.valid ? formatHMS(r.cumTime) : '—'}</td>
                    </tr>
                  ))}
                  <tr className="total">
                    <td><span className="label-strong" style={{ fontSize: 10 }}>Total</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{plan.totalKm.toFixed(2)} km</td>
                    <td className="num time" style={{ whiteSpace: 'nowrap' }}>{formatMS(p.segAvgPace)}/km</td>
                    <td className="num time">{hasStrategy ? formatHMS(plan.totalTime) : '—'}</td>
                    <td className="num time">—</td>
                  </tr>
                </tbody>
              </table>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
