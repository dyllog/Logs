// Data-driven race metadata — faithful port of the 16 static race pages.
// Consumed by src/pages/RaceProfile.tsx via getRaceMeta(slug).

import type { YearStat } from './logsDataExt';
import {
  yearStats, halfStats, courseStats,
  rotoruaStats, rotoruaHalfStats,
} from './logsDataExt';
import {
  DISTANCE_OPTIONS, race,
  elevation as aucklandElevation,
  elevationAnnotations as aucklandAnnotations,
} from './logsData';
import { chcStats, chcHalfStats } from './chcData';
import { qtStats, qtHalfStats } from './qtData';
import { hbStats, hbHalfStats } from './hbData';
import { wfHalfStats, wf10kStats } from './waterfrontData';
import { devHalfStats, dev10kStats } from './devonportData';
import { coastStats } from './coatesvilleData';
import { omahaHalfStats, omaha10kStats } from './omahaData';
import { maraetaiHalfStats, maraetai10kStats } from './maraetaiData';
import { kerikeriStats } from './kerikeriData';
import { wellingtonMarStats, wellingtonHalfStats } from './wellingtonData';
import { onehungaHalfStats, onehunga10kStats } from './onehungaData';
import { orewaHalfStats, orewa10kStats } from './orewaData';
import { tamakiHalfStats, tamaki10kStats } from './tamakiData';
import { mtmHalfStats, mtm10kStats, mtm5kStats } from './mtmData';
import { whanganuiMarStats, whanganuiHalfStats, whanganuiQuarterStats, whanganui5kStats } from './whanganuiData';
import { saintClairHalfStats, saintClair12kStats } from './saintClairData';
import { taupoMarStats, taupoHalfStats, taupo10kStats, taupo5kStats } from './taupoData';
import { huntlyHalfStats } from './huntlyData';
import { hamiltonHalfStats, hamilton10kStats, hamilton5kStats } from './hamiltonData';
import { kirikiriroaMarStats, kirikiriroaHalfStats } from './kirikiriroaData';
import { bullerMarStats, bullerHalfStats, buller10kStats } from './bullerData';
import { cambridgeHalfStats, cambridge10kStats, cambridge5kStats, cambridgeQuarterStats } from './cambridgeData';
import { southIslandHalfStats } from './southIslandData';
import { nelsonHalfStats, nelson10kStats } from './nelsonData';
import { kaikouraHalfStats } from './kaikouraData';
import { dunedinMarStats, dunedinHalfStats, dunedin10kStats } from './dunedinData';
import { northShoreMarStats, northShoreHalfStats, northShoreQuarterStats, northShore10kStats, northShore5kStats } from './northShoreData';

export type RaceResultsId =
  | 'auckland' | 'rotorua' | 'rotorua-half' | 'chc' | 'chc-half' | 'hb' | 'hb-half'
  | 'qt' | 'qt-half' | 'wf-half' | 'wf-10k' | 'dev-half' | 'dev-10k' | 'coast-half'
  | 'omaha-half' | 'omaha-10k' | 'maraetai-half' | 'maraetai-10k' | 'kerikeri-half'
  | 'wellington-mar' | 'wellington-half' | 'onehunga-half' | 'onehunga-10k'
  | 'orewa-half' | 'orewa-10k' | 'tamaki-half' | 'tamaki-10k'
  | 'mtm-half' | 'mtm-10k' | 'mtm-5k'
  | 'whanganui-mar' | 'whanganui-half' | 'whanganui-quarter' | 'whanganui-5k'
  | 'saintclair-half' | 'saintclair-12k'
  | 'taupo-mar' | 'taupo-half' | 'taupo-10k' | 'taupo-5k'
  | 'huntly-half'
  | 'hamilton-half' | 'hamilton-10k' | 'hamilton-5k'
  | 'kirikiriroa-mar' | 'kirikiriroa-half'
  | 'buller-mar' | 'buller-half' | 'buller-10k'
  | 'cambridge-half' | 'cambridge-10k' | 'cambridge-5k' | 'cambridge-quarter'
  | 'southisland-half'
  | 'nelson-half' | 'nelson-10k'
  | 'northshore-mar' | 'northshore-half' | 'northshore-quarter' | 'northshore-10k' | 'northshore-5k'
  | 'kaikoura-half'
  | 'dunedin-mar' | 'dunedin-half' | 'dunedin-10k';

export interface RaceRecord {
  time: string;
  holder: string;
  nationality: string;
  club: string;
  year: number;
  previous?: string;
}

export interface RaceDistance {
  key: string;
  raceId: RaceResultsId;
  /** URL ?dist= value that selects this distance (Auckland + full-marathon pages). */
  matchDist?: string;
  /** URL ?race= value that selects this distance. */
  matchRace?: string;
  /** Pill label, RaceResultsBlock dist, and every "· {distLabel}" header. */
  distLabel: string;
  /** Heading noun in "{profileLong} course profile". */
  profileLong: string;
  stats: YearStat[];
  /** Averages + full record card only render when hasData !== false. */
  hasData?: boolean;
  /**
   * Indicative elevation trace. OPTIONAL, and absent is a valid state rather
   * than a gap to fill: these traces are hand-estimated from known route
   * characteristics, not surveyed, so authoring one for a race nobody has
   * ridden would be inventing data. RaceProfile omits the course-profile chart
   * and the climb/descent/net figures when it is missing, and still renders
   * surface and character. Existing estimated traces keep their caveat.
   */
  elevation?: [number, number][];
  annotations?: { km: number; label: string }[];
  climb?: string;
  descent?: string;
  net?: string;
  netSub?: string;
  /** Overrides meta.overviewRight for this distance (Auckland). */
  overviewRight?: string;
  /** Overrides meta.courseField for this distance (Devonport, Mount Maunganui). */
  courseField?: string;
  /** Overrides meta.secondaryBody for this distance. */
  secondaryBody?: string;
  /** Italic revision note under the sidebar (Auckland 42.2 km only). */
  note?: string;
  recordM?: RaceRecord;
  recordW?: RaceRecord;
}

export interface RaceMeta {
  slug: string;
  eyebrow: string;
  title: string;
  /**
   * One-line italic standfirst under the race page title. Optional: the page
   * falls back to the first sentence of a 'Character' secondaryBody.
   */
  epithet?: string;
  /** Defaults to 'clamp(36px,5vw,64px)'. */
  titleClamp?: string;
  location: string;
  /** Defaults to 'Course'. */
  courseFieldLabel?: string;
  /**
   * The following are all OPTIONAL, and each omits its own row when absent.
   *
   * They were required, which meant registering a new family demanded four
   * separate pieces of course prose — courseField, overviewRight, surface and
   * secondaryBody — before the page would typecheck. In practice a newly
   * ingested race has one short factual description available, and requiring
   * four invites three of them to be invented. Supply what is known; the page
   * renders the rest away.
   */
  courseField?: string;
  nextEdition?: string;
  entryUrl?: string;
  /** Defaults to the entry URL with its scheme stripped. */
  entryText?: string;
  overviewRight?: string;
  surface?: string;
  /** 'Certification' (Auckland) or 'Character' (all others, and the default). */
  secondaryLabel?: string;
  secondaryBody: string;
  averagesNote?: string;
  decorativePills?: string[];
  distances: RaceDistance[];
}

// ── Auckland (built from the shared DISTANCE_OPTIONS source) ──────────────
const aucklandStatsFor = (id: string): YearStat[] =>
  id === '42' ? yearStats : id === '21' ? halfStats : [];

const aucklandDistances: RaceDistance[] = DISTANCE_OPTIONS.map((d) => {
  const hasData = d.id === '42' || d.id === '21';
  return {
    key: `auckland-${d.id}`,
    raceId: 'auckland' as const,
    matchDist: d.id,
    matchRace: d.id === '21' ? 'auckland-half' : undefined,
    distLabel: d.label,
    profileLong: d.long,
    stats: aucklandStatsFor(d.id),
    hasData,
    elevation: d.id === '42' ? aucklandElevation : aucklandElevation.filter((p) => p[0] <= d.km),
    annotations: aucklandAnnotations.filter((a) => a.km <= d.km),
    climb: `${d.climb} m`,
    descent: `${d.descent} m`,
    net: `+${d.net} m`,
    netSub: 'finish vs start',
    overviewRight: d.courseNote,
    note: d.id === '42' ? race.courseNote : undefined,
    recordM: hasData ? d.recordM : undefined,
    recordW: hasData ? d.recordW : undefined,
  };
});

// ── Elevation profiles ────────────────────────────────────────────────────
const rotoruaElevation: [number, number][] = [
  [0,280],[1,281],[2,282],[3,282],[4,282],[5,283],[6,283],[7,282],
  [8,281],[9,280],[10,279],[11,279],[12,278],[13,279],[14,280],[15,281],
  [16,282],[17,282],[18,281],[19,280],[20,280],[21,279],[22,278],[23,278],
  [24,278],[25,279],[26,280],[27,281],[28,281],[29,280],[30,279],[31,279],
  [32,280],[33,281],[34,282],[35,282],[36,281],[37,281],[38,280],[39,280],
  [40,280],[41,280],[42.2,280],
];
const rotoruaAnnotations = [
  { km: 0, label: 'Rotorua CBD' },
  { km: 10, label: 'Sulphur Point' },
  { km: 21.1, label: 'Halfway' },
  { km: 35, label: 'Ohinemutu' },
  { km: 42.2, label: 'Finish · Memorial Park' },
];

const chcElevation: [number, number][] = [
  [0,15],[1,15],[2,16],[3,16],[4,15],[5,15],[6,14],[7,14],
  [8,15],[9,15],[10,15],[11,16],[12,16],[13,15],[14,15],[15,15],
  [16,14],[17,14],[18,15],[19,15],[20,15],[21.1,15],
];
const chcAnnotations = [
  { km: 0, label: 'Hagley Park' },
  { km: 10, label: 'Ferrymead' },
  { km: 21.1, label: 'Finish' },
];
const chcElevationFull: [number, number][] = [
  [0,15],[1,15],[2,16],[3,16],[4,15],[5,15],[6,14],[7,14],
  [8,15],[9,15],[10,15],[11,16],[12,16],[13,15],[14,15],[15,15],
  [16,14],[17,14],[18,15],[19,15],[20,15],[21,15],[22,15],[23,16],
  [24,16],[25,15],[26,14],[27,14],[28,15],[29,15],[30,15],[31,16],
  [32,16],[33,15],[34,15],[35,14],[36,14],[37,15],[38,15],[39,15],
  [40,15],[41,15],[42.2,15],
];
const chcAnnotationsFull = [
  { km: 0, label: 'Hagley Park' },
  { km: 10, label: 'Ferrymead' },
  { km: 21.1, label: 'Halfway' },
  { km: 35, label: 'Return' },
  { km: 42.2, label: 'Finish' },
];

