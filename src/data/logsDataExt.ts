import { toSec } from './logsData';
import type { Result } from './logsData';
import { fmtSec } from '@/lib/formatTime';
import statusFile from './resultStatus.json';
import { applyResultStatus } from '@/lib/resultStatus.mjs';

/** What the status layer may add to a published row (src/lib/resultStatus.mjs). */
export interface ResultStatusFields {
  /** Name not shown (an email address or a timer's placeholder); `name` holds "Name withheld · bib N". */
  withheld?: boolean;
  /** Why the result is unverified: shown, counted, never a record or PB. */
  unverified?: string;
  /** The published values a sourced correction replaced. */
  published?: { name?: string; cat?: string; time?: string; sec?: number; bib?: number };
}

export interface ResultRow extends Result, ResultStatusFields {
  bib: number;
}

// ─── The status layer ────────────────────────────────────────────────────────
// Every results file the app loads goes through here, so corrections, withheld
// names and unverified statuses (src/data/resultStatus.json, generated from
// src/data/resultCorrections.json) appear wherever results do. The files in
// public/data stay as published; the build publishes them with withheld names
// already redacted (docs/public-data-privacy.md), and the layer applies the same.
const STATUS = (statusFile as { files: Record<string, Record<string, unknown>> }).files;

/** Rows of one results file ("results-qt-2020.json") with the status layer applied. */
export function withStatus<T extends object>(file: string, rows: T[]): T[] {
  return applyResultStatus(rows, STATUS[file]) as T[];
}

/** Fetch a results file from /data and apply the status layer. */
export function fetchResults(file: string): Promise<ResultRow[]> {
  return fetch(`/data/${file}`).then(r => r.json()).then((rows: ResultRow[]) => withStatus(file, rows));
}

// ─── One cache for every results file ────────────────────────────────────────
// Each file is fetched once per visit, however many components ask for it;
// `cachedFile` reads it back synchronously once loaded ([] until then).
const fileCache: Record<string, ResultRow[]> = {};
const fileInflight: Record<string, Promise<ResultRow[]>> = {};

function loadFile(file: string): Promise<ResultRow[]> {
  if (fileCache[file]) return Promise.resolve(fileCache[file]);
  fileInflight[file] ??= fetchResults(file).then(rows => { fileCache[file] = rows; return rows; });
  return fileInflight[file];
}

const cachedFile = (file: string): ResultRow[] => fileCache[file] ?? [];

export interface YearStat {
  year: number;
  finishers: number;
  avg: number;
  avgMen: number;
  avgWomen: number;
  winnerM: number;
  winnerW: number;
  top10M: number;
  top10W: number;
}

// Auckland's year lists and per-year stats are generated from its results
// files by scripts/csvToJson.mjs (run in `npm run generate`). Never paste them.
import { AUCKLAND_MAR_YEARS, AUCKLAND_HALF_YEARS, aucklandMarStats, aucklandHalfStats } from './aucklandData';
export const YEARS = AUCKLAND_MAR_YEARS;
export const HALF_YEARS = AUCKLAND_HALF_YEARS;
export const ROTORUA_YEARS = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026] as const;

export const yearStats: YearStat[] = aucklandMarStats;
export const halfStats: YearStat[] = aucklandHalfStats;

/** Auckland's files are "results-2019.json" and "results-half-2019.json". */
const aucklandFile = (year: number, dist: '42.2 km' | '21.1 km') =>
  dist === '21.1 km' ? `results-half-${year}.json` : `results-${year}.json`;

export const loadResults = (year: number, dist: '42.2 km' | '21.1 km' = '42.2 km'): Promise<ResultRow[]> =>
  loadFile(aucklandFile(year, dist));

export const getResults = (year: number): ResultRow[] => cachedFile(aucklandFile(year, '42.2 km'));

export const getCachedResults = (year: number, dist: '42.2 km' | '21.1 km' = '42.2 km'): ResultRow[] =>
  cachedFile(aucklandFile(year, dist));


export const loadRotorua = (year: number): Promise<ResultRow[]> => loadFile(`results-rot-${year}.json`);

export const getCachedRotorua = (year: number): ResultRow[] => cachedFile(`results-rot-${year}.json`);


