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
// public/data stay as published.
const STATUS = (statusFile as { files: Record<string, Record<string, unknown>> }).files;

/** Rows of one results file ("results-qt-2020.json") with the status layer applied. */
export function withStatus<T extends object>(file: string, rows: T[]): T[] {
  return applyResultStatus(rows, STATUS[file]) as T[];
}

/** Fetch a results file from /data and apply the status layer. */
export function fetchResults(file: string): Promise<ResultRow[]> {
  return fetch(`/data/${file}`).then(r => r.json()).then((rows: ResultRow[]) => withStatus(file, rows));
}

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

export const YEARS = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025] as const;
export const ROTORUA_YEARS = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026] as const;

export const yearStats: YearStat[] = [
  { year: 2014, finishers: 2306, avg: 15720, avgMen: 15467, avgWomen: 17176, winnerM:  8858, winnerW: 10062, top10M:  9202, top10W: 11092 },
  { year: 2015, finishers: 1508, avg: 15318, avgMen: 15184, avgWomen: 16760, winnerM:  8821, winnerW:  9755, top10M:  9118, top10W: 10566 },
  { year: 2016, finishers: 1632, avg: 15511, avgMen: 15407, avgWomen: 17057, winnerM:  8436, winnerW: 10065, top10M:  9120, top10W: 10760 },
  { year: 2017, finishers: 1565, avg: 15528, avgMen: 15590, avgWomen: 17407, winnerM:  8654, winnerW: 10451, top10M:  9376, top10W: 11188 },
  { year: 2018, finishers: 1654, avg: 15446, avgMen: 15362, avgWomen: 17227, winnerM:  8653, winnerW: 10111, top10M:  9002, top10W: 11151 },
  { year: 2019, finishers: 1651, avg: 15552, avgMen: 15476, avgWomen: 17188, winnerM:  8372, winnerW: 10247, top10M:  8989, top10W: 11373 },
  { year: 2020, finishers: 1619, avg: 15174, avgMen: 15192, avgWomen: 17212, winnerM:  8517, winnerW:  9812, top10M:  9257, top10W: 10730 },
  { year: 2021, finishers:  870, avg: 15813, avgMen: 15908, avgWomen: 17756, winnerM:  8400, winnerW: 10244, top10M:  9466, top10W: 11662 },
  { year: 2022, finishers: 1299, avg: 14978, avgMen: 15018, avgWomen: 16880, winnerM:  8512, winnerW: 10170, top10M:  8967, top10W: 10827 },
  { year: 2023, finishers: 1765, avg: 14820, avgMen: 14930, avgWomen: 16573, winnerM:  8589, winnerW:  9860, top10M:  9139, top10W: 10733 },
  { year: 2024, finishers: 2439, avg: 14839, avgMen: 14810, avgWomen: 16309, winnerM:  8509, winnerW:  9691, top10M:  8818, top10W: 10350 },
  { year: 2025, finishers: 2775, avg: 15082, avgMen: 15110, avgWomen: 16436, winnerM:  8395, winnerW:  9490, top10M:  8771, top10W: 10663 },
];