const qtElevationFull: [number, number][] = [
  [0,310],[1,315],[2,320],[3,328],[4,332],[5,328],[6,322],[7,318],
  [8,315],[9,318],[10,325],[11,335],[12,348],[13,360],[14,370],[15,375],
  [16,378],[17,375],[18,368],[19,358],[20,345],[21,335],[21.1,332],
  [22,325],[23,318],[24,312],[25,310],[26,312],[27,315],[28,318],
  [29,322],[30,328],[31,335],[32,345],[33,358],[34,368],[35,375],
  [36,378],[37,372],[38,362],[39,348],[40,335],[41,320],[42.2,310],
];
const qtAnnotationsFull = [
  { km: 0, label: 'Queenstown' },
  { km: 10, label: 'Arrowtown' },
  { km: 21.1, label: 'Halfway' },
  { km: 35, label: 'Arrow Rd' },
  { km: 42.2, label: 'Finish' },
];
const qtElevationHalf: [number, number][] = [
  [0,310],[1,315],[2,320],[3,328],[4,332],[5,328],[6,322],[7,318],
  [8,315],[9,318],[10,325],[11,335],[12,348],[13,360],[14,370],[15,375],
  [16,378],[17,375],[18,368],[19,358],[20,345],[21,335],[21.1,332],
];
const qtAnnotationsHalf = [
  { km: 0, label: 'Queenstown' },
  { km: 10, label: 'Arrowtown' },
  { km: 21.1, label: 'Finish' },
];

const hbElevationFull: [number, number][] = [
  [0,12],[1,12],[2,13],[3,14],[4,15],[5,15],[6,14],[7,13],
  [8,12],[9,12],[10,13],[11,15],[12,18],[13,20],[14,22],[15,24],
  [16,26],[17,28],[18,28],[19,26],[20,24],[21,22],[21.1,20],
  [22,18],[23,16],[24,14],[25,12],[26,12],[27,13],[28,14],
  [29,15],[30,16],[31,18],[32,20],[33,22],[34,22],[35,20],
  [36,18],[37,16],[38,14],[39,13],[40,12],[41,12],[42.2,12],
];
const hbAnnotationsFull = [
  { km: 0, label: 'Napier' },
  { km: 14, label: 'Havelock North' },
  { km: 21.1, label: 'Halfway' },
  { km: 35, label: 'Return' },
  { km: 42.2, label: 'Finish' },
];
const hbElevationHalf: [number, number][] = [
  [0,12],[1,12],[2,13],[3,14],[4,15],[5,15],[6,14],[7,13],
  [8,12],[9,12],[10,13],[11,15],[12,18],[13,20],[14,22],[15,24],
  [16,26],[17,28],[18,28],[19,26],[20,24],[21,22],[21.1,20],
];
const hbAnnotationsHalf = [
  { km: 0, label: 'Napier' },
  { km: 14, label: 'Havelock North' },
  { km: 21.1, label: 'Finish' },
];

const wfHalfElevation: [number, number][] = [
  [0,3],[1,3],[2,4],[3,4],[4,3],[5,3],[6,4],[7,4],
  [8,3],[9,3],[10,4],[10.55,4],
  [11,4],[12,3],[13,3],[14,4],[15,4],[16,3],[17,3],[18,4],[19,4],[20,3],[21,3],[21.1,3],
];
const wfHalfAnnotations = [
  { km: 0, label: 'Start' },
  { km: 10.55, label: 'Turnaround' },
  { km: 21.1, label: 'Finish' },
];
const wf10kElevation: [number, number][] = [
  [0,3],[1,3],[2,4],[3,4],[4,3],[5,3],
  [6,4],[7,3],[8,3],[9,4],[10,3],
];
const wf10kAnnotations = [
  { km: 0, label: 'Start' },
  { km: 5, label: 'Turnaround' },
  { km: 10, label: 'Finish' },
];

const devHalfElevation: [number, number][] = [
  [0,5],[1,8],[2,10],[3,10],[3.7,8],
  [4.5,8],[5,10],[6,15],[6.5,40],[7.5,87],[8,55],[8.5,8],
  [9,5],[9.3,5],[10,5],
  [11,8],[12,10],[13,10],[13.7,8],
  [14.5,8],[15,10],[16,15],[16.5,40],[17.5,87],[18,55],[18.5,8],
  [19,5],[19.3,5],[20,5],
  [20.5,5],[21.1,5],
];
const devHalfAnnotations = [
  { km: 0, label: 'Start' },
  { km: 3.7, label: 'Narrow Neck' },
  { km: 7.5, label: 'North Head' },
  { km: 13.7, label: 'Narrow Neck' },
  { km: 17.5, label: 'North Head' },
  { km: 21.1, label: 'Finish' },
];
const dev10kElevation: [number, number][] = [
  [0,5],[1,8],[2,10],[3,10],[3.7,8],
  [4.5,8],[5,10],[6,15],[6.5,40],[7.5,87],[8,55],[8.5,8],
  [9,5],[9.3,5],[10,5],
];
const dev10kAnnotations = [
  { km: 0, label: 'Start' },
  { km: 3.7, label: 'Narrow Neck' },
  { km: 7.5, label: 'North Head' },
  { km: 10, label: 'Finish' },
];

const coastElevation: [number, number][] = [
  [0,25],[1,55],[2,90],[3,70],[4,45],
  [5,75],[6,110],[7,135],[8,115],[9,80],
  [10,50],[11,65],[12,95],[13,120],[14,95],
  [15,70],[16,85],[17,60],[18,45],[19,35],
  [20,28],[21,25],[21.1,25],
];
const coastAnnotations = [
  { km: 0, label: 'Start' },
  { km: 7, label: 'Highest point' },
  { km: 21.1, label: 'Finish' },
];

const omahaHalfElevation: [number, number][] = [
  [0,3],[1,4],[2,5],[3,6],[4,5],[5,4],
  [6,5],[7,6],[8,7],[9,6],[10,5],
  [11,4],[12,5],[13,6],[14,5],[15,4],
  [16,5],[17,6],[18,5],[19,4],[20,3],
  [21,3],[21.1,3],
];
const omahaHalfAnnotations = [
  { km: 0, label: 'Start' },
  { km: 10.5, label: 'Turnaround' },
  { km: 21.1, label: 'Finish' },
];
const omaha10kElevation: [number, number][] = [
  [0,3],[1,4],[2,5],[3,6],[4,5],[5,4],
  [6,5],[7,6],[8,5],[9,4],[10,3],
];
const omaha10kAnnotations = [
  { km: 0, label: 'Start' },
  { km: 5, label: 'Turnaround' },
  { km: 10, label: 'Finish' },
];

const maraetaiHalfElevation: [number, number][] = [
  [0,5],[1,6],[2,7],[3,8],[4,7],[5,6],
  [6,7],[7,8],[8,9],[9,8],[10,7],
  [10.55,7],[11,8],[12,9],[13,8],[14,7],
  [15,6],[16,7],[17,8],[18,7],[19,6],
  [20,5],[21,5],[21.1,5],
];
const maraetaiHalfAnnotations = [
  { km: 0, label: 'Start' },
  { km: 10.5, label: 'Turnaround' },
  { km: 21.1, label: 'Finish' },
];
const maraetai10kElevation: [number, number][] = [
  [0,5],[1,6],[2,7],[3,8],[4,7],[5,6],
  [6,7],[7,8],[8,7],[9,6],[10,5],
];
const maraetai10kAnnotations = [
  { km: 0, label: 'Start' },
  { km: 5, label: 'Turnaround' },
  { km: 10, label: 'Finish' },
];

const kerikeriElevation: [number, number][] = [
  [0,10],[1,30],[2,65],[3,95],[4,80],
  [5,55],[6,40],[7,60],[8,85],[9,110],
  [10,90],[11,65],[12,45],[13,70],[14,95],
  [15,75],[16,50],[17,35],[18,20],[19,15],
  [20,10],[21,10],[21.1,10],
];
const kerikeriAnnotations = [
  { km: 0, label: 'Start' },
  { km: 9, label: 'Highest point' },
  { km: 21.1, label: 'Finish' },
];

const wellingtonElevationFull: [number, number][] = [
  [0,5],[1,6],[2,7],[3,8],[4,9],[5,10],[6,10],[7,9],[8,8],
  [9,7],[10,6],[11,5],[12,6],[13,7],[14,8],[15,9],[16,10],
  [17,11],[18,12],[19,11],[20,10],[21,9],[21.1,9],
  [22,8],[23,7],[24,6],[25,5],[26,6],[27,7],[28,8],
  [29,9],[30,10],[31,11],[32,12],[33,11],[34,10],[35,9],
  [36,8],[37,7],[38,6],[39,5],[40,5],[41,5],[42.2,5],
];
const wellingtonAnnotationsFull = [
  { km: 0, label: 'Start · Westpac Stadium' },
  { km: 21.1, label: 'Halfway · Oriental Bay' },
  { km: 42.2, label: 'Finish · Queens Wharf' },
];
const wellingtonElevationHalf: [number, number][] = [
  [0,5],[1,6],[2,7],[3,8],[4,9],[5,10],[6,10],[7,9],[8,8],
  [9,7],[10,6],[11,5],[12,6],[13,7],[14,8],[15,9],[16,10],
  [17,11],[18,12],[19,11],[20,10],[21,9],[21.1,9],
];
const wellingtonAnnotationsHalf = [
  { km: 0, label: 'Start' },
  { km: 10, label: 'Oriental Bay' },
  { km: 21.1, label: 'Finish' },
];

