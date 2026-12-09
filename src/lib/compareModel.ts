// Compare's data layer: athletes come from their canonical profiles, never from
// name matching across raw results.
//
// A profile (public/data/athletes/{shard}.json) is the canon's answer to "which
// results belong to this runner", and every result carries its position and
// field size. So two small fetches give Compare everything it needs, where it
// used to download every results file and match names, which merged
// same-named runners into one career.
//
// Road results only: trail results are results-in-context (see
// athleteProfileModel), and their courses change too much to compare times.

import type { CanonProfile, CanonResult } from './athleteProfileModel';

// ── Loading ──────────────────────────────────────────────────────────────────

function shardKey(slug: string): string {
  const s = slug.replace(/[^a-z0-9]/g, '');
  return (s.slice(0, 2) || '_').padEnd(2, '_');
}

const shardCache = new Map<string, Promise<Record<string, CanonProfile>>>();

export function loadCanonProfile(slug: string): Promise<CanonProfile | null> {
  const key = shardKey(slug);
  if (!shardCache.has(key)) {
    shardCache.set(key, fetch(`/data/athletes/${key}.json`)
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => ({})));
  }
  return shardCache.get(key)!.then(shard => shard[slug] ?? null);
}

// ── Field distributions (race-time view) ─────────────────────────────────────

export interface FieldEvent {
  key: string; label: string; raceSlug: string;
  dist: string; distId: string; km: number;
  years: Record<string, { n: number; q: number[] }>;
}

let fieldsPromise: Promise<FieldEvent[]> | null = null;
export function loadFieldEvents(): Promise<FieldEvent[]> {
  fieldsPromise ??= fetch('/data/race-insights/fields.json')
    .then(r => (r.ok ? r.json() : []))
    .catch(() => []);
  return fieldsPromise;
}

/** Share of a field (0–100) that finished faster than `sec`, from its quantiles. */
export function shareFaster(q: number[], sec: number): number {
  if (sec <= q[0]) return 0;
  const last = q.length - 1;
  if (sec >= q[last]) return 100;
  let i = 0;
  while (i < last && q[i + 1] < sec) i++;
  const span = q[i + 1] - q[i];
  const frac = span > 0 ? (sec - q[i]) / span : 0;
  return ((i + frac) / last) * 100;
}

// ── Per-athlete figures ──────────────────────────────────────────────────────

export const DIST_KM: Record<string, number> = {
  mar: 42.195, half: 21.0975, '12k': 12, quarter: 10.54875, '10k': 10, '5k': 5,
};
const DIST_NAME: Record<string, string> = {
  mar: 'Marathon', half: 'Half-marathon', '12k': '12 km', quarter: 'Quarter-marathon', '10k': '10 km', '5k': '5 km',
};

export function roadResults(p: CanonProfile): CanonResult[] {
  return p.results
    .filter(r => !r.trail && r.sec > 0 && r.distId in DIST_KM)
    .sort((a, b) => a.year - b.year);
}