export const halfStats: YearStat[] = [
  { year: 2014, finishers: 7125, avg:  8259, avgMen:  7880, avgWomen:  9202, winnerM:  4107, winnerW:  4550, top10M:  4309, top10W:  4869 },
  { year: 2015, finishers: 5009, avg:  8117, avgMen:  7816, avgWomen:  8974, winnerM:  4110, winnerW:  4567, top10M:  4413, top10W:  4941 },
  { year: 2016, finishers: 5674, avg:  8025, avgMen:  7782, avgWomen:  9078, winnerM:  4088, winnerW:  4602, top10M:  4321, top10W:  5070 },
  { year: 2017, finishers: 5711, avg:  8117, avgMen:  7841, avgWomen:  9208, winnerM:  4038, winnerW:  4548, top10M:  4259, top10W:  5179 },
  { year: 2018, finishers: 5572, avg:  8151, avgMen:  7977, avgWomen:  9201, winnerM:  4033, winnerW:  4587, top10M:  4204, top10W:  4946 },
  { year: 2019, finishers: 5204, avg:  7840, avgMen:  7703, avgWomen:  8837, winnerM:  3949, winnerW:  4701, top10M:  4149, top10W:  5190 },
  { year: 2020, finishers: 4628, avg:  7842, avgMen:  7715, avgWomen:  8905, winnerM:  3923, winnerW:  4425, top10M:  4347, top10W:  4998 },
  { year: 2021, finishers: 2492, avg:  7951, avgMen:  7851, avgWomen:  9091, winnerM:  4043, winnerW:  4617, top10M:  4359, top10W:  5303 },
  { year: 2022, finishers: 3988, avg:  7731, avgMen:  7614, avgWomen:  8813, winnerM:  3987, winnerW:  4615, top10M:  4205, top10W:  5004 },
  { year: 2023, finishers: 4293, avg:  7726, avgMen:  7575, avgWomen:  8696, winnerM:  3877, winnerW:  4592, top10M:  4086, top10W:  4965 },
  { year: 2024, finishers: 6162, avg:  7758, avgMen:  7655, avgWomen:  8720, winnerM:  3994, winnerW:  4645, top10M:  4137, top10W:  4932 },
  { year: 2025, finishers: 6614, avg:  7872, avgMen:  7721, avgWomen:  8785, winnerM:  3924, winnerW:  4528, top10M:  4179, top10W:  4844 },
];

const marathonCache: Record<number, ResultRow[]> = {};
const marathonInflight: Record<number, Promise<ResultRow[]>> = {};
const halfCache: Record<number, ResultRow[]> = {};
const halfInflight: Record<number, Promise<ResultRow[]>> = {};

export async function loadResults(year: number, dist: '42.2 km' | '21.1 km' = '42.2 km'): Promise<ResultRow[]> {
  const isHalf = dist === '21.1 km';
  const cache = isHalf ? halfCache : marathonCache;
  const inflight = isHalf ? halfInflight : marathonInflight;
  const file = isHalf ? `results-half-${year}.json` : `results-${year}.json`;

  if (cache[year]) return cache[year];
  if (!inflight[year]) {
    inflight[year] = fetchResults(file)
      .then((rows: ResultRow[]) => {
        cache[year] = rows;
        return rows;
      });
  }
  return inflight[year];
}

export function getResults(year: number): ResultRow[] {
  return marathonCache[year] ?? [];
}

export function getCachedResults(year: number, dist: '42.2 km' | '21.1 km' = '42.2 km'): ResultRow[] {
  if (dist === '21.1 km') return halfCache[year] ?? [];
  return marathonCache[year] ?? [];
}

const rotoruaCache: Record<number, ResultRow[]> = {};
const rotoruaInflight: Record<number, Promise<ResultRow[]>> = {};

export async function loadRotorua(year: number): Promise<ResultRow[]> {
  if (rotoruaCache[year]) return rotoruaCache[year];
  if (!rotoruaInflight[year]) {
    rotoruaInflight[year] = fetchResults(`results-rot-${year}.json`)
      .then((rows: ResultRow[]) => { rotoruaCache[year] = rows; return rows; });
  }
  return rotoruaInflight[year];
}

export function getCachedRotorua(year: number): ResultRow[] {
  return rotoruaCache[year] ?? [];
}

const rotoruaHalfCache: Record<number, ResultRow[]> = {};
const rotoruaHalfInflight: Record<number, Promise<ResultRow[]>> = {};

export async function loadRotoruaHalf(year: number): Promise<ResultRow[]> {
  if (rotoruaHalfCache[year]) return rotoruaHalfCache[year];
  if (!rotoruaHalfInflight[year]) {
    rotoruaHalfInflight[year] = fetchResults(`results-rot-half-${year}.json`)
      .then((rows: ResultRow[]) => { rotoruaHalfCache[year] = rows; return rows; });
  }
  return rotoruaHalfInflight[year];
}

export function getCachedRotoruaHalf(year: number): ResultRow[] {
  return rotoruaHalfCache[year] ?? [];
}