const onehungaHalfElevation: [number, number][] = [
  [0,4],[1,5],[2,6],[3,5],[4,4],[5,5],
  [6,4],[7,5],[8,6],[9,5],[10,4],
  [10.55,4],[11,5],[12,6],[13,5],[14,4],
  [15,5],[16,4],[17,5],[18,6],[19,5],
  [20,4],[21,4],[21.1,4],
];
const onehungaHalfAnnotations = [
  { km: 0, label: 'Start' },
  { km: 10.5, label: 'Turnaround' },
  { km: 21.1, label: 'Finish' },
];
const onehunga10kElevation: [number, number][] = [
  [0,4],[1,5],[2,6],[3,5],[4,4],
  [5,4],[6,5],[7,4],[8,5],[9,4],[10,4],
];
const onehunga10kAnnotations = [
  { km: 0, label: 'Start' },
  { km: 5, label: 'Turnaround' },
  { km: 10, label: 'Finish' },
];

const orewaHalfElevation: [number, number][] = [
  [0,3],[1,4],[2,5],[3,4],[4,3],[5,4],
  [6,3],[7,4],[8,5],[9,4],[10,3],
  [10.55,3],[11,4],[12,5],[13,4],[14,3],
  [15,4],[16,3],[17,4],[18,5],[19,4],
  [20,3],[21,3],[21.1,3],
];
const orewaHalfAnnotations = [
  { km: 0, label: 'Start' },
  { km: 10.5, label: 'Turnaround' },
  { km: 21.1, label: 'Finish' },
];
const orewa10kElevation: [number, number][] = [
  [0,3],[1,4],[2,5],[3,4],[4,3],
  [5,3],[6,4],[7,3],[8,4],[9,3],[10,3],
];
const orewa10kAnnotations = [
  { km: 0, label: 'Start' },
  { km: 5, label: 'Turnaround' },
  { km: 10, label: 'Finish' },
];

const tamakiHalfElevation: [number, number][] = [
  [0,3],[1,4],[2,5],[3,4],[4,3],[5,4],
  [6,5],[7,4],[8,3],[9,4],[10,3],
  [10.55,3],[11,4],[12,5],[13,4],[14,3],
  [15,4],[16,5],[17,4],[18,3],[19,4],
  [20,3],[21,3],[21.1,3],
];
const tamakiHalfAnnotations = [
  { km: 0, label: 'Start' },
  { km: 10.5, label: 'Turnaround' },
  { km: 21.1, label: 'Finish' },
];
const tamaki10kElevation: [number, number][] = [
  [0,3],[1,4],[2,5],[3,4],[4,3],
  [5,3],[6,4],[7,5],[8,4],[9,3],[10,3],
];
const tamaki10kAnnotations = [
  { km: 0, label: 'Start' },
  { km: 5, label: 'Turnaround' },
  { km: 10, label: 'Finish' },
];

const mtmHalfElevation: [number, number][] = [
  [0,2],[1,3],[2,4],[3,5],[3.5,8],[4,12],[4.5,10],
  [5,6],[6,4],[7,3],[8,3],[9,4],[10,5],
  [11,6],[11.5,10],[12,14],[12.5,10],[13,6],
  [14,4],[15,3],[16,3],[17,4],[18,5],[19,4],[20,3],[21,2],[21.1,2],
];
const mtmHalfAnnotations = [
  { km: 0, label: 'Start — Marine Parade' },
  { km: 4, label: 'Mauao base loop' },
  { km: 12, label: 'Mauao base loop' },
  { km: 21.1, label: 'Finish — Marine Parade' },
];
const mtm10kElevation: [number, number][] = [
  [0,2],[1,3],[2,4],[3,5],[3.5,8],[4,12],[4.5,10],
  [5,6],[6,4],[7,3],[8,4],[9,5],[10,2],
];
const mtm10kAnnotations = [
  { km: 0, label: 'Start — Marine Parade' },
  { km: 4, label: 'Mauao base loop' },
  { km: 10, label: 'Finish' },
];
const mtm5kElevation: [number, number][] = [
  [0,2],[1,3],[2,4],[3,5],[3.5,8],[4,12],[4.5,10],[5,4],
];
const mtm5kAnnotations = [
  { km: 0, label: 'Start' },
  { km: 4, label: 'Mauao base' },
  { km: 5, label: 'Finish' },
];