export const loadRotoruaHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-rot-half-${year}.json`);

export const getCachedRotoruaHalf = (year: number): ResultRow[] => cachedFile(`results-rot-half-${year}.json`);


export const loadChc = (year: number): Promise<ResultRow[]> => loadFile(`results-chc-${year}.json`);


export const loadChcHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-chc-half-${year}.json`);

export const getCachedChc = (year: number): ResultRow[] => cachedFile(`results-chc-${year}.json`);

export const getCachedChcHalf = (year: number): ResultRow[] => cachedFile(`results-chc-half-${year}.json`);

export const rotoruaStats: YearStat[] = [
  { year: 2014, finishers: 2145, avg: 14629, avgMen: 14388, avgWomen: 15150, winnerM: 8865, winnerW: 9958, top10M: 9280, top10W: 10570 },
  { year: 2015, finishers: 1172, avg: 16834, avgMen: 15927, avgWomen: 18233, winnerM: 8943, winnerW: 10402, top10M: 9380, top10W: 11083 },
  { year: 2016, finishers: 1018, avg: 17352, avgMen: 16476, avgWomen: 18867, winnerM: 8859, winnerW: 10525, top10M: 9254, top10W: 11059 },
  { year: 2017, finishers:  833, avg: 17433, avgMen: 16590, avgWomen: 18797, winnerM: 8518, winnerW: 10454, top10M: 9569, top10W: 11548 },
  { year: 2018, finishers:  940, avg: 17239, avgMen: 16279, avgWomen: 18725, winnerM: 8939, winnerW: 10004, top10M: 9756, top10W: 11124 },
  { year: 2019, finishers:  720, avg: 16225, avgMen: 15625, avgWomen: 17388, winnerM: 8738, winnerW: 10277, top10M: 9412, top10W: 11995 },
  { year: 2020, finishers:  446, avg: 17290, avgMen: 16359, avgWomen: 18680, winnerM: 9073, winnerW: 10245, top10M: 9675, top10W: 11703 },
  { year: 2021, finishers:  746, avg: 16909, avgMen: 15884, avgWomen: 18955, winnerM: 8969, winnerW: 10451, top10M: 9498, top10W: 11765 },
  { year: 2022, finishers:  476, avg: 17795, avgMen: 16749, avgWomen: 19860, winnerM: 8961, winnerW: 10808, top10M: 10272, top10W: 12482 },
  { year: 2023, finishers:  796, avg: 16534, avgMen: 15706, avgWomen: 18193, winnerM: 8509, winnerW: 10468, top10M: 9533, top10W: 11823 },
  { year: 2024, finishers: 1151, avg: 16910, avgMen: 15858, avgWomen: 18713, winnerM: 8628, winnerW:  9990, top10M: 9391, top10W: 11367 },
  { year: 2025, finishers:  897, avg: 16717, avgMen: 15899, avgWomen: 18149, winnerM: 8681, winnerW: 11029, top10M: 9224, top10W: 11564 },
  { year: 2026, finishers:  803, avg: 16592, avgMen: 15861, avgWomen: 18136, winnerM: 8372, winnerW:  9824, top10M: 9250, top10W: 11512 },
];

export const rotoruaHalfStats: YearStat[] = [
  { year: 2014, finishers: 1817, avg: 8339, avgMen: 7727, avgWomen: 8710, winnerM: 4068, winnerW: 5171, top10M: 4489, top10W: 5325 },
  { year: 2015, finishers: 1042, avg: 8134, avgMen: 7354, avgWomen: 8722, winnerM: 4108, winnerW: 4534, top10M: 4385, top10W: 5129 },
  { year: 2016, finishers:  873, avg: 7970, avgMen: 7356, avgWomen: 8484, winnerM: 3967, winnerW: 4783, top10M: 4469, top10W: 5295 },
  { year: 2017, finishers:  716, avg: 7934, avgMen: 7230, avgWomen: 8568, winnerM: 4169, winnerW: 4587, top10M: 4640, top10W: 5513 },
  { year: 2018, finishers:  825, avg: 8934, avgMen: 8107, avgWomen: 9671, winnerM: 4398, winnerW: 4901, top10M: 4883, top10W: 5970 },
  { year: 2019, finishers:  720, avg: 8900, avgMen: 8000, avgWomen: 9510, winnerM: 4424, winnerW: 4950, top10M: 5103, top10W: 5867 },
  { year: 2020, finishers:  360, avg: 8653, avgMen: 7856, avgWomen: 9305, winnerM: 4522, winnerW: 5725, top10M: 5081, top10W: 6162 },
  { year: 2021, finishers:  958, avg: 8957, avgMen: 7951, avgWomen: 9838, winnerM: 4348, winnerW: 5520, top10M: 4773, top10W: 5940 },
  { year: 2022, finishers:  568, avg: 9003, avgMen: 8311, avgWomen: 9657, winnerM: 4753, winnerW: 5863, top10M: 5473, top10W: 6143 },
  { year: 2023, finishers: 1132, avg: 8725, avgMen: 8075, avgWomen: 9356, winnerM: 4738, winnerW: 5153, top10M: 5195, top10W: 5655 },
  { year: 2024, finishers: 1111, avg: 8491, avgMen: 7879, avgWomen: 9051, winnerM: 4479, winnerW: 5077, top10M: 4644, top10W: 5585 },
  { year: 2025, finishers: 1100, avg: 8966, avgMen: 8051, avgWomen: 9777, winnerM: 4314, winnerW: 4935, top10M: 4816, top10W: 5639 },
  { year: 2026, finishers:  815, avg: 8214, avgMen: 7612, avgWomen: 8824, winnerM: 4389, winnerW: 4576, top10M: 4785, top10W: 5509 },
];