const chcCache: Record<number, ResultRow[]> = {};
const chcInflight: Record<number, Promise<ResultRow[]>> = {};

export async function loadChc(year: number): Promise<ResultRow[]> {
  if (chcCache[year]) return chcCache[year];
  if (!chcInflight[year]) {
    chcInflight[year] = fetchResults(`results-chc-${year}.json`)
      .then((rows: ResultRow[]) => { chcCache[year] = rows; return rows; });
  }
  return chcInflight[year];
}

const chcHalfCache: Record<number, ResultRow[]> = {};
const chcHalfInflight: Record<number, Promise<ResultRow[]>> = {};

export async function loadChcHalf(year: number): Promise<ResultRow[]> {
  if (chcHalfCache[year]) return chcHalfCache[year];
  if (!chcHalfInflight[year]) {
    chcHalfInflight[year] = fetchResults(`results-chc-half-${year}.json`)
      .then((rows: ResultRow[]) => { chcHalfCache[year] = rows; return rows; });
  }
  return chcHalfInflight[year];
}

export function getCachedChc(year: number): ResultRow[] {
  return chcCache[year] ?? [];
}

export function getCachedChcHalf(year: number): ResultRow[] {
  return chcHalfCache[year] ?? [];
}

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

const hbCache: Record<number, ResultRow[]> = {};
const hbInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadHb(year: number): Promise<ResultRow[]> {
  if (hbCache[year]) return hbCache[year];
  if (!hbInflight[year]) {
    hbInflight[year] = fetchResults(`results-hb-${year}.json`).then((rows: ResultRow[]) => { hbCache[year] = rows; return rows; });
  }
  return hbInflight[year];
}
export function getCachedHb(year: number): ResultRow[] { return hbCache[year] ?? []; }

const hbHalfCache: Record<number, ResultRow[]> = {};
const hbHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadHbHalf(year: number): Promise<ResultRow[]> {
  if (hbHalfCache[year]) return hbHalfCache[year];
  if (!hbHalfInflight[year]) {
    hbHalfInflight[year] = fetchResults(`results-hb-half-${year}.json`).then((rows: ResultRow[]) => { hbHalfCache[year] = rows; return rows; });
  }
  return hbHalfInflight[year];
}
export function getCachedHbHalf(year: number): ResultRow[] { return hbHalfCache[year] ?? []; }

const qtCache: Record<number, ResultRow[]> = {};
const qtInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadQt(year: number): Promise<ResultRow[]> {
  if (qtCache[year]) return qtCache[year];
  if (!qtInflight[year]) {
    qtInflight[year] = fetchResults(`results-qt-${year}.json`).then((rows: ResultRow[]) => { qtCache[year] = rows; return rows; });
  }
  return qtInflight[year];
}
export function getCachedQt(year: number): ResultRow[] { return qtCache[year] ?? []; }

const qtHalfCache: Record<number, ResultRow[]> = {};
const qtHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadQtHalf(year: number): Promise<ResultRow[]> {
  if (qtHalfCache[year]) return qtHalfCache[year];
  if (!qtHalfInflight[year]) {
    qtHalfInflight[year] = fetchResults(`results-qt-half-${year}.json`).then((rows: ResultRow[]) => { qtHalfCache[year] = rows; return rows; });
  }
  return qtHalfInflight[year];
}
export function getCachedQtHalf(year: number): ResultRow[] { return qtHalfCache[year] ?? []; }

const wfHalfCache: Record<number, ResultRow[]> = {};
const wfHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadWaterfrontHalf(year: number): Promise<ResultRow[]> {
  if (wfHalfCache[year]) return wfHalfCache[year];
  if (!wfHalfInflight[year]) {
    wfHalfInflight[year] = fetchResults(`results-wf-half-${year}.json`).then((rows: ResultRow[]) => { wfHalfCache[year] = rows; return rows; });
  }
  return wfHalfInflight[year];
}
export function getCachedWaterfrontHalf(year: number): ResultRow[] { return wfHalfCache[year] ?? []; }

