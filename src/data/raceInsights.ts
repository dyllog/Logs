// Typed access to public/data/race-insights/*, written by
// scripts/buildRaceInsights.mjs. Every figure is computed from the results on
// file, so "record" means best on file — see that script's header.

import { useEffect, useState } from 'react';

export interface Performance {
  name: string;
  /** Athlete profile slug, where the canon resolves this exact result. */
  slug: string | null;
  nat: string | null;
  cat: string;
  year: number;
  sec: number;
  time: string;
}

export interface MastersMark extends Performance {
  /** Masters decade: '40–49' | '50–59' | '60–69' | '70+'. */
  cls: string;
}

export interface SexInsight {
  finishes: number;
  record: Performance;
  /** Best on file in the years before the record was set. */
  previous: Performance | null;
  /** Seconds the record took off `previous`. */
  improvement: number | null;
  top: Performance[];
  progression: Performance[];
  masters: MastersMark[];
}

export interface YearField { year: number; finishers: number; median: number }

export interface DistInsight {
  key: string;
  label: string;
  years: number[];
  finishers: number;
  largestField: YearField;
  fastestField: YearField | null;
  men: SexInsight | null;
  women: SexInsight | null;
}

export interface MostFinishes {
  slug: string;
  name: string;
  count: number;
  first: number;
  last: number;
}

export interface RaceInsights {
  raceSlug: string;
  distances: string[];
  firstYear: number;
  lastYear: number;
  editions: number;
  finishers: number;
  fields: { year: number; finishers: number; byDist: Record<string, number> }[];
  mostFinishes: { total: number; everyEdition: number; top: MostFinishes[] };
  /** Keyed by distance label ("42.2 km"), matching RaceDistance.distLabel. */
  dists: Record<string, DistInsight>;
}

export interface RaceIndexEntry {
  editions: number;
  firstYear: number;
  lastYear: number;
  finishers: number;
  records: Record<string, { men: string | null; women: string | null }>;
}

const cache = new Map<string, Promise<unknown>>();
function fetchJson<T>(url: string): Promise<T | null> {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then(r => (r.ok ? r.json() : null)).catch(() => null));
  }
  return cache.get(url) as Promise<T | null>;
}

type State<T> = { data: T | null; loading: boolean };

function useJson<T>(url: string | null): State<T> {
  const [state, setState] = useState<State<T>>({ data: null, loading: !!url });
  useEffect(() => {
    if (!url) { setState({ data: null, loading: false }); return; }
    let live = true;
    setState(s => ({ data: s.data, loading: true }));
    fetchJson<T>(url).then(data => { if (live) setState({ data, loading: false }); });
    return () => { live = false; };
  }, [url]);
  return state;
}

export const useRaceInsights = (slug: string | undefined) =>
  useJson<RaceInsights>(slug ? `/data/race-insights/${slug}.json` : null);

export const useRaceIndex = () =>
  useJson<Record<string, RaceIndexEntry>>('/data/race-insights/index.json');