export const loadHb = (year: number): Promise<ResultRow[]> => loadFile(`results-hb-${year}.json`);
export const getCachedHb = (year: number): ResultRow[] => cachedFile(`results-hb-${year}.json`);

export const loadHbHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-hb-half-${year}.json`);
export const getCachedHbHalf = (year: number): ResultRow[] => cachedFile(`results-hb-half-${year}.json`);

export const loadQt = (year: number): Promise<ResultRow[]> => loadFile(`results-qt-${year}.json`);
export const getCachedQt = (year: number): ResultRow[] => cachedFile(`results-qt-${year}.json`);

export const loadQtHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-qt-half-${year}.json`);
export const getCachedQtHalf = (year: number): ResultRow[] => cachedFile(`results-qt-half-${year}.json`);

export const loadWaterfrontHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-wf-half-${year}.json`);
export const getCachedWaterfrontHalf = (year: number): ResultRow[] => cachedFile(`results-wf-half-${year}.json`);

export const loadWaterfront10k = (year: number): Promise<ResultRow[]> => loadFile(`results-wf-10k-${year}.json`);
export const getCachedWaterfront10k = (year: number): ResultRow[] => cachedFile(`results-wf-10k-${year}.json`);

export const loadDevHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-dev-half-${year}.json`);
export const getCachedDevHalf = (year: number): ResultRow[] => cachedFile(`results-dev-half-${year}.json`);

export const loadDev10k = (year: number): Promise<ResultRow[]> => loadFile(`results-dev-10k-${year}.json`);
export const getCachedDev10k = (year: number): ResultRow[] => cachedFile(`results-dev-10k-${year}.json`);

export const loadCoastHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-coast-half-${year}.json`);
export const getCachedCoastHalf = (year: number): ResultRow[] => cachedFile(`results-coast-half-${year}.json`);

export const loadOmahaHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-omaha-half-${year}.json`);
export const getCachedOmahaHalf = (year: number): ResultRow[] => cachedFile(`results-omaha-half-${year}.json`);

export const loadOmaha10k = (year: number): Promise<ResultRow[]> => loadFile(`results-omaha-10k-${year}.json`);
export const getCachedOmaha10k = (year: number): ResultRow[] => cachedFile(`results-omaha-10k-${year}.json`);

export const loadMaraetaiHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-maraetai-half-${year}.json`);
export const getCachedMaraetaiHalf = (year: number): ResultRow[] => cachedFile(`results-maraetai-half-${year}.json`);

export const loadMaraetai10k = (year: number): Promise<ResultRow[]> => loadFile(`results-maraetai-10k-${year}.json`);
export const getCachedMaraetai10k = (year: number): ResultRow[] => cachedFile(`results-maraetai-10k-${year}.json`);

export const loadKerikeriHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-kerikeri-half-${year}.json`);
export const getCachedKerikeriHalf = (year: number): ResultRow[] => cachedFile(`results-kerikeri-half-${year}.json`);

export const loadWellingtonMar = (year: number): Promise<ResultRow[]> => loadFile(`results-wellington-mar-${year}.json`);
export const getCachedWellingtonMar = (year: number): ResultRow[] => cachedFile(`results-wellington-mar-${year}.json`);

