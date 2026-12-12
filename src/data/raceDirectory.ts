/**
 * Central list of all race editions known to the site.
 * Used by the search components to answer year queries like "2024".
 * Labels must match RACE_LABELS in scripts/build-search-index.mjs.
 */

import { YEARS, HALF_YEARS, ROTORUA_YEARS }    from './logsDataExt';
import { CHC_YEARS }                            from './chcData';
import { HB_YEARS }                             from './hbData';
import { QT_YEARS }                             from './qtData';
import { WF_YEARS }                             from './waterfrontData';
import { DEV_HALF_YEARS, DEV_10K_YEARS }        from './devonportData';
import { COAST_YEARS }                          from './coatesvilleData';
import { OMAHA_HALF_YEARS, OMAHA_10K_YEARS }    from './omahaData';
import { MARAETAI_HALF_YEARS, MARAETAI_10K_YEARS } from './maraetaiData';
import { KERIKERI_YEARS }                       from './kerikeriData';
import { WELLINGTON_MAR_YEARS, WELLINGTON_HALF_YEARS } from './wellingtonData';
import { ONEHUNGA_HALF_YEARS, ONEHUNGA_10K_YEARS }    from './onehungaData';
import { OREWA_HALF_YEARS, OREWA_10K_YEARS }          from './orewaData';
import { TAMAKI_HALF_YEARS, TAMAKI_10K_YEARS }        from './tamakiData';
import { MTM_HALF_YEARS, MTM_10K_YEARS, MTM_5K_YEARS } from './mtmData';
import { WHANGANUI_MAR_YEARS, WHANGANUI_HALF_YEARS, WHANGANUI_QUARTER_YEARS, WHANGANUI_5K_YEARS } from './whanganuiData';
import { SAINTCLAIR_HALF_YEARS, SAINTCLAIR_12K_YEARS } from './saintClairData';
import { TAUPO_MAR_YEARS, TAUPO_HALF_YEARS, TAUPO_10K_YEARS, TAUPO_5K_YEARS } from './taupoData';
import { HUNTLY_HALF_YEARS } from './huntlyData';
import { HAMILTON_HALF_YEARS, HAMILTON_10K_YEARS, HAMILTON_5K_YEARS } from './hamiltonData';
import { KIRIKIRIROA_MAR_YEARS, KIRIKIRIROA_HALF_YEARS } from './kirikiriroaData';
import { BULLER_MAR_YEARS, BULLER_HALF_YEARS, BULLER_10K_YEARS } from './bullerData';
import { CAMBRIDGE_HALF_YEARS, CAMBRIDGE_10K_YEARS, CAMBRIDGE_5K_YEARS, CAMBRIDGE_QUARTER_YEARS } from './cambridgeData';
import { SOUTHISLAND_HALF_YEARS } from './southIslandData';
import { NELSON_HALF_YEARS, NELSON_10K_YEARS } from './nelsonData';
import { KAIKOURA_HALF_YEARS } from './kaikouraData';
import { DUNEDIN_MAR_YEARS, DUNEDIN_HALF_YEARS, DUNEDIN_10K_YEARS } from './dunedinData';
import { NORTHSHORE_MAR_YEARS, NORTHSHORE_HALF_YEARS, NORTHSHORE_QUARTER_YEARS, NORTHSHORE_10K_YEARS, NORTHSHORE_5K_YEARS } from './northShoreData';
import { TRAIL_FAMILIES, latestCourse, subEventCourseYears } from './trailEventConfig';

export interface RaceEntry {
  label: string;   // Display name matching RACE_LABELS (e.g. "Christchurch Half")
  dist:  string;   // Distance label shown in search (e.g. "21.1 km")
  route: string;   // Route path (e.g. "/races/christchurch-marathon")
  years: readonly number[];
  /** Historic names this event ran under, so searching a retired brand
   *  ("Tarawera 100K") still finds the current lineage ("Tarawera T102"). */
  aliases?: readonly string[];
}