const wf10kCache: Record<number, ResultRow[]> = {};
const wf10kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadWaterfront10k(year: number): Promise<ResultRow[]> {
  if (wf10kCache[year]) return wf10kCache[year];
  if (!wf10kInflight[year]) {
    wf10kInflight[year] = fetchResults(`results-wf-10k-${year}.json`).then((rows: ResultRow[]) => { wf10kCache[year] = rows; return rows; });
  }
  return wf10kInflight[year];
}
export function getCachedWaterfront10k(year: number): ResultRow[] { return wf10kCache[year] ?? []; }

const devHalfCache: Record<number, ResultRow[]> = {};
const devHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadDevHalf(year: number): Promise<ResultRow[]> {
  if (devHalfCache[year]) return devHalfCache[year];
  if (!devHalfInflight[year]) {
    devHalfInflight[year] = fetchResults(`results-dev-half-${year}.json`).then((rows: ResultRow[]) => { devHalfCache[year] = rows; return rows; });
  }
  return devHalfInflight[year];
}
export function getCachedDevHalf(year: number): ResultRow[] { return devHalfCache[year] ?? []; }

const dev10kCache: Record<number, ResultRow[]> = {};
const dev10kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadDev10k(year: number): Promise<ResultRow[]> {
  if (dev10kCache[year]) return dev10kCache[year];
  if (!dev10kInflight[year]) {
    dev10kInflight[year] = fetchResults(`results-dev-10k-${year}.json`).then((rows: ResultRow[]) => { dev10kCache[year] = rows; return rows; });
  }
  return dev10kInflight[year];
}
export function getCachedDev10k(year: number): ResultRow[] { return dev10kCache[year] ?? []; }

const coastHalfCache: Record<number, ResultRow[]> = {};
const coastHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadCoastHalf(year: number): Promise<ResultRow[]> {
  if (coastHalfCache[year]) return coastHalfCache[year];
  if (!coastHalfInflight[year]) {
    coastHalfInflight[year] = fetchResults(`results-coast-half-${year}.json`).then((rows: ResultRow[]) => { coastHalfCache[year] = rows; return rows; });
  }
  return coastHalfInflight[year];
}
export function getCachedCoastHalf(year: number): ResultRow[] { return coastHalfCache[year] ?? []; }

const omahaHalfCache: Record<number, ResultRow[]> = {};
const omahaHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadOmahaHalf(year: number): Promise<ResultRow[]> {
  if (omahaHalfCache[year]) return omahaHalfCache[year];
  if (!omahaHalfInflight[year]) {
    omahaHalfInflight[year] = fetchResults(`results-omaha-half-${year}.json`).then((rows: ResultRow[]) => { omahaHalfCache[year] = rows; return rows; });
  }
  return omahaHalfInflight[year];
}
export function getCachedOmahaHalf(year: number): ResultRow[] { return omahaHalfCache[year] ?? []; }

const omaha10kCache: Record<number, ResultRow[]> = {};
const omaha10kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadOmaha10k(year: number): Promise<ResultRow[]> {
  if (omaha10kCache[year]) return omaha10kCache[year];
  if (!omaha10kInflight[year]) {
    omaha10kInflight[year] = fetchResults(`results-omaha-10k-${year}.json`).then((rows: ResultRow[]) => { omaha10kCache[year] = rows; return rows; });
  }
  return omaha10kInflight[year];
}
export function getCachedOmaha10k(year: number): ResultRow[] { return omaha10kCache[year] ?? []; }

const maraetaiHalfCache: Record<number, ResultRow[]> = {};
const maraetaiHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadMaraetaiHalf(year: number): Promise<ResultRow[]> {
  if (maraetaiHalfCache[year]) return maraetaiHalfCache[year];
  if (!maraetaiHalfInflight[year]) {
    maraetaiHalfInflight[year] = fetchResults(`results-maraetai-half-${year}.json`).then((rows: ResultRow[]) => { maraetaiHalfCache[year] = rows; return rows; });
  }
  return maraetaiHalfInflight[year];
}
export function getCachedMaraetaiHalf(year: number): ResultRow[] { return maraetaiHalfCache[year] ?? []; }