// ── Race registry ─────────────────────────────────────────────────────────
export const RACE_META: RaceMeta[] = [
  {
    slug: 'auckland-marathon',
    eyebrow: `${race.surface} · Established ${race.established} · ${race.editions} editions`,
    title: 'Auckland Marathon',
    epithet: "New Zealand's largest field marathon — Devonport to Victoria Park, across the Harbour Bridge.",
    location: race.location,
    courseFieldLabel: 'Distances',
    courseField: race.distances.join(' · '),
    nextEdition: race.nextDate,
    entryUrl: 'https://www.aucklandmarathon.co.nz',
    entryText: 'aucklandmarathon.co.nz',
    overviewRight: DISTANCE_OPTIONS[0].courseNote,
    surface: courseStats.surface,
    secondaryLabel: 'Certification',
    secondaryBody: courseStats.certified,
    averagesNote: 'Computed from every finish on record. 2020·21 editions cancelled.',
    distances: aucklandDistances,
  },
  {
    slug: 'rotorua-marathon',
    eyebrow: 'Road · Established 1967 · Lake Rotorua loop',
    title: 'Rotorua Marathon',
    location: 'Rotorua, Bay of Plenty',
    courseField: 'Lake Rotorua loop',
    nextEdition: '1 May 2027',
    entryUrl: 'https://www.rotoruamarathon.co.nz',
    entryText: 'rotoruamarathon.co.nz',
    overviewRight: 'Full loop of Lake Rotorua · sealed road · geothermal terrain',
    surface: 'Sealed road · flat to gently rolling',
    secondaryLabel: 'Character',
    secondaryBody: "One of NZ's oldest road marathons. The lake loop is renowned for its consistently flat profile, geothermal scenery, and reliable fast times. Altitude ~280 m asl.",
    averagesNote: 'Computed from every finish on record. 2014 includes walkers category.',
    decorativePills: ['10 km'],
    distances: [
      {
        key: 'rotorua-42', raceId: 'rotorua', matchDist: '42', distLabel: '42.2 km', profileLong: 'Marathon',
        stats: rotoruaStats, elevation: rotoruaElevation, annotations: rotoruaAnnotations,
        climb: '~55 m', descent: '~55 m', net: '0 m', netSub: 'loop course',
        recordM: { time: '2:19:32', holder: 'Daniel Balchin', nationality: '—', club: '—', year: 2026, previous: '2:21:49 — Malcolm Hicks (NZL) 2023' },
        recordW: { time: '2:43:44', holder: 'Bara Styblova', nationality: '—', club: '—', year: 2026, previous: '2:45:58 — Sally Gibbs (NZL) 2014' },
      },
      {
        key: 'rotorua-21', raceId: 'rotorua-half', matchDist: '21', matchRace: 'rotorua-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: rotoruaHalfStats, elevation: rotoruaElevation, annotations: rotoruaAnnotations,
        climb: '~55 m', descent: '~55 m', net: '0 m', netSub: 'loop course',
        recordM: { time: '1:06:07', holder: 'Michael Voss', nationality: 'NZL', club: '—', year: 2016 },
        recordW: { time: '1:15:34', holder: 'Lisa Robertson', nationality: 'NZL', club: '—', year: 2015 },
      },
    ],
  },
  {
    slug: 'christchurch-marathon',
    eyebrow: 'Road · Canterbury · Hagley Park loop',
    title: 'Christchurch Marathon',
    location: 'Christchurch, Canterbury',
    courseField: 'Hagley Park river loop',
    nextEdition: '18 Apr 2027',
    entryUrl: 'https://www.christchurchmarathon.co.nz',
    entryText: 'christchurchmarathon.co.nz',
    overviewRight: 'Flat sealed road · Avon River corridor · central Christchurch',
    surface: 'Sealed road · flat to negligible gradient',
    secondaryLabel: 'Character',
    secondaryBody: "Canterbury's premier road marathon. One of NZ's flattest courses, following the Avon River through central Christchurch and Hagley Park. Altitude ~15 m asl.",
    distances: [
      {
        key: 'chc-42', raceId: 'chc', matchDist: '42', distLabel: '42.2 km', profileLong: 'Marathon',
        stats: chcStats, elevation: chcElevationFull, annotations: chcAnnotationsFull,
        climb: '~30 m', descent: '~30 m', net: '0 m', netSub: 'loop course',
        recordM: { time: '2:16:28', holder: 'Samuel Wreford', nationality: 'NZL', club: '—', year: 2014, previous: '2:17:30 — Samuel Wreford (NZL) 2012' },
        recordW: { time: '2:38:14', holder: 'Becky Aitkenhead', nationality: 'NZL', club: '—', year: 2026, previous: '2:39:17 — Alice Mason (NZL) 2019' },
      },
      {
        key: 'chc-21', raceId: 'chc-half', matchDist: '21', matchRace: 'chc-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: chcHalfStats, elevation: chcElevation, annotations: chcAnnotations,
        climb: '~30 m', descent: '~30 m', net: '0 m', netSub: 'loop course',
        recordM: { time: '1:03:15', holder: 'Toby Gualter', nationality: 'NZL', club: '—', year: 2026, previous: '1:03:30 — Toby Gualter (NZL) 2025' },
        recordW: { time: '1:12:28', holder: 'Lisa Weightman', nationality: 'AUS', club: '—', year: 2009, previous: '1:13:08 — Kate Smyth (AUS) 2007' },
      },
    ],
  },
  {
    slug: 'queenstown-marathon',
    eyebrow: 'Road · Otago · Queenstown–Arrowtown',
    title: 'Queenstown Marathon',
    location: 'Queenstown, Otago',
    courseField: 'Lakefront to Arrowtown',
    nextEdition: '13 Nov 2027',
    entryUrl: 'https://www.queenstownmarathon.co.nz',
    entryText: 'queenstownmarathon.co.nz',
    overviewRight: 'Sealed road & trail · Queenstown lakefront and Arrowtown river loop',
    surface: 'Mixed sealed road and gravel trail · moderate undulation',
    secondaryLabel: 'Character',
    secondaryBody: "One of NZ's most scenic marathons. The course follows the Queenstown lakefront before climbing through vineyards and pine forest to Arrowtown, returning along the Arrow River. Altitude ~310–380 m asl.",
    distances: [
      {
        key: 'qt-42', raceId: 'qt', matchDist: '42', distLabel: '42.2 km', profileLong: 'Marathon',
        stats: qtStats, elevation: qtElevationFull, annotations: qtAnnotationsFull,
        climb: '~370 m', descent: '~370 m', net: '0 m', netSub: 'loop course',
        recordM: { time: '2:25:02', holder: 'Jack Moody', nationality: 'NZL', club: '—', year: 2025, previous: '2:26:30 — Daniel Jones (NZL) 2022' },
        recordW: { time: '2:48:31', holder: 'Bara Styblova', nationality: 'CZE', club: '—', year: 2025, previous: '2:49:50 — Hannah Oldroyd (GBR) 2023' },
      },
      {
        key: 'qt-21', raceId: 'qt-half', matchDist: '21', matchRace: 'qt-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: qtHalfStats, elevation: qtElevationHalf, annotations: qtAnnotationsHalf,
        climb: '~370 m', descent: '~370 m', net: '0 m', netSub: 'loop course',
        recordM: { time: '1:06:11', holder: 'Oli Chignell', nationality: 'NZL', club: '—', year: 2026, previous: '1:06:29 — Taonga Mbambo (NZL) 2024' },
        // Official time (the "Run" time the 2023 places follow, step 6c); 1:16:47 is her gun time. Previous: fastest earlier woman on file.
        recordW: { time: '1:16:09', holder: 'Rebekah Greene', nationality: 'NZL', club: '—', year: 2023, previous: '1:19:28 — Josie Wilcox (NZL) 2017' },
      },
    ],
  },
  {
    slug: 'hawkes-bay-marathon',
    eyebrow: "Road · Hawke's Bay · Napier–Havelock North",
    title: "Hawke's Bay Marathon",
    location: "Napier, Hawke's Bay",
    courseField: 'Napier to Havelock North',
    nextEdition: '15 May 2027',
    entryUrl: 'https://www.hawkesbaymarathon.co.nz',
    entryText: 'hawkesbaymarathon.co.nz',
    overviewRight: "Sealed road · Hawke's Bay wine and orchard country",
    surface: 'Sealed road · flat to gently rolling',
    secondaryLabel: 'Character',
    secondaryBody: "A fast, flat course through Hawke's Bay's famous wine and orchard country. Routes pass through Napier and Havelock North, with vineyard views and reliable spring weather. Altitude ~10–30 m asl.",
    distances: [
      {
        key: 'hb-42', raceId: 'hb', matchDist: '42', distLabel: '42.2 km', profileLong: 'Marathon',
        stats: hbStats, elevation: hbElevationFull, annotations: hbAnnotationsFull,
        climb: '~180 m', descent: '~180 m', net: '0 m', netSub: 'loop course',
        // Organiser's published records (Dec 2026).
        recordM: { time: '2:19:52', holder: 'Michael Voss', nationality: 'NZL', club: '—', year: 2026, previous: '2:24:02 — Michael Voss (NZL) 2022' },
        recordW: { time: '2:45:44', holder: 'Alice Mason', nationality: 'NZL', club: '—', year: 2026, previous: '2:46:47 — Ingrid Cree (NZL) 2024' },
      },
      {
        key: 'hb-21', raceId: 'hb-half', matchDist: '21', matchRace: 'hb-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: hbHalfStats, elevation: hbElevationHalf, annotations: hbAnnotationsHalf,
        climb: '~180 m', descent: '~180 m', net: '0 m', netSub: 'loop course',
        recordM: { time: '1:05:34', holder: 'Cameron Graves', nationality: 'NZL', club: '—', year: 2025, previous: '1:06:23 — Cameron Graves (NZL) 2024' },
        // The organiser's course-records page (seen 11 Dec 2026) lists Camille
        // French 2023 as 1:12:03. The 2023 results publish 1:14:43, and 1:12:03
        // is the third man's time in the same race, so the page looks wrong.
        // Kept at the published result until the organiser confirms.
        recordW: { time: '1:14:43', holder: 'Camille French', nationality: 'NZL', club: '—', year: 2023, previous: '1:17:27 — Anneke Arlidge (NZL) 2025' },
      },
    ],
  },
  {
    slug: 'waterfront-half-marathon',
    eyebrow: 'Road · Auckland · Waterfront',
    title: 'Waterfront Half Marathon',
    location: 'Auckland',
    courseField: 'Waterfront out-and-back',
    nextEdition: '11 Apr 2027',
    entryUrl: 'https://waterfront.werun.nz/',
    entryText: 'waterfront.werun.nz',
    overviewRight: 'Sealed road · Auckland waterfront & harbour',
    surface: 'Sealed road · flat waterfront promenade',
    secondaryLabel: 'Character',
    secondaryBody: "A fast, flat out-and-back course along Auckland's iconic harbour waterfront. One of New Zealand's fastest half marathon courses, run at sea level with the city skyline as a backdrop.",
    distances: [
      {
        key: 'wf-half', raceId: 'wf-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: wfHalfStats, elevation: wfHalfElevation, annotations: wfHalfAnnotations,
        climb: '~30 m', descent: '~30 m', net: '0 m', netSub: 'out-and-back',
        secondaryBody: "A fast, flat out-and-back course along Auckland's iconic harbour waterfront. One of New Zealand's fastest half marathon courses, run at sea level with the city skyline as a backdrop.",
        recordM: { time: '1:06:56', holder: 'Malcolm Hicks', nationality: 'NZL', club: '—', year: 2023, previous: '1:07:34 — Michael Voss (NZL) 2019' },
        recordW: { time: '1:14:37', holder: "Lydia O'Donnell", nationality: 'NZL', club: '—', year: 2019 },
      },
      {
        key: 'wf-10k', raceId: 'wf-10k', matchRace: 'wf-10k', distLabel: '10 km', profileLong: '10 km',
        stats: wf10kStats, elevation: wf10kElevation, annotations: wf10kAnnotations,
        climb: '~15 m', descent: '~15 m', net: '0 m', netSub: 'out-and-back',
        secondaryBody: "A fast, flat out-and-back 10 km course along Auckland's iconic harbour waterfront. Run at sea level with views of the harbour and city skyline.",
        recordM: { time: '32:32', holder: 'Matthew Arnold', nationality: 'NZL', club: '—', year: 2024 },
        recordW: { time: '35:49', holder: 'Katrina Andrew', nationality: 'NZL', club: '—', year: 2025 },
      },
    ],
  },
  {
    slug: 'devonport-half-marathon',
    eyebrow: 'Road · Auckland · Devonport',
    title: 'Devonport Half Marathon',
    location: 'Devonport, Auckland',
    courseField: '2-lap loop',
    nextEdition: '2027',
    entryUrl: 'https://devonport.werun.nz/',
    entryText: 'devonport.werun.nz',
    overviewRight: 'Mixed · road, trail & seawall · Devonport peninsula',
    surface: 'Mixed · sealed road, trail path, shell seawall',
    secondaryLabel: 'Character',
    secondaryBody: 'Two laps of the Devonport peninsula loop, finishing with a short out-and-back. The course climbs North Head twice, rewarding runners with panoramic views of Rangitoto Island and the Auckland city skyline. One of the most scenic — and most challenging — half marathons in Auckland.',
    distances: [
      {
        key: 'dev-half', raceId: 'dev-half', distLabel: '21.1 km', profileLong: 'Half marathon', courseField: '2-lap loop',
        stats: devHalfStats, elevation: devHalfElevation, annotations: devHalfAnnotations,
        climb: '~170 m', descent: '~170 m', net: '0 m', netSub: 'loop to start',
        secondaryBody: 'Two laps of the Devonport peninsula loop, finishing with a short out-and-back. The course climbs North Head twice, rewarding runners with panoramic views of Rangitoto Island and the Auckland city skyline. One of the most scenic — and most challenging — half marathons in Auckland.',
        recordM: { time: '1:10:59', holder: 'Fabe Downs', nationality: 'NZL', club: '—', year: 2020 },
        recordW: { time: '1:21:27', holder: 'Hannah Oldroyd', nationality: 'NZL', club: '—', year: 2018 },
      },
      {
        key: 'dev-10k', raceId: 'dev-10k', matchRace: 'dev-10k', distLabel: '10 km', profileLong: '10 km', courseField: 'Peninsula loop',
        stats: dev10kStats, elevation: dev10kElevation, annotations: dev10kAnnotations,
        climb: '~85 m', descent: '~85 m', net: '0 m', netSub: 'loop to start',
        secondaryBody: 'A single loop tour of the eastern Devonport peninsula. Mostly flat with a turnaround at Narrow Neck Beach before the challenging climb up North Head, with views of Rangitoto Island and the city skyline on the descent.',
        recordM: { time: '32:10', holder: 'Andre Waring', nationality: 'NZL', club: '—', year: 2018 },
        recordW: { time: '38:31', holder: 'Tara la Grange', nationality: 'NZL', club: '—', year: 2011 },
      },
    ],
  },
  {
    slug: 'coatesville-half-marathon',
    eyebrow: 'Road · Auckland · Coatesville',
    title: 'Coatesville Half Marathon',
    location: 'Coatesville, Rodney',
    courseField: 'Rural loop',
    nextEdition: '14 Feb 2027',
    entryUrl: 'https://coatesville.werun.nz/',
    entryText: 'coatesville.werun.nz',
    overviewRight: 'Road & trail · Coatesville rural loop',
    surface: 'Sealed road and gravel trail',
    secondaryLabel: 'Character',
    secondaryBody: "A challenging rural loop through the Coatesville countryside north of Auckland. Multiple significant climbs reward runners with sweeping views across the Rodney farmland. One of Auckland's hilliest and most scenic half marathons, held annually since 2011.",
    distances: [
      {
        key: 'coast-half', raceId: 'coast-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: coastStats, elevation: coastElevation, annotations: coastAnnotations,
        climb: '~250 m', descent: '~250 m', net: '0 m', netSub: 'loop to start',
        recordM: { time: '1:13:31', holder: 'Jonathan Jackson', nationality: 'NZL', club: '—', year: 2019 },
        recordW: { time: '1:20:10', holder: 'Katrina Andrew', nationality: 'NZL', club: '—', year: 2024 },
      },
    ],
  },
  {
    slug: 'omaha-half-marathon',
    eyebrow: 'Road · Auckland · Omaha Beach',
    title: 'Omaha Half Marathon',
    location: 'Omaha Beach, Rodney',
    courseField: 'Out & back',
    nextEdition: '2027',
    entryUrl: 'https://omaha.werun.nz/',
    entryText: 'omaha.werun.nz',
    overviewRight: 'Road · Omaha Beach coastal out & back',
    surface: 'Sealed road · flat coastal terrain',
    secondaryLabel: 'Character',
    secondaryBody: 'A fast out-and-back along the Omaha Beach coastline north of Auckland. One of the flattest and quickest half marathons in the Auckland region, drawing fast times and strong fields each summer. The exposed beachside setting can bring sea breeze but rewards runners with stunning coastal scenery.',
    distances: [
      {
        key: 'omaha-half', raceId: 'omaha-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: omahaHalfStats, elevation: omahaHalfElevation, annotations: omahaHalfAnnotations,
        climb: '~40 m', descent: '~40 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A fast out-and-back along the Omaha Beach coastline north of Auckland. One of the flattest and quickest half marathons in the Auckland region, drawing fast times and strong fields each summer. The exposed beachside setting can bring sea breeze but rewards runners with stunning coastal scenery.',
        recordM: { time: '1:12:43', holder: 'Rodwyn Isaacs', nationality: 'NZL', club: '—', year: 2024 },
        recordW: { time: '1:21:20', holder: 'Salome De Barthez', nationality: 'NZL', club: '—', year: 2024 },
      },
      {
        key: 'omaha-10k', raceId: 'omaha-10k', matchRace: 'omaha-10k', distLabel: '10 km', profileLong: '10 km',
        stats: omaha10kStats, elevation: omaha10kElevation, annotations: omaha10kAnnotations,
        climb: '~20 m', descent: '~20 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A flat out-and-back along Omaha Beach, ideal for chasing 10 km personal bests. The sealed road course hugs the coastline north of Auckland, with the turnaround at the halfway mark and a tailwind finish on good days.',
        recordM: { time: '34:49', holder: 'Marek Schirnack', nationality: 'NZL', club: '—', year: 2021 },
        recordW: { time: '38:59', holder: 'Tayla Cox', nationality: 'NZL', club: '—', year: 2021 },
      },
    ],
  },
  {
    slug: 'maraetai-half-marathon',
    eyebrow: 'Road · Auckland · Maraetai Beach',
    title: 'Maraetai Half Marathon',
    location: 'Maraetai Beach, Auckland',
    courseField: 'Out & back',
    nextEdition: '14 Mar 2027',
    entryUrl: 'https://maraetai.werun.nz/',
    entryText: 'maraetai.werun.nz',
    overviewRight: 'Road · Maraetai Beach coastal out & back',
    surface: 'Sealed road · flat coastal terrain',
    secondaryLabel: 'Character',
    secondaryBody: 'A flat out-and-back along the Maraetai Beach coastline southeast of Auckland. One of the fastest half marathons in the Auckland region, run along the Pohutukawa Coast with views across the Hauraki Gulf. Part of the Auckland Half Marathon Series, held annually since 2019.',
    distances: [
      {
        key: 'maraetai-half', raceId: 'maraetai-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: maraetaiHalfStats, elevation: maraetaiHalfElevation, annotations: maraetaiHalfAnnotations,
        climb: '~35 m', descent: '~35 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A flat out-and-back along the Maraetai Beach coastline southeast of Auckland. One of the fastest half marathons in the Auckland region, run along the Pohutukawa Coast with views across the Hauraki Gulf. Part of the Auckland Half Marathon Series, held annually since 2019.',
        recordM: { time: '1:09:26', holder: 'Michael Voss', nationality: 'NZL', club: '—', year: 2019 },
        recordW: { time: '1:17:02', holder: 'Lisa Cross', nationality: 'NZL', club: '—', year: 2024 },
      },
      {
        key: 'maraetai-10k', raceId: 'maraetai-10k', matchRace: 'maraetai-10k', distLabel: '10 km', profileLong: '10 km',
        stats: maraetai10kStats, elevation: maraetai10kElevation, annotations: maraetai10kAnnotations,
        climb: '~18 m', descent: '~18 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A fast out-and-back along the Maraetai Beach foreshore, ideal for 10 km personal bests. The sealed coastal road hugs the Pohutukawa Coast southeast of Auckland, with the turnaround at the halfway mark and stunning Hauraki Gulf scenery throughout.',
        recordM: { time: '33:26', holder: 'Ethan Verner', nationality: 'NZL', club: '—', year: 2021 },
        recordW: { time: '38:39', holder: 'Krystyna Knight', nationality: 'NZL', club: '—', year: 2025 },
      },
    ],
  },
  {
    slug: 'kerikeri-half-marathon',
    eyebrow: 'Road · Northland · Kerikeri',
    title: 'Kerikeri Half Marathon',
    location: 'Kerikeri, Northland',
    courseField: 'Rural loop',
    nextEdition: '2027',
    entryUrl: 'https://www.kerikerimarathon.co.nz/',
    entryText: 'kerikerimarathon.co.nz',
    overviewRight: 'Road · Kerikeri rural loop',
    surface: 'Sealed road',
    secondaryLabel: 'Character',
    secondaryBody: "A challenging rural loop through the Bay of Islands countryside around Kerikeri. The course features rolling hills and significant climbs through the Northland farmland, rewarding runners with sweeping views across one of New Zealand's most historic regions. Held annually since 2003, it is one of Northland's premier running events.",
    distances: [
      {
        key: 'kerikeri-half', raceId: 'kerikeri-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: kerikeriStats, elevation: kerikeriElevation, annotations: kerikeriAnnotations,
        climb: '~300 m', descent: '~300 m', net: '0 m', netSub: 'loop to start',
        recordM: { time: '1:04:58', holder: 'Craig Lautenslager', nationality: 'NZL', club: '—', year: 2017 },
        recordW: { time: '1:15:58', holder: 'Annika Pfitzinger', nationality: 'NZL', club: '—', year: 2017 },
      },
    ],
  },
  {
    slug: 'wellington-marathon',
    eyebrow: 'Road · Wellington · Waterfront',
    title: 'Wellington Marathon',
    location: 'Wellington, NZ',
    courseField: 'Flat waterfront circuit',
    nextEdition: '4 Jul 2027',
    entryUrl: 'https://www.wellingtonmarathon.co.nz',
    entryText: 'wellingtonmarathon.co.nz',
    overviewRight: 'Road · Wellington waterfront',
    surface: 'Sealed road · Wellington waterfront promenade',
    secondaryLabel: 'Character',
    secondaryBody: "One of New Zealand's fastest road races, the Wellington Marathon runs along the city's iconic waterfront. The predominantly flat course hugs the harbour from Westpac Stadium through the CBD, along Oriental Parade, and back — ideal for personal bests. The half marathon has been held since 1996; the full marathon joined in 2005.",
    distances: [
      {
        key: 'wellington-42', raceId: 'wellington-mar', matchDist: '42', distLabel: '42.2 km', profileLong: 'Marathon',
        stats: wellingtonMarStats, elevation: wellingtonElevationFull, annotations: wellingtonAnnotationsFull,
        climb: '~65 m', descent: '~65 m', net: '0 m', netSub: 'point to point',
        // Nationality from the organiser's record listing (wellingtonmarathon.co.nz/categories-prize-pool, read 11 Dec 2026); the 2017 results carry none.
        recordM: { time: '2:22:43', holder: 'Dan Lowry', nationality: 'USA', club: '—', year: 2017 },
        recordW: { time: '2:46:06', holder: 'Charlotte Burgess', nationality: '—', club: '—', year: 2026, previous: '2:48:19 — Ingrid Cree (NZL) 2023' },
      },
      {
        key: 'wellington-21', raceId: 'wellington-half', matchDist: '21', matchRace: 'wellington-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: wellingtonHalfStats, elevation: wellingtonElevationHalf, annotations: wellingtonAnnotationsHalf,
        climb: '~65 m', descent: '~65 m', net: '0 m', netSub: 'point to point',
        recordM: { time: '1:04:32', holder: 'Toby Gualter', nationality: 'NZL', club: '—', year: 2025 },
        recordW: { time: '1:13:37', holder: 'Lisa Cross', nationality: 'NZL', club: '—', year: 2025 },
      },
    ],
  },
  {
    slug: 'onehunga-half-marathon',
    eyebrow: 'Road · Auckland · Onehunga',
    title: 'Onehunga Half Marathon',
    location: 'Onehunga, Auckland',
    courseField: 'Out & back',
    nextEdition: '2027',
    entryUrl: 'https://run21.co.nz/',
    entryText: 'run21.co.nz',
    overviewRight: 'Road · Onehunga Harbour foreshore out & back',
    surface: 'Sealed road · flat harbour foreshore',
    secondaryLabel: 'Character',
    secondaryBody: 'A flat out-and-back along the Onehunga foreshore and Manukau Harbour coastline in South Auckland. One of the Run21 Auckland series events, offering fast conditions along the waterfront with views across the Manukau Harbour. Run annually since 2021.',
    distances: [
      {
        key: 'onehunga-half', raceId: 'onehunga-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: onehungaHalfStats, elevation: onehungaHalfElevation, annotations: onehungaHalfAnnotations,
        climb: '~30 m', descent: '~30 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A flat out-and-back along the Onehunga foreshore and Manukau Harbour coastline in South Auckland. One of the Run21 Auckland series events, offering fast conditions along the waterfront with views across the Manukau Harbour. Run annually since 2021.',
        recordM: { time: '1:13:07', holder: 'David Atkinson', nationality: 'NZL', club: '—', year: 2025 },
        recordW: { time: '1:24:02', holder: 'Jaye Atkin', nationality: 'NZL', club: '—', year: 2023 },
      },
      {
        key: 'onehunga-10k', raceId: 'onehunga-10k', distLabel: '10 km', profileLong: '10 km',
        stats: onehunga10kStats, elevation: onehunga10kElevation, annotations: onehunga10kAnnotations,
        climb: '~15 m', descent: '~15 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A fast 10 km out-and-back along the Onehunga foreshore, ideal for personal bests. The flat sealed route follows the Manukau Harbour edge with the turnaround at the halfway mark.',
        recordM: { time: '33:30', holder: 'Patrich Bravo', nationality: 'NZL', club: '—', year: 2023 },
        recordW: { time: '36:57', holder: 'Amelia Lythe', nationality: '—', club: '—', year: 2026, previous: '40:25 — Katie Curd (NZL) 2023' },
      },
    ],
  },
  {
    slug: 'orewa-half-marathon',
    eyebrow: 'Road · Auckland · Orewa',
    title: 'Orewa Half Marathon',
    location: 'Orewa, Auckland',
    courseField: 'Out & back',
    nextEdition: '2027',
    entryUrl: 'https://run21.co.nz/',
    entryText: 'run21.co.nz',
    overviewRight: 'Road · Orewa Beach coastal out & back',
    surface: 'Sealed road · flat coastal terrain',
    secondaryLabel: 'Character',
    secondaryBody: 'A flat out-and-back along the Orewa Beach foreshore on the Hibiscus Coast north of Auckland. One of the fastest half marathons in the Run21 Auckland series, run along the estuary with views of the Orewa River and Hauraki Gulf. Held annually since 2021.',
    distances: [
      {
        key: 'orewa-half', raceId: 'orewa-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: orewaHalfStats, elevation: orewaHalfElevation, annotations: orewaHalfAnnotations,
        climb: '~25 m', descent: '~25 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A flat out-and-back along the Orewa Beach foreshore on the Hibiscus Coast north of Auckland. One of the fastest half marathons in the Run21 Auckland series, run along the estuary with views of the Orewa River and Hauraki Gulf. Held annually since 2021.',
        recordM: { time: '1:11:24', holder: 'Jake Hendrickx', nationality: 'NZL', club: '—', year: 2022 },
        recordW: { time: '1:13:05', holder: 'Laura Roberts', nationality: 'NZL', club: '—', year: 2022 },
      },
      {
        key: 'orewa-10k', raceId: 'orewa-10k', distLabel: '10 km', profileLong: '10 km',
        stats: orewa10kStats, elevation: orewa10kElevation, annotations: orewa10kAnnotations,
        climb: '~12 m', descent: '~12 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A fast 10 km out-and-back along the Orewa Beach foreshore, ideal for personal bests. The flat sealed coastal road follows the beachfront with the turnaround at the halfway mark.',
        recordM: { time: '32:37', holder: 'Rodwyn Isaacs', nationality: 'NZL', club: '—', year: 2023 },
        recordW: { time: '41:08', holder: 'Paula Sievers', nationality: 'NZL', club: '—', year: 2025 },
      },
    ],
  },
  {
    slug: 'tamaki-river-half-marathon',
    eyebrow: 'Road · Auckland · Panmure',
    title: 'Tamaki River Half Marathon',
    location: 'Panmure, Auckland',
    courseField: 'Out & back',
    nextEdition: '2027',
    entryUrl: 'https://run21.co.nz/',
    entryText: 'run21.co.nz',
    overviewRight: 'Road · Tamaki River out & back',
    surface: 'Sealed road · flat riverside path',
    secondaryLabel: 'Character',
    secondaryBody: 'A flat out-and-back along the Tamaki River in East Auckland, running through Panmure and along the waterway shared pathway. One of the Run21 Auckland series events, offering a fast and scenic riverside route with views of the Tamaki estuary. Held annually since 2021.',
    distances: [
      {
        key: 'tamaki-half', raceId: 'tamaki-half', distLabel: '21.1 km', profileLong: 'Half marathon',
        stats: tamakiHalfStats, elevation: tamakiHalfElevation, annotations: tamakiHalfAnnotations,
        climb: '~20 m', descent: '~20 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A flat out-and-back along the Tamaki River in East Auckland, running through Panmure and along the waterway shared pathway. One of the Run21 Auckland series events, offering a fast and scenic riverside route with views of the Tamaki estuary. Held annually since 2021.',
        recordM: { time: '1:10:54', holder: 'Jake Hendrickx', nationality: 'NZL', club: '—', year: 2022 },
        recordW: { time: '1:27:54', holder: 'Laura Holyoake', nationality: 'NZL', club: '—', year: 2024 },
      },
      {
        key: 'tamaki-10k', raceId: 'tamaki-10k', distLabel: '10 km', profileLong: '10 km',
        stats: tamaki10kStats, elevation: tamaki10kElevation, annotations: tamaki10kAnnotations,
        climb: '~10 m', descent: '~10 m', net: '0 m', netSub: 'out & back',
        secondaryBody: 'A fast 10 km out-and-back along the Tamaki River shared path, ideal for personal bests. The flat sealed riverside route runs through Panmure with the turnaround at the halfway mark.',
        recordM: { time: '34:15', holder: 'Clinton Loveday', nationality: 'NZL', club: '—', year: 2026, previous: '34:55 — Clinton Loveday (NZL) 2025' },
        recordW: { time: '37:25', holder: 'Sarah Thompson', nationality: '—', club: '—', year: 2026, previous: '41:33 — Katie Curd (NZL) 2023' },
      },
    ],
  },
  {
    slug: 'mount-maunganui-half-marathon',
    eyebrow: 'Road · Bay of Plenty · Mount Maunganui',
    title: 'Mount Maunganui Half Marathon',
    titleClamp: 'clamp(32px,5vw,64px)',
    location: 'Mount Maunganui, Bay of Plenty',
    courseField: 'Beach & Mauao loop',
    nextEdition: '28 Aug 2027',
    entryUrl: 'https://www.mountmarathon.co.nz/',
    entryText: 'mountmarathon.co.nz',
    overviewRight: 'Road · Marine Parade & Mauao base · Mount Maunganui',
    surface: 'Sealed road · flat coastal path',
    secondaryLabel: 'Character',
    secondaryBody: "A fast, flat course along Marine Parade and around the base of Mauao (Mount Maunganui). Starting and finishing at the beach, the route follows the iconic waterfront boulevard before looping around the ancient volcanic rock, delivering dramatic views of Tauranga Harbour and the Pacific Ocean. One of New Zealand's most scenic and spectator-friendly half marathons.",
    distances: [
      {
        key: 'mtm-half', raceId: 'mtm-half', distLabel: '21.1 km', profileLong: 'Half marathon', courseField: 'Beach & Mauao loop',
        stats: mtmHalfStats, elevation: mtmHalfElevation, annotations: mtmHalfAnnotations,
        climb: '~40 m', descent: '~40 m', net: '0 m', netSub: 'point to point',
        secondaryBody: "A fast, flat course along Marine Parade and around the base of Mauao (Mount Maunganui). Starting and finishing at the beach, the route follows the iconic waterfront boulevard before looping around the ancient volcanic rock, delivering dramatic views of Tauranga Harbour and the Pacific Ocean. One of New Zealand's most scenic and spectator-friendly half marathons.",
        recordM: { time: '1:05:52', holder: 'Matthew Baxter', nationality: 'NZL', club: '—', year: 2020 },
        recordW: { time: '1:15:04', holder: 'Arleah Tippins', nationality: '—', club: '—', year: 2026, previous: "1:16:44 — Lydia O'Donnell (NZL) 2023" },
      },
      {
        key: 'mtm-10k', raceId: 'mtm-10k', matchRace: 'mtm-10k', distLabel: '10 km', profileLong: '10 km', courseField: 'Mauao loop',
        stats: mtm10kStats, elevation: mtm10kElevation, annotations: mtm10kAnnotations,
        climb: '~25 m', descent: '~25 m', net: '0 m', netSub: 'point to point',
        secondaryBody: "A flat loop along the Mount Maunganui waterfront and around the base of Mauao. The course hugs Marine Parade before rounding the iconic volcanic mount, offering sweeping harbour and ocean views throughout. Fast and beginner-friendly, it is one of the Bay of Plenty's most popular running events.",
        recordM: { time: '31:03', holder: 'Julian Oakley', nationality: '—', club: '—', year: 2026, previous: '32:40 — Max Green (NZL) 2025' },
        recordW: { time: '34:28', holder: 'Rocio Gimenez', nationality: '—', club: '—', year: 2026, previous: '37:19 — Esther Keown (NZL) 2022' },
      },
      {
        key: 'mtm-5k', raceId: 'mtm-5k', matchRace: 'mtm-5k', distLabel: '5 km', profileLong: '5 km', courseField: 'Mauao base',
        stats: mtm5kStats, elevation: mtm5kElevation, annotations: mtm5kAnnotations,
        climb: '~15 m', descent: '~15 m', net: '0 m', netSub: 'point to point',
        secondaryBody: 'A short, flat course along the waterfront, partly rounding the base of Mauao. Ideal for first-timers and families, the 5 km showcases the stunning coastal scenery of Mount Maunganui with a fast, runnable surface throughout.',
        recordM: { time: '15:12', holder: 'Connor Kemp', nationality: '—', club: '—', year: 2026, previous: '17:33 — William Leroy (NZL) 2025' },
        recordW: { time: '17:16', holder: 'Eleanor Pugh', nationality: '—', club: '—', year: 2026, previous: '20:02 — Georgia Stanton (NZL) 2025' },
      },
    ],
  },
  {
    // No elevation trace anywhere below, deliberately: the existing ones are
    // hand-estimated and carry that caveat, and inventing one for a course
    // nobody here has measured would be fabrication. RaceProfile omits the
    // course-profile chart and the climb/descent figures when it is absent.
    slug: 'whanganui-three-bridges-marathon',
    eyebrow: 'Road · Manawatū-Whanganui · Whanganui',
    title: 'Whanganui Three Bridges Marathon',
    titleClamp: 'clamp(28px,5vw,64px)',
    location: 'Whanganui, Manawatū-Whanganui',
    courseField: 'Riverbank loop · three bridges',
    nextEdition: '2027',
    entryUrl: 'https://whanganuithreebridges.co.nz/',
    overviewRight: 'Road · Whanganui River banks · start and finish at Kowhai Park',
    surface: 'Sealed road edge, footpaths, grass and walking track · generally flat',
    secondaryLabel: 'Character',
    secondaryBody: "Run along the banks of the Whanganui River and crossing three of the city's bridges, the course is a multi-lap loop starting and finishing at Kowhai Park — four laps for the marathon, two for the half, one for the quarter. Terrain varies from sealed road edge to footpaths, grass and walking tracks, and is generally flat. The marathon and half marathon courses are AIMS certified, and the marathon forms part of the AbbottWMM Wanda Age Group World Rankings qualifying series. The event is organised by the Wanganui Harrier Club, which celebrated its centenary in June 2025.",
    distances: [
      {
        key: 'whanganui-mar', raceId: 'whanganui-mar', matchRace: 'whanganui-mar',
        distLabel: '42.2 km', profileLong: 'Marathon', stats: whanganuiMarStats,
        courseField: 'Four laps · riverbank loop',
      },
      {
        key: 'whanganui-half', raceId: 'whanganui-half', matchRace: 'whanganui-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: whanganuiHalfStats,
        courseField: 'Two laps · riverbank loop',
      },
      {
        // 10.55 km — one lap of the four-lap marathon course. Published as
        // "10K" in some years and "105K" in others; see src/data/roadEvents.mjs.
        key: 'whanganui-quarter', raceId: 'whanganui-quarter', matchRace: 'whanganui-quarter',
        distLabel: '10.5 km', profileLong: 'Quarter marathon', stats: whanganuiQuarterStats,
        courseField: 'One lap · riverbank loop',
      },
      {
        key: 'whanganui-5k', raceId: 'whanganui-5k', matchRace: 'whanganui-5k',
        distLabel: '5 km', profileLong: '5 km', stats: whanganui5kStats,
        courseField: 'Riverbank · out and back',
      },
    ],
  },
  {
    // No elevation trace, for the same reason as Whanganui: the existing ones
    // are hand-estimated and say so, and this course has not been measured
    // here. RaceProfile renders the section without a chart.
    slug: 'saint-clair-vineyard-half-marathon',
    eyebrow: 'Road · Marlborough · Blenheim',
    title: 'Saint Clair Vineyard Half Marathon',
    titleClamp: 'clamp(28px,5vw,64px)',
    location: 'Blenheim, Marlborough',
    courseField: 'Wairau Valley · finish at Saint Clair Vineyard Kitchen',
    // The 2026 edition is already in the archive; early May puts the next one
    // in 2027.
    nextEdition: '1 May 2027',
    entryUrl: 'https://vineyardhalf.com/',
    overviewRight: 'Vineyard rows, stop banks and river tracks · Wairau Valley · Blenheim',
    surface: 'Vineyard rows, stop banks and river tracks · around 4 km sealed road · mostly flat',
    secondaryLabel: 'Character',
    secondaryBody: 'Set in the Wairau Valley, the course starts and finishes at the Saint Clair Vineyard Kitchen on Selmes Rd, just outside Blenheim. The 21.1 km course winds between rows of vineyards, up and over short stop banks and alongside the Wairau River, with the Wither Hills to the south and the Richmond Ranges to the north. The terrain is mostly flat, with around 4 km on sealed road. The 12 km course begins separately at The Vines Village on Rapaura Rd and finishes at the same place. The event is held in early May, with the vineyards in autumn colour.',
    distances: [
      {
        key: 'saintclair-half', raceId: 'saintclair-half', matchRace: 'saintclair-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: saintClairHalfStats,
        courseField: 'Loop from the Vineyard Kitchen',
      },
      {
        // A separate point-to-point route, not a subset of the half — which is
        // why the same-runner distance check that reclassified Whanganui's
        // quarter has no purchase here: it would be comparing two courses, not
        // two labels for one.
        key: 'saintclair-12k', raceId: 'saintclair-12k', matchRace: 'saintclair-12k',
        distLabel: '12 km', profileLong: '12 km', stats: saintClair12kStats,
        courseField: 'Point to point · The Vines Village to the Vineyard Kitchen',
      },
    ],
  },
  {
    // No elevation trace: the existing ones are hand-estimated and say so, and
    // this course has not been measured here.
    slug: 'taupo-marathon',
    eyebrow: 'Road · Waikato · Taupō',
    title: 'Taupō Marathon',
    location: 'Taupō, Waikato',
    courseField: 'Lakefront · Great Lake Pathway',
    nextEdition: '7 Aug 2027',
    entryUrl: 'https://www.taupomarathon.co.nz/',
    overviewRight: 'Road and pathway · Lake Taupō shoreline · start and finish at Tongariro Domain',
    surface: 'Sealed road and shared pathway · roughly 10 km of each lap on the Great Lake Pathway',
    secondaryLabel: 'Character',
    secondaryBody: 'The marathon starts on Tongariro Street and finishes at the Tongariro Domain, home of the Great Lake Centre. From the start it runs down Tongariro Street and Roberts Street before beginning the first of two laps of the half marathon course, which has run for 33 years, with the addition of a loop through the Ngāroto Estate subdivision. Each lap heads out to the airport roundabout, turns right onto SH1 and continues to 5 Mile Bay, returning along roughly 10 km of the Great Lake Pathway with views across the lake to the mountains beyond. Runners turn at Te Ātea – Tapuaeharuru to begin the second lap, returning to the Tongariro Domain to finish.',
    distances: [
      {
        // Two laps of the half course, plus a loop through Ngāroto Estate.
        key: 'taupo-mar', raceId: 'taupo-mar', matchRace: 'taupo-mar',
        distLabel: '42.2 km', profileLong: 'Marathon', stats: taupoMarStats,
        courseField: 'Two laps · Tongariro Domain finish',
      },
      {
        // 2023 and 2025 are recovered from the organiser's all-distance PDFs;
        // the CSVs shipped for those years are copies of the marathon file.
        key: 'taupo-half', raceId: 'taupo-half', matchRace: 'taupo-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: taupoHalfStats,
        courseField: 'One lap · airport roundabout to 5 Mile Bay',
      },
      {
        key: 'taupo-10k', raceId: 'taupo-10k', matchRace: 'taupo-10k',
        distLabel: '10 km', profileLong: '10 km', stats: taupo10kStats,
        courseField: 'Lakefront · Great Lake Pathway',
      },
      {
        key: 'taupo-5k', raceId: 'taupo-5k', matchRace: 'taupo-5k',
        distLabel: '5 km', profileLong: '5 km', stats: taupo5kStats,
        courseField: 'Lakefront · Great Lake Pathway',
      },
    ],
  },
  {
    // No elevation trace, and here the reason is stronger than usual: the
    // course has changed repeatedly across four decades, so a single profile
    // would misdescribe most of the editions the archive holds.
    slug: 'huntly-half-marathon',
    eyebrow: 'Road · Waikato · Huntly',
    title: 'Huntly Half Marathon',
    location: 'Huntly, Waikato',
    courseField: 'Varies by year · Huntly and Lake Hakanoa',
    nextEdition: '16 May 2027',
    entryUrl: 'https://huntlyhalf.co.nz/',
    overviewRight: 'Road, with trail sections in recent years · Huntly, Waikato',
    surface: 'Sealed road, with trail sections on the recent hybrid courses',
    secondaryLabel: 'Character',
    secondaryBody: "New Zealand's longest-running standalone half marathon, first held on 22 February 1981 when 150 runners started outside the Huntly Police Station. John Graham won that race in 66:38, with Alison Roe 15th in 75:20; John Walker won the following year in 64:45 from a field of 540. The Hamilton Harrier Club has handled timing and results since the first running, and a 10 km was added in 1996. The route has changed repeatedly over four decades — the 2026 edition starts and finishes at the Huntly Speedway, taking in Lake Kimihia and Lake Hakanoa before returning through the streets of Huntly, and the organisers note it runs in that form only once, as rising water levels in the former East Mine move the turnaround.",
    distances: [
      {
        // The archive holds 2019 and 2022-2026. The event has run since 1981.
        key: 'huntly-half', raceId: 'huntly-half', matchRace: 'huntly-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: huntlyHalfStats,
      },
    ],
  },
  {
    // Facts from the organiser's site (hamiltonhalfmarathon.co.nz, read
    // 2026-12-06). No elevation trace: the organiser publishes GPX files but
    // none is held in the repo, and a hand-estimated profile would be invented.
    // First held in 2024 (Dylan, 2026-12-06); the archive holds every edition,
    // 2024-2026.
    // Times are chip ("mat") time — see ROAD_FAMILIES in scripts/roadToJson.mjs.
    slug: 'hamilton-half-marathon',
    eyebrow: 'Road · Waikato · Hamilton',
    title: 'Hamilton Half Marathon',
    location: 'Hamilton, Waikato',
    courseField: 'Hamilton Gardens · Waikato River paths',
    nextEdition: '14 Mar 2027',
    entryUrl: 'https://www.hamiltonhalfmarathon.co.nz/enter-here.html',
    entryText: 'hamiltonhalfmarathon.co.nz',
    overviewRight: 'Road and riverside path · Hamilton Gardens, Hamilton',
    surface: 'Sealed road and smooth paved path · flat with small undulations',
    secondaryLabel: 'Character',
    secondaryBody: "Starts and finishes on the Rhododendron Lawn at Hamilton Gardens, on the south side of the city, and runs along the banks of the Waikato River through parks, landmarks and historic neighbourhoods. The organiser describes easy running on a flat course with some small undulations, on a mix of sealed road and smooth paved surfaces, and the half uses part of the Te Awa River Ride trail. Run by First Tier Sports Productions, who also stage the Mount Maunganui Half Marathon. Results are timed on chip (mat) time. First held in 2024.",
    distances: [
      {
        key: 'hamilton-half', raceId: 'hamilton-half', matchRace: 'hamilton-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: hamiltonHalfStats,
      },
      {
        key: 'hamilton-10k', raceId: 'hamilton-10k', matchRace: 'hamilton-10k',
        distLabel: '10 km', profileLong: '10 km', stats: hamilton10kStats,
      },
      {
        key: 'hamilton-5k', raceId: 'hamilton-5k', matchRace: 'hamilton-5k',
        distLabel: '5 km', profileLong: '5 km', stats: hamilton5kStats,
      },
    ],
  },
  {
    // Built from the results files alone. The organiser's site could not be
    // read (kirikiriroamarathon.co.nz does not resolve from the build
    // environment), so course, venue, date, entry link and history are left
    // out rather than guessed — see docs/ADDING-A-RACE.md, part A2.
    // Timing providers: Webscorer (2016), OneTime Sport (2018), Timing Sports
    // (2019 onward). Positions follow the single gun `Time` column.
    slug: 'kirikiriroa-marathon',
    eyebrow: 'Road · Waikato · Hamilton',
    title: 'Kirikiriroa Marathon',
    location: 'Hamilton, Waikato',
    secondaryLabel: 'Character',
    secondaryBody: "Kirikiriroa is the Māori name for Hamilton. The archive holds the marathon from 2016, with no results found for 2017, 2021 or 2022, and a half marathon from 2026. Results were timed by Webscorer in 2016, OneTime Sport in 2018 and Timing Sports from 2019, and are ranked on gun time.",
    distances: [
      {
        key: 'kirikiriroa-mar', raceId: 'kirikiriroa-mar', matchRace: 'kirikiriroa-mar',
        distLabel: '42.2 km', profileLong: 'Marathon', stats: kirikiriroaMarStats,
      },
      {
        key: 'kirikiriroa-half', raceId: 'kirikiriroa-half', matchRace: 'kirikiriroa-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: kirikiriroaHalfStats,
      },
    ],
  },
  {
    // From the LOGS Race Register (Drive): Westport, West Coast; road; first
    // held 1983; earlier results survive only as winning times on the race's
    // site. The race site (bgm.nz) was not read, so course, venue, date and
    // entry link are left out rather than guessed.
    slug: 'buller-gorge-marathon',
    eyebrow: 'Road · West Coast · Westport',
    title: 'Buller Gorge Marathon',
    location: 'Westport, West Coast',
    nextEdition: '13 Feb 2027', // Race Register, Next Date
    secondaryLabel: 'Character',
    secondaryBody: "Run on the West Coast near Westport since 1983. The archive holds full fields from 2023 onward; for earlier editions the race publishes winning times only. Results were published by the race itself in 2023, by OneTime Sport in 2024 and by Barefoot Sport from 2025.",
    distances: [
      {
        key: 'buller-mar', raceId: 'buller-mar', matchRace: 'buller-mar',
        distLabel: '42.2 km', profileLong: 'Marathon', stats: bullerMarStats,
      },
      {
        key: 'buller-half', raceId: 'buller-half', matchRace: 'buller-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: bullerHalfStats,
      },
      {
        key: 'buller-10k', raceId: 'buller-10k', matchRace: 'buller-10k',
        distLabel: '10 km', profileLong: '10 km', stats: buller10kStats,
      },
    ],
  },
  {
    // From the LOGS Race Register (Drive): Cambridge, Waikato; road. The
    // register gives no year first held. Course, venue and entry link are not
    // held, so they are left out.
    slug: 'cambridge-half-marathon',
    eyebrow: 'Road · Waikato · Cambridge',
    title: 'Cambridge Half Marathon',
    location: 'Cambridge, Waikato',
    secondaryLabel: 'Character',
    secondaryBody: "Run in Cambridge, Waikato. The archive holds 2011–2018 from the organiser's all-results PDFs, 2022 from OneTime Sport and 2025–2026 from SportSplits; no results have been found for 2019–2021, 2023 or 2024. The short course was a 10 km until 2022 and a quarter marathon from 2025, kept as separate distances; 2026 also ran a 5 km.",
    distances: [
      {
        key: 'cambridge-half', raceId: 'cambridge-half', matchRace: 'cambridge-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: cambridgeHalfStats,
      },
      {
        key: 'cambridge-10k', raceId: 'cambridge-10k', matchRace: 'cambridge-10k',
        distLabel: '10 km', profileLong: '10 km', stats: cambridge10kStats,
      },
      {
        key: 'cambridge-quarter', raceId: 'cambridge-quarter', matchRace: 'cambridge-quarter',
        distLabel: '10.5 km', profileLong: 'Quarter marathon', stats: cambridgeQuarterStats,
      },
      {
        key: 'cambridge-5k', raceId: 'cambridge-5k', matchRace: 'cambridge-5k',
        distLabel: '5 km', profileLong: '5 km', stats: cambridge5kStats,
      },
    ],
  },
  {
    // From the LOGS Race Register (Drive): Ashburton, Canterbury; road; first
    // held 2017. Course, venue and entry link are not held, so they are left out.
    slug: 'south-island-half-marathon',
    eyebrow: 'Road · Canterbury · Ashburton',
    title: 'South Island Half Marathon',
    location: 'Ashburton, Canterbury',
    secondaryLabel: 'Character',
    secondaryBody: "Run in Ashburton, Canterbury, since 2017. The archive holds the half marathon, runners and hybrid (run/walk) entrants together: 2017–2022 from the organiser's results PDFs and 2023–2025 from the results CSVs. 2020 is not held: its results mix virtual and on-course entrants with nothing to tell them apart. Walkers and virtual entrants are excluded. 2023–2025 keep their published places; in 2018–2022 the runners and hybrids were placed separately, so their combined places are worked out from time.",
    distances: [
      {
        key: 'southisland-half', raceId: 'southisland-half', matchRace: 'southisland-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: southIslandHalfStats,
      },
    ],
  },
  {
    // From the LOGS Race Register (Drive): Nelson; road; first held 2017. The
    // results PDFs name the event "The Nelson Half Festival of Running" at
    // Saxton Field, timed by Sportscore for Athletics Nelson.
    slug: 'nelson-half-marathon',
    eyebrow: 'Road · Nelson · Saxton Field',
    title: 'Nelson Half Marathon',
    location: 'Saxton Field, Nelson',
    secondaryLabel: 'Character',
    secondaryBody: "The Nelson Half Festival of Running, held at Saxton Field since 2017. The archive holds the half marathon and 10 km runs for 2017, 2018 and 2022–2025, from the published results PDFs. The 2019 and 2020 files hold single-gender extracts only, so they are not used, and no 2021 results have been found. Walks and fun runs are not included.",
    distances: [
      {
        key: 'nelson-half', raceId: 'nelson-half', matchRace: 'nelson-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: nelsonHalfStats,
      },
      {
        key: 'nelson-10k', raceId: 'nelson-10k', matchRace: 'nelson-10k',
        distLabel: '10 km', profileLong: '10 km', stats: nelson10kStats,
      },
    ],
  },
  {
    // From the LOGS Race Register (Drive): North Shore, Auckland; road; first
    // results held 2007. Course, venue and entry link are not held.
    slug: 'north-shore-marathon',
    eyebrow: 'Road · Auckland · North Shore',
    title: 'North Shore Marathon',
    location: 'North Shore, Auckland',
    nextEdition: '29 Aug 2027', // Race Register, Next Date
    secondaryLabel: 'Character',
    secondaryBody: "Run on Auckland's North Shore. The archive holds 2007 (half and 10 km), 2019 (half, quarter and 5 km) and 2022–2025 (marathon, half, quarter and 5 km), from the published results. Times are official (gun) times, with net times kept alongside. Official pacers and the walks are not included. No results have been found for 2008–2018, or for the 2019 marathon.",
    distances: [
      { key: 'northshore-mar', raceId: 'northshore-mar', matchRace: 'northshore-mar',
        distLabel: '42.2 km', profileLong: 'Marathon', stats: northShoreMarStats },
      { key: 'northshore-half', raceId: 'northshore-half', matchRace: 'northshore-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: northShoreHalfStats },
      { key: 'northshore-quarter', raceId: 'northshore-quarter', matchRace: 'northshore-quarter',
        distLabel: '10.5 km', profileLong: 'Quarter marathon', stats: northShoreQuarterStats },
      { key: 'northshore-10k', raceId: 'northshore-10k', matchRace: 'northshore-10k',
        distLabel: '10 km', profileLong: '10 km', stats: northShore10kStats },
      { key: 'northshore-5k', raceId: 'northshore-5k', matchRace: 'northshore-5k',
        distLabel: '5 km', profileLong: '5 km', stats: northShore5kStats },
    ],
  },
  {
    // From the LOGS Race Register (Drive): "Kaikōura Marathon (Whale Run)",
    // Kaikōura, Canterbury; road; results held from 2019; not held 2020–2021.
    slug: 'kaikoura-marathon',
    eyebrow: 'Road · Canterbury · Kaikōura',
    title: 'Kaikōura Marathon',
    location: 'Kaikōura, Canterbury',
    secondaryLabel: 'Character',
    secondaryBody: "The Kaikōura Marathon, also called the Whale Run. The archive holds the half marathon for 2019 and 2022–2025; the race was not held in 2020 or 2021. Marathon results have not yet been found.",
    distances: [
      { key: 'kaikoura-half', raceId: 'kaikoura-half', matchRace: 'kaikoura-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: kaikouraHalfStats },
    ],
  },
  {
    // From the results PDFs (Drive): organised by Caversham Harrier and
    // Athletic Club; the 40th edition was 2018, so first held 1979; no edition
    // in 2020 or 2021 (2019 was the 41st, 2022 the 42nd). Course, venue and
    // entry link are not held, so they are left out.
    slug: 'dunedin-marathon',
    eyebrow: 'Road · Otago · Dunedin',
    title: 'Dunedin Marathon',
    location: 'Dunedin, Otago',
    nextEdition: '12 Sep 2027', // Race Register, Next Date
    secondaryLabel: 'Character',
    secondaryBody: "Run in Dunedin since 1979 and organised by Caversham Harrier and Athletic Club; Emerson's Dunedin Marathon from 2022. The 2018 and 2019 half marathons doubled as the Athletics New Zealand Half Marathon Championships. The archive holds 2018–2019 and 2022–2026; the race was not held in 2020 or 2021, and the earlier editions are still to be added.",
    averagesNote: 'Computed from every finish on record. Places follow the gun time to 2025 (2023–25 also publish a net time); 2026 was started in waves and its official times and places are net.',
    distances: [
      { key: 'dunedin-mar', raceId: 'dunedin-mar', matchRace: 'dunedin-mar',
        distLabel: '42.2 km', profileLong: 'Marathon', stats: dunedinMarStats },
      { key: 'dunedin-half', raceId: 'dunedin-half', matchRace: 'dunedin-half',
        distLabel: '21.1 km', profileLong: 'Half marathon', stats: dunedinHalfStats },
      { key: 'dunedin-10k', raceId: 'dunedin-10k', matchRace: 'dunedin-10k',
        distLabel: '10 km', profileLong: '10 km', stats: dunedin10kStats },
    ],
  },
];

const RACE_META_BY_SLUG: Record<string, RaceMeta> = Object.fromEntries(
  RACE_META.map((m) => [m.slug, m]),
);

export function getRaceMeta(slug: string | undefined): RaceMeta | undefined {
  if (!slug) return undefined;
  return RACE_META_BY_SLUG[slug];
}