export const loadWellingtonHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-wellington-half-${year}.json`);
export const getCachedWellingtonHalf = (year: number): ResultRow[] => cachedFile(`results-wellington-half-${year}.json`);

export const loadOnehungaHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-onehunga-half-${year}.json`);
export const getCachedOnehungaHalf = (year: number): ResultRow[] => cachedFile(`results-onehunga-half-${year}.json`);

export const loadOnehunga10k = (year: number): Promise<ResultRow[]> => loadFile(`results-onehunga-10k-${year}.json`);
export const getCachedOnehunga10k = (year: number): ResultRow[] => cachedFile(`results-onehunga-10k-${year}.json`);

export const loadOrewaHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-orewa-half-${year}.json`);
export const getCachedOrewaHalf = (year: number): ResultRow[] => cachedFile(`results-orewa-half-${year}.json`);

export const loadOrewa10k = (year: number): Promise<ResultRow[]> => loadFile(`results-orewa-10k-${year}.json`);
export const getCachedOrewa10k = (year: number): ResultRow[] => cachedFile(`results-orewa-10k-${year}.json`);

export const loadTamakiHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-tamaki-half-${year}.json`);
export const getCachedTamakiHalf = (year: number): ResultRow[] => cachedFile(`results-tamaki-half-${year}.json`);

export const loadTamaki10k = (year: number): Promise<ResultRow[]> => loadFile(`results-tamaki-10k-${year}.json`);
export const getCachedTamaki10k = (year: number): ResultRow[] => cachedFile(`results-tamaki-10k-${year}.json`);

export const loadMtmHalf = (year: number): Promise<ResultRow[]> => loadFile(`results-mtm-half-${year}.json`);
export const getCachedMtmHalf = (year: number): ResultRow[] => cachedFile(`results-mtm-half-${year}.json`);

export const loadMtm10k = (year: number): Promise<ResultRow[]> => loadFile(`results-mtm-10k-${year}.json`);
export const getCachedMtm10k = (year: number): ResultRow[] => cachedFile(`results-mtm-10k-${year}.json`);

export const loadMtm5k = (year: number): Promise<ResultRow[]> => loadFile(`results-mtm-5k-${year}.json`);
export const getCachedMtm5k = (year: number): ResultRow[] => cachedFile(`results-mtm-5k-${year}.json`);

export function yearStatsForDist(distId: string): YearStat[] {
  if (distId === '21') return halfStats;
  return yearStats;
}

export const courseStats = {
  climb: 118,
  descent: 105,
  net: 13,
  maxElev: 43,
  minElev: 4,
  longestClimb: "km 13.5 → 16.0 · Harbour Bridge (+37 m)",
  longestDescent: "km 16.0 → 18.5 · Bridge descent (−33 m)",
  surface: "Sealed road · Harbour Bridge · 1 harbour crossing",
  certified: "AIMS/World Athletics · cert. NZ/2019/04",
};

export function formatTime(s: number): string {
  return fmtSec(Math.floor(s));
}

export { toSec };

// ─── Generic loader, keyed on the road registration ──────────────────────────
//
// Every loader above is a hand-written copy of the same six lines, and
// RaceResultsBlock picks between them with a ternary chain that ends in
// `loadResults(...)` — Auckland. A race with no branch of its own therefore did
// not fail: it silently rendered AUCKLAND's results and Auckland's year list
// under its own name. Whanganui was the first family to hit that.
//
// Anything whose raceId is a registered file key loads generically here, so a
// newly registered family needs no loader and cannot fall through to Auckland.
const roadCache: Record<string, ResultRow[]> = {};
const roadInflight: Record<string, Promise<ResultRow[]>> = {};

export async function loadRoadResults(fileKey: string, year: number): Promise<ResultRow[]> {
  const k = `${fileKey}-${year}`;
  if (roadCache[k]) return roadCache[k];
  if (!roadInflight[k]) {
    const file = `results-${fileKey}-${year}.json`;
    roadInflight[k] = fetch(`/data/${file}`)
      .then(r => (r.ok ? r.json() : []))
      .then((rows: ResultRow[]) => withStatus(file, rows))
      .then((rows: ResultRow[]) => { roadCache[k] = rows; return rows; })
      .catch(() => []);
  }
  return roadInflight[k];
}