/** Share of the field (0–100) finishing behind this result. A sole finisher beat nobody but was not beaten: 100. */
export function fieldShare(r: CanonResult): number {
  return r.total > 1 ? ((r.total - r.pos) / (r.total - 1)) * 100 : 100;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const medianOf = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** A field this size or larger counts as a large field. */
export const LARGE_FIELD = 500;

export interface CompareStats {
  starts: number;
  wins: number;
  podiums: number;
  top10: number;
  bestPlace: number;
  medianPlace: number;
  avgShare: number;
  medianShare: number;
  peak: { share: number; race: string; year: number };
  largeField: { avgShare: number; starts: number } | null;
  spread: number;               // std dev of field share, in points
  firstYear: number;
  lastYear: number;
  seasons: number;
  perSeason: number;
  peakSeason: { year: number; avgShare: number; starts: number } | null;
  racesCovered: number;
  mostRun: { race: string; count: number };
  distances: { distId: string; count: number }[];
  /** "Marathon specialist" etc.; null below three starts. */
  profile: string | null;
  latest: CanonResult;
}

export function compareStats(p: CanonProfile): CompareStats | null {
  const rs = roadResults(p);
  if (!rs.length) return null;
  const shares = rs.map(fieldShare);
  const places = rs.map(r => r.pos);
  const avg = mean(shares);
  const spread = Math.sqrt(mean(shares.map(s => (s - avg) ** 2)));

  let peakI = 0;
  shares.forEach((s, i) => { if (s > shares[peakI]) peakI = i; });

  const large = rs.filter(r => r.total >= LARGE_FIELD);

  const byYear = new Map<number, number[]>();
  rs.forEach((r, i) => byYear.set(r.year, [...(byYear.get(r.year) ?? []), shares[i]]));
  let peakSeason: CompareStats['peakSeason'] = null;
  for (const [year, ss] of byYear) {
    const a = mean(ss);
    if (!peakSeason || a > peakSeason.avgShare || (a === peakSeason.avgShare && ss.length > peakSeason.starts)) {
      peakSeason = { year, avgShare: a, starts: ss.length };
    }
  }

  const raceCount = new Map<string, number>();
  rs.forEach(r => raceCount.set(r.race, (raceCount.get(r.race) ?? 0) + 1));
  const mostRun = [...raceCount.entries()].sort((a, b) => b[1] - a[1])[0];

  const distCount = new Map<string, number>();
  rs.forEach(r => distCount.set(r.distId, (distCount.get(r.distId) ?? 0) + 1));
  const distances = [...distCount.entries()]
    .map(([distId, count]) => ({ distId, count }))
    .sort((a, b) => b.count - a.count || DIST_KM[b.distId] - DIST_KM[a.distId]);

  const top = distances[0];
  const profile = rs.length < 3 ? null
    : top.count / rs.length >= 0.6 ? `${DIST_NAME[top.distId] ?? top.distId} specialist`
    : 'Multi-distance';

  const years = [...byYear.keys()];
  return {
    starts: rs.length,
    wins: places.filter(x => x === 1).length,
    podiums: places.filter(x => x <= 3).length,
    top10: places.filter(x => x <= 10).length,
    bestPlace: Math.min(...places),
    medianPlace: medianOf(places),
    avgShare: avg,
    medianShare: medianOf(shares),
    peak: { share: shares[peakI], race: rs[peakI].race, year: rs[peakI].year },
    largeField: large.length ? { avgShare: mean(large.map(fieldShare)), starts: large.length } : null,
    spread,
    firstYear: Math.min(...years),
    lastYear: Math.max(...years),
    seasons: years.length,
    perSeason: rs.length / years.length,
    peakSeason,
    racesCovered: new Set(rs.map(r => r.raceSlug)).size,
    mostRun: { race: mostRun[0], count: mostRun[1] },
    distances,
    profile,
    latest: rs[rs.length - 1],
  };
}

/** Best time per road distance, keyed by distId. */
export function careerBests(p: CanonProfile): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of roadResults(p)) {
    if (r.unverified) continue;            // never a best until verified (decision 2)
    if (!m.has(r.distId) || r.sec < m.get(r.distId)!) m.set(r.distId, r.sec);
  }
  return m;
}

/** Best time per year and distance, for the progression chart. */
export function progression(p: CanonProfile): { year: number; sec: number; km: number }[] {
  const best = new Map<string, { year: number; sec: number; km: number }>();
  for (const r of roadResults(p)) {
    if (r.unverified) continue;
    const k = `${r.year}-${r.distId}`;
    if (!best.has(k) || r.sec < best.get(k)!.sec) best.set(k, { year: r.year, sec: r.sec, km: DIST_KM[r.distId] });
  }
  return [...best.values()].sort((a, b) => a.year - b.year || b.km - a.km);
}

export interface Meeting {
  year: number;
  label: string;
  dist: string;
  distId: string;
  a: CanonResult;
  b: CanonResult;
  aSec: number;
  bSec: number;
  aWon: boolean;
  /** A's field share minus B's, in points: positive when A placed higher in the field. */
  shareEdge: number;
}

/** Races both athletes finished: same race, year and distance. Newest first. */
export function meetings(a: CanonProfile, b: CanonProfile): Meeting[] {
  const key = (r: CanonResult) => `${r.race}|${r.year}|${r.distId}`;
  const bBy = new Map(roadResults(b).map(r => [key(r), r]));
  const out: Meeting[] = [];
  for (const ra of roadResults(a)) {
    const rb = bBy.get(key(ra));
    if (!rb) continue;
    out.push({
      year: ra.year, label: `${ra.race} ${ra.year}`, dist: ra.dist, distId: ra.distId,
      a: ra, b: rb, aSec: ra.sec, bSec: rb.sec, aWon: ra.sec < rb.sec,
      shareEdge: fieldShare(ra) - fieldShare(rb),
    });
  }
  return out.sort((x, y) => y.year - x.year || x.label.localeCompare(y.label));
}