const maraetai10kCache: Record<number, ResultRow[]> = {};
const maraetai10kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadMaraetai10k(year: number): Promise<ResultRow[]> {
  if (maraetai10kCache[year]) return maraetai10kCache[year];
  if (!maraetai10kInflight[year]) {
    maraetai10kInflight[year] = fetchResults(`results-maraetai-10k-${year}.json`).then((rows: ResultRow[]) => { maraetai10kCache[year] = rows; return rows; });
  }
  return maraetai10kInflight[year];
}
export function getCachedMaraetai10k(year: number): ResultRow[] { return maraetai10kCache[year] ?? []; }

const kerikeriHalfCache: Record<number, ResultRow[]> = {};
const kerikeriHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadKerikeriHalf(year: number): Promise<ResultRow[]> {
  if (kerikeriHalfCache[year]) return kerikeriHalfCache[year];
  if (!kerikeriHalfInflight[year]) {
    kerikeriHalfInflight[year] = fetchResults(`results-kerikeri-half-${year}.json`).then((rows: ResultRow[]) => { kerikeriHalfCache[year] = rows; return rows; });
  }
  return kerikeriHalfInflight[year];
}
export function getCachedKerikeriHalf(year: number): ResultRow[] { return kerikeriHalfCache[year] ?? []; }

const wellingtonMarCache: Record<number, ResultRow[]> = {};
const wellingtonMarInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadWellingtonMar(year: number): Promise<ResultRow[]> {
  if (wellingtonMarCache[year]) return wellingtonMarCache[year];
  if (!wellingtonMarInflight[year]) {
    wellingtonMarInflight[year] = fetchResults(`results-wellington-mar-${year}.json`).then((rows: ResultRow[]) => { wellingtonMarCache[year] = rows; return rows; });
  }
  return wellingtonMarInflight[year];
}
export function getCachedWellingtonMar(year: number): ResultRow[] { return wellingtonMarCache[year] ?? []; }

const wellingtonHalfCache: Record<number, ResultRow[]> = {};
const wellingtonHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadWellingtonHalf(year: number): Promise<ResultRow[]> {
  if (wellingtonHalfCache[year]) return wellingtonHalfCache[year];
  if (!wellingtonHalfInflight[year]) {
    wellingtonHalfInflight[year] = fetchResults(`results-wellington-half-${year}.json`).then((rows: ResultRow[]) => { wellingtonHalfCache[year] = rows; return rows; });
  }
  return wellingtonHalfInflight[year];
}
export function getCachedWellingtonHalf(year: number): ResultRow[] { return wellingtonHalfCache[year] ?? []; }

const onehungaHalfCache: Record<number, ResultRow[]> = {};
const onehungaHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadOnehungaHalf(year: number): Promise<ResultRow[]> {
  if (onehungaHalfCache[year]) return onehungaHalfCache[year];
  if (!onehungaHalfInflight[year]) {
    onehungaHalfInflight[year] = fetchResults(`results-onehunga-half-${year}.json`).then((rows: ResultRow[]) => { onehungaHalfCache[year] = rows; return rows; });
  }
  return onehungaHalfInflight[year];
}
export function getCachedOnehungaHalf(year: number): ResultRow[] { return onehungaHalfCache[year] ?? []; }

const onehunga10kCache: Record<number, ResultRow[]> = {};
const onehunga10kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadOnehunga10k(year: number): Promise<ResultRow[]> {
  if (onehunga10kCache[year]) return onehunga10kCache[year];
  if (!onehunga10kInflight[year]) {
    onehunga10kInflight[year] = fetchResults(`results-onehunga-10k-${year}.json`).then((rows: ResultRow[]) => { onehunga10kCache[year] = rows; return rows; });
  }
  return onehunga10kInflight[year];
}
export function getCachedOnehunga10k(year: number): ResultRow[] { return onehunga10kCache[year] ?? []; }

