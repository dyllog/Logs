// Pure helpers for the pace calculator — shared by the desktop and mobile views.
// Moved verbatim from pages/Calculator.tsx; no change to any calculation.

// ── Helpers ──────────────────────────────────────────────────────────────────

export function parseTimeStr(str: string): number | null {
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

export function formatHMS(sec: number | null): string {
  if (sec == null || !isFinite(sec)) return '—';
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}
export function formatMS(sec: number | null): string {
  if (sec == null || !isFinite(sec)) return '—';
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const RIEGEL = 1.06;
export const equivTime = (t: number, fromKm: number, toKm: number) =>
  t * Math.pow(toKm / fromKm, RIEGEL);


export const PRESET_DISTANCES = [
  { id: '5k',   label: '5 km',           km: 5 },
  { id: '10k',  label: '10 km',          km: 10 },
  { id: 'half', label: 'Half marathon',  km: 21.0975, short: '21.1 km' },
  { id: 'mar',  label: 'Marathon',       km: 42.195,  short: '42.2 km' },
  { id: '50k',  label: '50 km',          km: 50 },
];

export const AKL_FIELD = 2775;
const AKL_MU = 15082, AKL_SIGMA = 1700;
export function aklPlace(sec: number): number {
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
export const AKL_CR = { men: 8263, women: 9490 };

export interface Segment {
  id: number;
  km: string;
  mode: 'pace' | 'time';
  value: string;
}

/** Number-pad entry: digits in, colons placed from the right (33000 → 3:30:00, 459 → 4:59). */
export function maskTime(v: string): string {
  const d = String(v ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 6);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, -2)}:${d.slice(-2)}`;
  return `${d.slice(0, -4)}:${d.slice(-4, -2)}:${d.slice(-2)}`;
}