export const RACE_DIRECTORY: RaceEntry[] = [
  { label: 'Auckland Marathon',     dist: '42.2 km', route: '/races/auckland-marathon',         years: YEARS              },
  { label: 'Auckland Half',         dist: '21.1 km', route: '/races/auckland-marathon',         years: HALF_YEARS         },
  { label: 'Rotorua Marathon',      dist: '42.2 km', route: '/races/rotorua-marathon',          years: ROTORUA_YEARS      },
  { label: 'Rotorua Half',          dist: '21.1 km', route: '/races/rotorua-marathon',          years: ROTORUA_YEARS      },
  { label: 'Christchurch Marathon', dist: '42.2 km', route: '/races/christchurch-marathon',     years: CHC_YEARS          },
  { label: 'Christchurch Half',     dist: '21.1 km', route: '/races/christchurch-marathon',     years: CHC_YEARS          },
  { label: "Hawke's Bay Marathon",  dist: '42.2 km', route: '/races/hawkes-bay-marathon',       years: HB_YEARS           },
  { label: "Hawke's Bay Half",      dist: '21.1 km', route: '/races/hawkes-bay-marathon',       years: HB_YEARS           },
  { label: 'Queenstown Marathon',   dist: '42.2 km', route: '/races/queenstown-marathon',       years: QT_YEARS           },
  { label: 'Queenstown Half',       dist: '21.1 km', route: '/races/queenstown-marathon',       years: QT_YEARS           },
  { label: 'Waterfront Half',       dist: '21.1 km', route: '/races/waterfront-half-marathon',  years: WF_YEARS           },
  { label: 'Waterfront 10k',        dist: '10 km',   route: '/races/waterfront-half-marathon',  years: WF_YEARS           },
  { label: 'Devonport Half',        dist: '21.1 km', route: '/races/devonport-half-marathon',   years: DEV_HALF_YEARS     },
  { label: 'Devonport 10k',         dist: '10 km',   route: '/races/devonport-half-marathon',   years: DEV_10K_YEARS      },
  { label: 'Coatesville Half',      dist: '21.1 km', route: '/races/coatesville-half-marathon', years: COAST_YEARS        },
  { label: 'Omaha Half',            dist: '21.1 km', route: '/races/omaha-half-marathon',       years: OMAHA_HALF_YEARS   },
  { label: 'Omaha 10k',             dist: '10 km',   route: '/races/omaha-half-marathon',       years: OMAHA_10K_YEARS    },
  { label: 'Maraetai Half',         dist: '21.1 km', route: '/races/maraetai-half-marathon',    years: MARAETAI_HALF_YEARS},
  { label: 'Maraetai 10k',          dist: '10 km',   route: '/races/maraetai-half-marathon',    years: MARAETAI_10K_YEARS },
  { label: 'Kerikeri Half',         dist: '21.1 km', route: '/races/kerikeri-half-marathon',    years: KERIKERI_YEARS     },
  { label: 'Wellington Marathon',   dist: '42.2 km', route: '/races/wellington-marathon',            years: WELLINGTON_MAR_YEARS  },
  { label: 'Wellington Half',       dist: '21.1 km', route: '/races/wellington-marathon',            years: WELLINGTON_HALF_YEARS },
  { label: 'Onehunga Half',         dist: '21.1 km', route: '/races/onehunga-half-marathon',         years: ONEHUNGA_HALF_YEARS   },
  { label: 'Onehunga 10k',          dist: '10 km',   route: '/races/onehunga-half-marathon',         years: ONEHUNGA_10K_YEARS    },
  { label: 'Orewa Half',            dist: '21.1 km', route: '/races/orewa-half-marathon',            years: OREWA_HALF_YEARS      },
  { label: 'Orewa 10k',             dist: '10 km',   route: '/races/orewa-half-marathon',            years: OREWA_10K_YEARS       },
  { label: 'Tamaki River Half',     dist: '21.1 km', route: '/races/tamaki-river-half-marathon',     years: TAMAKI_HALF_YEARS     },
  { label: 'Tamaki River 10k',      dist: '10 km',   route: '/races/tamaki-river-half-marathon',     years: TAMAKI_10K_YEARS      },
  { label: 'Mt Maunganui Half',     dist: '21.1 km', route: '/races/mount-maunganui-half-marathon',  years: MTM_HALF_YEARS        },
  { label: 'Mt Maunganui 10k',      dist: '10 km',   route: '/races/mount-maunganui-half-marathon',  years: MTM_10K_YEARS         },
  { label: 'Mt Maunganui 5k',       dist: '5 km',    route: '/races/mount-maunganui-half-marathon',  years: MTM_5K_YEARS          },
  { label: 'Whanganui Marathon',    dist: '42.2 km', route: '/races/whanganui-three-bridges-marathon', years: WHANGANUI_MAR_YEARS     },
  { label: 'Whanganui Half',        dist: '21.1 km', route: '/races/whanganui-three-bridges-marathon', years: WHANGANUI_HALF_YEARS    },
  // One lap of the four-lap marathon course. Searching "Whanganui 10k" still
  // finds it — that is the label several years were published under.
  { label: 'Whanganui Quarter',     dist: '10.5 km', route: '/races/whanganui-three-bridges-marathon', years: WHANGANUI_QUARTER_YEARS,
    aliases: ['Whanganui 10k', 'Whanganui 10.5k', 'Three Bridges Quarter'] },
  { label: 'Whanganui 5k',          dist: '5 km',    route: '/races/whanganui-three-bridges-marathon', years: WHANGANUI_5K_YEARS      },
  { label: 'Saint Clair Half',      dist: '21.1 km', route: '/races/saint-clair-vineyard-half-marathon', years: SAINTCLAIR_HALF_YEARS,
    aliases: ['Vineyard Half', 'Saint Clair Vineyard Half', 'Marlborough Half'] },
  { label: 'Saint Clair 12k',       dist: '12 km',   route: '/races/saint-clair-vineyard-half-marathon', years: SAINTCLAIR_12K_YEARS,
    aliases: ['Vineyard 12k'] },
  { label: 'Taupō Marathon',        dist: '42.2 km', route: '/races/taupo-marathon', years: TAUPO_MAR_YEARS,
    aliases: ['Taupo Marathon', 'Great Lake Taupō'] },
  { label: 'Taupō Half',            dist: '21.1 km', route: '/races/taupo-marathon', years: TAUPO_HALF_YEARS,
    aliases: ['Taupo Half'] },
  { label: 'Taupō 10k',             dist: '10 km',   route: '/races/taupo-marathon', years: TAUPO_10K_YEARS,
    aliases: ['Taupo 10k'] },
  { label: 'Taupō 5k',              dist: '5 km',    route: '/races/taupo-marathon', years: TAUPO_5K_YEARS,
    aliases: ['Taupo 5k'] },
  { label: 'Huntly Half',           dist: '21.1 km', route: '/races/huntly-half-marathon',   years: HUNTLY_HALF_YEARS },
  { label: 'Hamilton Half',         dist: '21.1 km', route: '/races/hamilton-half-marathon', years: HAMILTON_HALF_YEARS,
    aliases: ['Harcourts Half Marathon', 'Hamilton Half Marathon'] },
  { label: 'Hamilton 10k',          dist: '10 km',   route: '/races/hamilton-half-marathon', years: HAMILTON_10K_YEARS },
  { label: 'Hamilton 5k',           dist: '5 km',    route: '/races/hamilton-half-marathon', years: HAMILTON_5K_YEARS },
  { label: 'Kirikiriroa Marathon',  dist: '42.2 km', route: '/races/kirikiriroa-marathon', years: KIRIKIRIROA_MAR_YEARS,
    aliases: ['Hamilton Marathon'] },
  { label: 'Kirikiriroa Half',      dist: '21.1 km', route: '/races/kirikiriroa-marathon', years: KIRIKIRIROA_HALF_YEARS },
  { label: 'Buller Gorge Marathon', dist: '42.2 km', route: '/races/buller-gorge-marathon', years: BULLER_MAR_YEARS,
    aliases: ['Buller Marathon', 'Westport Marathon'] },
  { label: 'Buller Gorge Half',     dist: '21.1 km', route: '/races/buller-gorge-marathon', years: BULLER_HALF_YEARS },
  { label: 'Buller Gorge 10k',      dist: '10 km',   route: '/races/buller-gorge-marathon', years: BULLER_10K_YEARS },
  { label: 'Cambridge Half',        dist: '21.1 km', route: '/races/cambridge-half-marathon', years: CAMBRIDGE_HALF_YEARS,
    aliases: ['Cambridge Half Marathon'] },
  { label: 'Cambridge 10k',         dist: '10 km',   route: '/races/cambridge-half-marathon', years: CAMBRIDGE_10K_YEARS },
  { label: 'Cambridge 5k',          dist: '5 km',    route: '/races/cambridge-half-marathon', years: CAMBRIDGE_5K_YEARS },
  { label: 'Cambridge Quarter',     dist: '10.5 km', route: '/races/cambridge-half-marathon', years: CAMBRIDGE_QUARTER_YEARS,
    aliases: ['Cambridge Quarter Marathon'] },
  { label: 'South Island Half',     dist: '21.1 km', route: '/races/south-island-half-marathon', years: SOUTHISLAND_HALF_YEARS,
    aliases: ['South Island Half Marathon'] },
  { label: 'Nelson Half',           dist: '21.1 km', route: '/races/nelson-half-marathon', years: NELSON_HALF_YEARS,
    aliases: ['Nelson Half Marathon', 'The Nelson Half'] },
  { label: 'Nelson 10k',            dist: '10 km',   route: '/races/nelson-half-marathon', years: NELSON_10K_YEARS },
  { label: 'North Shore Marathon',  dist: '42.2 km', route: '/races/north-shore-marathon', years: NORTHSHORE_MAR_YEARS },
  { label: 'North Shore Half',      dist: '21.1 km', route: '/races/north-shore-marathon', years: NORTHSHORE_HALF_YEARS,
    aliases: ['North Shore Half Marathon'] },
  { label: 'North Shore Quarter',   dist: '10.5 km', route: '/races/north-shore-marathon', years: NORTHSHORE_QUARTER_YEARS,
    aliases: ['North Shore Quarter Marathon'] },
  { label: 'North Shore 10k',       dist: '10 km',   route: '/races/north-shore-marathon', years: NORTHSHORE_10K_YEARS },
  { label: 'North Shore 5k',        dist: '5 km',    route: '/races/north-shore-marathon', years: NORTHSHORE_5K_YEARS },
  { label: 'Kaikōura Half',         dist: '21.1 km', route: '/races/kaikoura-marathon', years: KAIKOURA_HALF_YEARS,
    aliases: ['Kaikoura Half', 'Kaikōura Half Marathon', 'Kaikoura Half Marathon', 'Whale Run'] },
  { label: 'Dunedin Marathon',      dist: '42.2 km', route: '/races/dunedin-marathon', years: DUNEDIN_MAR_YEARS,
    aliases: ["Emerson's Dunedin Marathon"] },
  { label: 'Dunedin Half',          dist: '21.1 km', route: '/races/dunedin-marathon', years: DUNEDIN_HALF_YEARS,
    aliases: ['Dunedin Half Marathon'] },
  { label: 'Dunedin 10k',           dist: '10 km',   route: '/races/dunedin-marathon', years: DUNEDIN_10K_YEARS },
  // Trail families: one entry per sub-event, labels matching the search index
  // ({shortName} {displayName}); dist shown is the current-era course distance.
  ...TRAIL_FAMILIES.flatMap(fam =>
    fam.subEvents.map(sub => {
      const cur = latestCourse(fam, sub.id);
      return {
        label: `${fam.shortName} ${sub.displayName}`,
        dist:  cur ? `${cur.distanceKm} km` : '—',
        route: `/races/${fam.familySlug}?sub=${sub.id}`,
        years: subEventCourseYears(fam, sub.id),
        // Era names, plus the full family name so "Tarawera Ultramarathon"
        // matches every sub-event rather than none.
        aliases: [...(sub.aliases ?? []), fam.name],
      };
    })
  ),
];

/** Returns all race editions for a given year, sorted by label. */
export function racesForYear(year: number): RaceEntry[] {
  return RACE_DIRECTORY
    .filter(r => (r.years as number[]).includes(year))
    .sort((a, b) => a.label.localeCompare(b.label));
}