const orewaHalfCache: Record<number, ResultRow[]> = {};
const orewaHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadOrewaHalf(year: number): Promise<ResultRow[]> {
  if (orewaHalfCache[year]) return orewaHalfCache[year];
  if (!orewaHalfInflight[year]) {
    orewaHalfInflight[year] = fetchResults(`results-orewa-half-${year}.json`).then((rows: ResultRow[]) => { orewaHalfCache[year] = rows; return rows; });
  }
  return orewaHalfInflight[year];
}
export function getCachedOrewaHalf(year: number): ResultRow[] { return orewaHalfCache[year] ?? []; }

const orewa10kCache: Record<number, ResultRow[]> = {};
const orewa10kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadOrewa10k(year: number): Promise<ResultRow[]> {
  if (orewa10kCache[year]) return orewa10kCache[year];
  if (!orewa10kInflight[year]) {
    orewa10kInflight[year] = fetchResults(`results-orewa-10k-${year}.json`).then((rows: ResultRow[]) => { orewa10kCache[year] = rows; return rows; });
  }
  return orewa10kInflight[year];
}
export function getCachedOrewa10k(year: number): ResultRow[] { return orewa10kCache[year] ?? []; }

const tamakiHalfCache: Record<number, ResultRow[]> = {};
const tamakiHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadTamakiHalf(year: number): Promise<ResultRow[]> {
  if (tamakiHalfCache[year]) return tamakiHalfCache[year];
  if (!tamakiHalfInflight[year]) {
    tamakiHalfInflight[year] = fetchResults(`results-tamaki-half-${year}.json`).then((rows: ResultRow[]) => { tamakiHalfCache[year] = rows; return rows; });
  }
  return tamakiHalfInflight[year];
}
export function getCachedTamakiHalf(year: number): ResultRow[] { return tamakiHalfCache[year] ?? []; }

const tamaki10kCache: Record<number, ResultRow[]> = {};
const tamaki10kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadTamaki10k(year: number): Promise<ResultRow[]> {
  if (tamaki10kCache[year]) return tamaki10kCache[year];
  if (!tamaki10kInflight[year]) {
    tamaki10kInflight[year] = fetchResults(`results-tamaki-10k-${year}.json`).then((rows: ResultRow[]) => { tamaki10kCache[year] = rows; return rows; });
  }
  return tamaki10kInflight[year];
}
export function getCachedTamaki10k(year: number): ResultRow[] { return tamaki10kCache[year] ?? []; }

const mtmHalfCache: Record<number, ResultRow[]> = {};
const mtmHalfInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadMtmHalf(year: number): Promise<ResultRow[]> {
  if (mtmHalfCache[year]) return mtmHalfCache[year];
  if (!mtmHalfInflight[year]) {
    mtmHalfInflight[year] = fetchResults(`results-mtm-half-${year}.json`).then((rows: ResultRow[]) => { mtmHalfCache[year] = rows; return rows; });
  }
  return mtmHalfInflight[year];
}
export function getCachedMtmHalf(year: number): ResultRow[] { return mtmHalfCache[year] ?? []; }

const mtm10kCache: Record<number, ResultRow[]> = {};
const mtm10kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadMtm10k(year: number): Promise<ResultRow[]> {
  if (mtm10kCache[year]) return mtm10kCache[year];
  if (!mtm10kInflight[year]) {
    mtm10kInflight[year] = fetchResults(`results-mtm-10k-${year}.json`).then((rows: ResultRow[]) => { mtm10kCache[year] = rows; return rows; });
  }
  return mtm10kInflight[year];
}
export function getCachedMtm10k(year: number): ResultRow[] { return mtm10kCache[year] ?? []; }

const mtm5kCache: Record<number, ResultRow[]> = {};
const mtm5kInflight: Record<number, Promise<ResultRow[]>> = {};
export async function loadMtm5k(year: number): Promise<ResultRow[]> {
  if (mtm5kCache[year]) return mtm5kCache[year];
  if (!mtm5kInflight[year]) {
    mtm5kInflight[year] = fetchResults(`results-mtm-5k-${year}.json`).then((rows: ResultRow[]) => { mtm5kCache[year] = rows; return rows; });
  }
  return mtm5kInflight[year];
}
export function getCachedMtm5k(year: number): ResultRow[] { return mtm5kCache[year] ?? []; }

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
