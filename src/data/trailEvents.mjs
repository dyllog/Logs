// @ts-check
/**
 * trailEvents.mjs — authored trail event-family configs.
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for the trail data model:
 *   Event Family → Sub-Event → Edition → Course Instance
 *
 * Consumed by BOTH sides of the build:
 *   • the app, via src/data/trailEventConfig.ts (types + helpers)
 *   • the pipeline, via direct import from scripts/*.mjs
 *     (trailToJson.mjs, buildAthleteCanon.mjs, build-search-index.mjs)
 *
 * Why this shape exists (see LOGS-trail-data-model-handoff.md): road's
 * race × fixed distance × year model breaks on trail. Sub-event identity is
 * EDITORIAL, not derivable from labels — WUU2K's 43K and 45K are the same
 * event; Tarawera's 85K and 100K (same year) are different events. Only this
 * curated mapping can say which.
 *
 * Rules the config encodes:
 *   • Sub-event `id` is the stable spine: era-independent, never changes.
 *     RecordIds use it in the distId slot, so records survive rebrands.
 *   • A course instance belongs to exactly ONE sub-event — a curated call.
 *   • `label` is what the course was called that year, VERBATIM from the
 *     results-file name — the converter derives the source CSV path from it:
 *       Race Files/{sourceDir}/{year}/{label} Results - {year}.csv
 *   • `distanceKm` is the REAL measured distance that year, never normalised.
 *   • Editions exist even when cancelled (status: 'cancelled') so the year
 *     strip renders an honest gap instead of silently skipping.
 *   • Contingency courses carry `contingency: true` + a courseNote and are
 *     excluded from course-era records; the UI must never present them as a
 *     normal year.
 *
 * CURATION MARKERS — anything Dylan still needs to confirm is tagged with a
 * `CURATION:` comment at the exact line it affects. Nothing tagged is final.
 */

/** @typedef {import('./trailEventConfig').AuthoredTrailEventFamily} AuthoredTrailEventFamily */

/** @type {AuthoredTrailEventFamily[]} */
export const TRAIL_EVENT_FAMILIES = [
  {
    familySlug: 'tarawera-ultra',
    name: 'Tarawera Ultramarathon',
    shortName: 'Tarawera',          // prefixes sub-event labels in canon/search: "Tarawera T102"
    location: 'Rotorua',
    surface: 'Trail',
    seasonMonth: 2,                 // February race weekend (early editions ran March/April)
    // CURATION: established 2009 per public record; archive coverage starts 2012.
    established: 2009,
    nextEdition: 'February 2027',
    entryUrl: 'https://www.taraweraultra.co.nz/',
    entryText: 'taraweraultra.co.nz',
    blurb: 'New Zealand’s flagship trail ultra through the lakes and forests of Rotorua.',
    sourceDir: 'Tarawera Ultra',
    mapX: 108, mapY: 96,            // just east of Rotorua on the Races map

    // Authored order = display order for the sub-event switcher:
    // current sub-events by distance descending, then retired, then one-offs.
    subEvents: [
      {
        id: 'miler',
        displayName: 'Miler',
        aliases: ['TMiler', 'TUM Miler', 'Tarawera 160K', 'Tarawera 100M'],
        // CURATION: miler distance — filenames give 100M (2018) and 160K
        // (2019–20); Miler-branded years are drafted at 161 km (100 mi).
        // Confirm the current course's published distance.
      },
      {
        id: 't102',
        displayName: 'T102',
        aliases: ['TUM 102', 'Tarawera 102K', 'Tarawera 100K'],
        // CURATION: comparability band draft — 100K-era and 102K-era courses
        // chart together with course-change markers.
        comparabilityBand: '100k-class',
      },
      {
        id: 't50',
        displayName: 'T50',
        aliases: ['TUM 50', 'Tarawera 50K'],
        // CURATION: does the pre-2018 60K/62K lineage continue as T50, or did
        // it retire when the 2019 restructure introduced the 50K? Drafted here
        // as SEPARATE sub-events (t60 retired below) sharing a comparability
        // band so they can chart together with markers if confirmed related.
        comparabilityBand: '50-60k-class',
      },
      {
        id: 't21',
        displayName: 'T21',
        aliases: ['TUM 21', 'Tarawera 21K', 'Tarawera 20K'],
      },
      {
        id: 't16',
        displayName: 'T16',
        aliases: [],
      },
      {
        id: 't85',
        displayName: '85K',
        aliases: ['Tarawera 85K', 'Tarawera 87K'],
        // CURATION: retired lineage — 85K (2012–17) drifted to 87K (2018),
        // then vanished in the 2019 restructure. displayName uses the name it
        // held longest; confirm or switch to final-era '87K'.
        retired: true,
      },
      {
        id: 't60',
        displayName: '60K',
        aliases: ['Tarawera 60K', 'Tarawera 62K'],
        retired: true,              // see t50 CURATION note — lineage question
        comparabilityBand: '50-60k-class',
      },
      {
        id: 'cyclone-65k',
        displayName: '65K',
        aliases: ['Tarawera 65K'],
        // CURATION: 2014 cyclone-year contingency courses. Drafted as one-off
        // sub-events so no normal lineage silently claims them. Dylan decides:
        // keep as one-offs, or attach 65K→t85/t102 and 55K→t60 lineages.
        oneOff: true,
      },
      {
        id: 'cyclone-55k',
        displayName: '55K',
        aliases: ['Tarawera 55K'],
        oneOff: true,               // see cyclone-65k CURATION note
      },
    ],

    editions: [
      {
        year: 2012, status: 'held',
        courses: [
          { subEventId: 't102', distanceKm: 100, label: 'Tarawera 100K' },
          { subEventId: 't85',  distanceKm: 85,  label: 'Tarawera 85K'  },
          { subEventId: 't60',  distanceKm: 60,  label: 'Tarawera 60K'  },
        ],
      },
      {
        year: 2013, status: 'held',
        // CURATION: handoff lists "2013 fire course" as a contingency year —
        // drafted with all three courses flagged. Confirm which courses were
        // actually rerouted and the note wording.
        note: 'Fire-danger course revisions',
        courses: [
          { subEventId: 't102', distanceKm: 100, label: 'Tarawera 100K', contingency: true, courseNote: 'fire-danger contingency route' },
          { subEventId: 't85',  distanceKm: 85,  label: 'Tarawera 85K',  contingency: true, courseNote: 'fire-danger contingency route' },
          { subEventId: 't60',  distanceKm: 60,  label: 'Tarawera 60K',  contingency: true, courseNote: 'fire-danger contingency route' },
        ],
      },
      {
        year: 2014, status: 'held',
        note: 'Cyclone year — normal courses replaced by contingency 55K / 65K',
        courses: [
          { subEventId: 'cyclone-65k', distanceKm: 65, label: 'Tarawera 65K', contingency: true, courseNote: 'cyclone contingency course' },
          { subEventId: 'cyclone-55k', distanceKm: 55, label: 'Tarawera 55K', contingency: true, courseNote: 'cyclone contingency course' },
        ],
      },
      {
        year: 2015, status: 'held',
        courses: [
          { subEventId: 't102', distanceKm: 100, label: 'Tarawera 100K' },
          { subEventId: 't85',  distanceKm: 85,  label: 'Tarawera 85K'  },
          { subEventId: 't60',  distanceKm: 60,  label: 'Tarawera 60K'  },
        ],
      },
      {
        year: 2016, status: 'held',
        courses: [
          { subEventId: 't102', distanceKm: 100, label: 'Tarawera 100K' },
          { subEventId: 't85',  distanceKm: 85,  label: 'Tarawera 85K'  },
          { subEventId: 't60',  distanceKm: 60,  label: 'Tarawera 60K'  },
        ],
      },
      {
        year: 2017, status: 'held',
        courses: [
          { subEventId: 't102', distanceKm: 100, label: 'Tarawera 100K' },
          { subEventId: 't85',  distanceKm: 85,  label: 'Tarawera 85K'  },
          { subEventId: 't60',  distanceKm: 60,  label: 'Tarawera 60K'  },
        ],
      },
      {
        year: 2018, status: 'held',
        note: 'Miler inaugural; distances remeasured (102K / 87K / 62K)',
        courses: [
          { subEventId: 'miler', distanceKm: 161, label: 'Tarawera 100M', courseNote: 'inaugural miler' },
          { subEventId: 't102',  distanceKm: 102, label: 'Tarawera 102K' },
          { subEventId: 't85',   distanceKm: 87,  label: 'Tarawera 87K'  },
          { subEventId: 't60',   distanceKm: 62,  label: 'Tarawera 62K'  },
        ],
      },
      {
        year: 2019, status: 'held',
        note: 'Distance restructure — 50K and 20K introduced; 87K and 62K discontinued',
        courses: [
          { subEventId: 'miler', distanceKm: 160, label: 'Tarawera 160K' },
          { subEventId: 't102',  distanceKm: 102, label: 'Tarawera 102K' },
          { subEventId: 't50',   distanceKm: 50,  label: 'Tarawera 50K'  },
          { subEventId: 't21',   distanceKm: 20,  label: 'Tarawera 20K'  },
        ],
      },
      {
        year: 2020, status: 'held',
        courses: [
          { subEventId: 'miler', distanceKm: 160, label: 'Tarawera 160K' },
          { subEventId: 't102',  distanceKm: 102, label: 'Tarawera 102K' },
          { subEventId: 't50',   distanceKm: 50,  label: 'Tarawera 50K'  },
          { subEventId: 't21',   distanceKm: 21,  label: 'Tarawera 21K', courseNote: 'course extended from 20 km' },
        ],
      },
      {
        // CURATION: 2021 ran during the COVID border closure — drafted as
        // 'restricted' (NZ-based field). Confirm status + note wording.
        year: 2021, status: 'restricted',
        note: 'COVID border closure — NZ-based field',
        courses: [
          { subEventId: 'miler', distanceKm: 161, label: 'TUM Miler' },
          { subEventId: 't102',  distanceKm: 102, label: 'TUM 102'   },
          { subEventId: 't50',   distanceKm: 50,  label: 'TUM 50'    },
          { subEventId: 't21',   distanceKm: 21,  label: 'TUM 21'    },
        ],
      },
      {
        year: 2022, status: 'cancelled',
        // CURATION: confirm cancellation note wording.
        note: 'Cancelled — COVID restrictions',
        courses: [],
      },
      {
        year: 2023, status: 'held',
        courses: [
          { subEventId: 'miler', distanceKm: 161, label: 'TUM Miler' },
          // CURATION: 2023 landslip reroute (handoff's example chip) drafted on
          // the 102 only — confirm whether other courses were also rerouted.
          { subEventId: 't102',  distanceKm: 102, label: 'TUM 102', contingency: true, courseNote: 'landslip contingency course' },
          { subEventId: 't50',   distanceKm: 50,  label: 'TUM 50'    },
          { subEventId: 't21',   distanceKm: 21,  label: 'TUM 21'    },
        ],
      },
      {
        year: 2024, status: 'held',
        courses: [
          { subEventId: 'miler', distanceKm: 161, label: 'TMiler' },
          { subEventId: 't102',  distanceKm: 102, label: 'T102'   },
          { subEventId: 't50',   distanceKm: 50,  label: 'T50'    },
          { subEventId: 't21',   distanceKm: 21,  label: 'T21'    },
        ],
      },
      {
        year: 2025, status: 'held',
        courses: [
          { subEventId: 'miler', distanceKm: 161, label: 'TMiler' },
          { subEventId: 't102',  distanceKm: 102, label: 'T102'   },
          { subEventId: 't50',   distanceKm: 50,  label: 'T50'    },
          { subEventId: 't21',   distanceKm: 21,  label: 'T21'    },
        ],
      },
      {
        year: 2026, status: 'held',
        note: 'T16 inaugural',
        courses: [
          { subEventId: 'miler', distanceKm: 161, label: 'TMiler' },
          { subEventId: 't102',  distanceKm: 102, label: 'T102'   },
          { subEventId: 't50',   distanceKm: 50,  label: 'T50'    },
          { subEventId: 't21',   distanceKm: 21,  label: 'T21'    },
          { subEventId: 't16',   distanceKm: 16,  label: 'T16'    },
        ],
      },
    ],
  },
  {
    familySlug: 'kepler-challenge',
    name: 'Kepler Challenge',
    shortName: 'Kepler',
    location: 'Te Anau, Fiordland',
    surface: 'Trail',
    seasonMonth: 12,                // first Saturday of December
    established: 1988,
    // CURATION: next edition date and entry link to confirm.
    nextEdition: 'December 2027',
    entryUrl: 'https://www.keplerchallenge.co.nz/',
    entryText: 'keplerchallenge.co.nz',
    blurb: 'Sixty kilometres around the Kepler Track in Fiordland National Park, over Mount Luxmore and back to the Waiau River.',
    sourceDir: 'Kepler Challenge',
    mapX: 30, mapY: 240,            // Te Anau, west of Queenstown on the Races map

    subEvents: [
      {
        id: 'challenge',
        displayName: 'Challenge',
        aliases: ['Kepler Challenge'],
        // CURATION: distance drafted at the published 60 km.
      },
      {
        id: 'grunt',
        displayName: 'Luxmore Grunt',
        aliases: ['Grunt', 'Luxmore Grunt'],
        // CURATION: distance drafted at the published 27 km (out to Luxmore Hut
        // and back). Archive files start 2014; the Grunt is older.
      },
    ],

    // 1988–2013: the Challenge only, from the organisers' combined all-years
    // exports (no age categories, no bib before 2008; everyone is Open).
    // 2014 on: the per-year Challenge and Grunt files.
    editions: [
      {
        year: 1988, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '17/12/1988', ignoreCategory: true },
        ],
      },
      {
        year: 1989, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '2/12/1989', ignoreCategory: true },
        ],
      },
      {
        year: 1990, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '1/12/1990', ignoreCategory: true },
        ],
      },
      {
        year: 1991, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '7/12/1991', ignoreCategory: true },
        ],
      },
      {
        year: 1992, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '5/12/1992', ignoreCategory: true },
        ],
      },
      {
        year: 1993, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '4/12/1993', ignoreCategory: true },
        ],
      },
      {
        year: 1994, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '3/12/1994', ignoreCategory: true },
        ],
      },
      {
        year: 1995, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '2/12/1995', ignoreCategory: true },
        ],
      },
      {
        year: 1996, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '7/12/1996', ignoreCategory: true },
        ],
      },
      {
        year: 1997, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '6/12/1997', ignoreCategory: true },
        ],
      },
      {
        year: 1998, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '5/12/1998', ignoreCategory: true },
        ],
      },
      {
        year: 1999, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '4/12/1999', ignoreCategory: true },
        ],
      },
      {
        year: 2000, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '2/12/2000', ignoreCategory: true },
        ],
      },
      {
        year: 2001, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '1/12/2001', ignoreCategory: true },
        ],
      },
      {
        year: 2002, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '7/12/2002', ignoreCategory: true },
        ],
      },
      {
        year: 2003, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '6/12/2003', ignoreCategory: true },
        ],
      },
      {
        year: 2004, status: 'held',
        // CURATION: alternate course assumed — winner 4:10:13 and median 7:11 are far
        // inside the course record (4:33:37, 2013) and the usual ~8:20 median.
        note: 'Alternate course',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '4/12/2004', ignoreCategory: true, contingency: true, courseNote: 'alternate (bad-weather) course' },
        ],
      },
      {
        year: 2005, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '3/12/2005', ignoreCategory: true },
        ],
      },
      {
        year: 2006, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '2/12/2006', ignoreCategory: true },
        ],
      },
      {
        year: 2007, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 1988-2007.csv', sourceDate: '1/12/2007', ignoreCategory: true },
        ],
      },
      {
        year: 2008, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 2008-2021.csv', sourceDate: '6/12/2008', ignoreCategory: true },
        ],
      },
      {
        year: 2009, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 2008-2021.csv', sourceDate: '5/12/2009', ignoreCategory: true },
        ],
      },
      {
        year: 2010, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 2008-2021.csv', sourceDate: '4/12/2010', ignoreCategory: true },
        ],
      },
      {
        year: 2011, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 2008-2021.csv', sourceDate: '3/12/2011', ignoreCategory: true },
        ],
      },
      {
        year: 2012, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 2008-2021.csv', sourceDate: '1/12/2012', ignoreCategory: true },
        ],
      },
      {
        year: 2013, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Kepler Challenge', sourceFile: '_combined/All Results - 2008-2021.csv', sourceDate: '7/12/2013', ignoreCategory: true },
        ],
      },
      {
        year: 2014, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2015, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2016, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2017, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2018, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2019, status: 'held',
        // CURATION: alternate course assumed — winners 4:26:34 (2019) and 4:05:23
        // (2020) beat the course record (4:33:37, 2013); medians 7:48 / 7:18 against
        // the usual ~8:25. The Grunt's times look normal and are left as normal.
        note: 'Challenge on its alternate course',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge', contingency: true, courseNote: 'alternate (bad-weather) course' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2020, status: 'held',
        // CURATION: alternate course assumed — winners 4:26:34 (2019) and 4:05:23
        // (2020) beat the course record (4:33:37, 2013); medians 7:48 / 7:18 against
        // the usual ~8:25. The Grunt's times look normal and are left as normal.
        note: 'Challenge on its alternate course',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge', contingency: true, courseNote: 'alternate (bad-weather) course' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2021, status: 'held',
        note: 'Held 15 January 2022 (postponed from December 2021)',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge', sourceFile: '2021/Challenge Results - 2021 2022.csv' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt', sourceFile: '2021/Grunt Results - 2021 2022.csv' },
        ],
      },
      {
        year: 2022, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2023, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2024, status: 'held',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2025, status: 'held',
        // CURATION: the Challenge file stops at 300th (9:19:26) with no DNF rows —
        // probably a truncated download. Ingested as it stands; see TODO.
        note: 'Challenge: first 300 finishers only',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
      {
        year: 2026, status: 'held',
        // High winds: the alternate course (Southland Tribune, The Press, Dec 2026).
        note: 'Challenge on the alternate course (high winds)',
        courses: [
          { subEventId: 'challenge', distanceKm: 60, label: 'Challenge', contingency: true, courseNote: 'alternate (bad-weather) course' },
          { subEventId: 'grunt',     distanceKm: 27, label: 'Grunt' },
        ],
      },
    ],
  },
  {
    familySlug: 'motatapu',
    name: 'Motatapu',
    shortName: 'Motatapu',
    location: 'Wānaka to Arrowtown',
    surface: 'Trail',
    seasonMonth: 3,                 // early March
    // CURATION: first held 2005 (the event's mountain-bike race); the run
    // results on Drive start as CSVs in 2016. 2005–2015 are PDFs (see TODO).
    established: 2005,
    // CURATION: next edition date and entry link to confirm.
    nextEdition: 'March 2027',
    entryUrl: 'https://www.motatapu.com/',
    entryText: 'motatapu.com',
    blurb: 'Point to point across the high-country stations between Wānaka and Arrowtown.',
    sourceDir: 'Motatapu',
    mapX: 45, mapY: 229,            // Arrowtown, just north-east of Queenstown

    subEvents: [
      {
        id: 'ultra',
        displayName: 'Ultra',
        aliases: ['Motatapu Ultra'],
        // CURATION: distance drafted at 51 km; confirm per year.
      },
      {
        id: 'marathon',
        displayName: 'Marathon',
        aliases: ['Motatapu Marathon', 'Motatapu Off Road Marathon'],
        // CURATION: distance drafted at 42 km (trail marathon); confirm.
      },
    ],

    // CURATION: no results on Drive for 2021 or 2022 — held, cancelled
    // (COVID), or missing? No editions are drafted for them until confirmed.
    editions: [
      {
        year: 2016, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
      {
        year: 2017, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
      {
        year: 2018, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
      {
        year: 2019, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
      {
        year: 2020, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
      {
        year: 2023, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
      {
        year: 2024, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
      {
        year: 2025, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
      {
        year: 2026, status: 'held',
        courses: [
          { subEventId: 'ultra',    distanceKm: 51, label: 'Motatapu Ultra' },
          { subEventId: 'marathon', distanceKm: 42, label: 'Motatapu Marathon' },
        ],
      },
    ],
  },
  {
    familySlug: 'old-ghost-ultra',
    name: 'Old Ghost Ultra',
    shortName: 'Old Ghost',
    location: 'Lyell to Seddonville, Buller',
    surface: 'Trail',
    seasonMonth: 2,                 // February
    // CURATION: first held 2015 per public record; Drive's files start 2016.
    established: 2015,
    // CURATION: next edition date and entry link to confirm.
    nextEdition: 'February 2027',
    entryUrl: 'https://www.oldghostultra.com/',
    entryText: 'oldghostultra.com',
    blurb: 'The length of the Old Ghost Road, from the Lyell gold-rush site over the tops to the Mokihinui River.',
    sourceDir: 'Old Ghost Ultra',
    mapX: 68, mapY: 168,            // Buller, north-east of Westport

    subEvents: [
      {
        id: 'ultra',
        displayName: 'Ultra',
        aliases: ['Old Ghost Ultra', 'OGU'],
        // CURATION: distance drafted at the published 85 km.
      },
    ],

    // CURATION: no results on Drive for 2022 — held, cancelled (COVID), or missing?
    editions: [
      {
        year: 2016, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU', sourceFile: '2016/All Results - 2016.pdf', pdfReader: 'oldGhost' },
        ],
      },
      {
        year: 2017, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU', sourceFile: '2017/All Results - 2017.pdf', pdfReader: 'oldGhost' },
        ],
      },
      {
        year: 2018, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU' },
        ],
      },
      {
        year: 2019, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU' },
        ],
      },
      {
        year: 2020, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU' },
        ],
      },
      {
        year: 2021, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU' },
        ],
      },
      {
        year: 2023, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU' },
        ],
      },
      {
        year: 2024, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU' },
        ],
      },
      {
        year: 2025, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU' },
        ],
      },
      {
        year: 2026, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 85, label: 'OGU' },
        ],
      },
    ],
  },
  {
    familySlug: 'crater-rim-ultra',
    name: 'Crater Rim Ultra',
    shortName: 'Crater Rim',
    location: 'Port Hills, Christchurch',
    surface: 'Trail',
    seasonMonth: 10,                // October
    // CURATION: first year to confirm — Drive also holds "All Results" PDFs
    // for 2007–2016 (not ingested; see TODO).
    established: 2007,
    // CURATION: next edition date and entry link to confirm.
    nextEdition: 'October 2027',
    entryUrl: 'https://www.craterrimultra.co.nz/',
    entryText: 'craterrimultra.co.nz',
    blurb: 'Along the rim of the old volcano above Christchurch and Lyttelton Harbour.',
    sourceDir: 'Crater Rim Ultra',
    mapX: 74, mapY: 206,            // Port Hills, south-east of Christchurch

    subEvents: [
      {
        id: '80k',
        displayName: '80K',
        aliases: ['Crater Rim 80K'],
        oneOff: true,               // CURATION: held 2023 only on Drive — confirm.
      },
      {
        id: '53k',
        displayName: '53K',
        aliases: ['Crater Rim 50K', 'Crater Rim Ultra'],
        // CURATION: 50K (2017–18) and 53K (2019 on) drafted as one lineage.
      },
      {
        id: '30k',
        displayName: '30K',
        aliases: [],
      },
      {
        id: '22k',
        displayName: '22K',
        aliases: ['Crater Rim 21K'],
        // CURATION: 21K (2017–19) and 22K (2020 on) drafted as one lineage.
      },
    ],

    // CURATION: no 2021 files on Drive — held, cancelled (COVID), or missing?
    editions: [
      {
        year: 2017, status: 'held',
        courses: [
          { subEventId: '53k', distanceKm: 50, label: '50K' },
          { subEventId: '22k', distanceKm: 21, label: '21K' },
        ],
      },
      {
        year: 2018, status: 'held',
        courses: [
          { subEventId: '53k', distanceKm: 50, label: '50K' },
          { subEventId: '30k', distanceKm: 30, label: '30K' },
          { subEventId: '22k', distanceKm: 21, label: '21K' },
        ],
      },
      {
        year: 2019, status: 'held',
        courses: [
          { subEventId: '53k', distanceKm: 53, label: '53K' },
          { subEventId: '30k', distanceKm: 30, label: '30K' },
          { subEventId: '22k', distanceKm: 21, label: '21K' },
        ],
      },
      {
        year: 2020, status: 'held',
        courses: [
          { subEventId: '53k', distanceKm: 53, label: '53K' },
          { subEventId: '30k', distanceKm: 30, label: '30K' },
          { subEventId: '22k', distanceKm: 22, label: '22K' },
        ],
      },
      {
        year: 2022, status: 'held',
        courses: [
          { subEventId: '53k', distanceKm: 53, label: '53K' },
          { subEventId: '30k', distanceKm: 30, label: '30K' },
          { subEventId: '22k', distanceKm: 22, label: '22K' },
        ],
      },
      {
        year: 2023, status: 'held',
        courses: [
          { subEventId: '80k', distanceKm: 80, label: '80K' },
          { subEventId: '53k', distanceKm: 53, label: '53K' },
          { subEventId: '30k', distanceKm: 30, label: '30K' },
          { subEventId: '22k', distanceKm: 22, label: '22K' },
        ],
      },
      {
        year: 2024, status: 'held',
        courses: [
          { subEventId: '53k', distanceKm: 53, label: '53K' },
          { subEventId: '30k', distanceKm: 30, label: '30K' },
          { subEventId: '22k', distanceKm: 22, label: '22K' },
        ],
      },
      {
        year: 2025, status: 'held',
        courses: [
          { subEventId: '53k', distanceKm: 53, label: '53K' },
          { subEventId: '30k', distanceKm: 30, label: '30K' },
          { subEventId: '22k', distanceKm: 22, label: '22K' },
        ],
      },
      {
        year: 2026, status: 'held',
        courses: [
          { subEventId: '53k', distanceKm: 53, label: '53K' },
          { subEventId: '30k', distanceKm: 30, label: '30K' },
          { subEventId: '22k', distanceKm: 22, label: '22K' },
        ],
      },
    ],
  },
  {
    familySlug: 'race-tekapo',
    name: 'Race Tekapo',
    shortName: 'Tekapo',
    location: 'Lake Tekapo, Canterbury',
    surface: 'Trail',
    seasonMonth: 9,                 // September
    established: 2022,
    // CURATION: next edition date and entry link to confirm.
    nextEdition: 'September 2027',
    entryUrl: 'https://www.racetekapo.co.nz/',
    entryText: 'racetekapo.co.nz',
    blurb: 'Lakeside and high-country trails around Takapō in the Mackenzie Basin.',
    sourceDir: 'Race Tekapo',
    mapX: 55, mapY: 214,            // Mackenzie Basin, inland Canterbury

    // CURATION: distances are the event names; measured lengths to confirm.
    subEvents: [
      { id: '50k', displayName: '50K', aliases: ['Race Tekapo 50K'] },
      { id: '32k', displayName: '32K', aliases: ['Race Tekapo 32K'] },
      { id: '21k', displayName: '21K', aliases: ['Race Tekapo 21K'] },
      { id: '16k', displayName: '16K', aliases: ['Race Tekapo 16K'] },
      { id: '12k', displayName: '12K', aliases: ['Race Tekapo 12K'] },
    ],

    editions: [
      {
        year: 2022, status: 'held',
        courses: [
          { subEventId: '50k', distanceKm: 50, label: '50K' },
          { subEventId: '32k', distanceKm: 32, label: '32K' },
          { subEventId: '21k', distanceKm: 21, label: '21K' },
          { subEventId: '12k', distanceKm: 12, label: '12K' },
        ],
      },
      {
        year: 2023, status: 'held',
        courses: [
          { subEventId: '50k', distanceKm: 50, label: '50K' },
          { subEventId: '32k', distanceKm: 32, label: '32K' },
          { subEventId: '21k', distanceKm: 21, label: '21K' },
          { subEventId: '12k', distanceKm: 12, label: '12K' },
        ],
      },
      {
        // CURATION: Drive has no 32K CSV for 2024; the register links the 32K results (sportsplits events/2, labelled "50K").
        year: 2024, status: 'held',
        courses: [
          { subEventId: '50k', distanceKm: 50, label: '50K' },
          { subEventId: '21k', distanceKm: 21, label: '21K' },
          { subEventId: '16k', distanceKm: 16, label: '16K' },
          { subEventId: '12k', distanceKm: 12, label: '12K' },
        ],
      },
      {
        year: 2025, status: 'held',
        courses: [
          { subEventId: '50k', distanceKm: 50, label: '50K' },
          { subEventId: '32k', distanceKm: 32, label: '32K' },
          { subEventId: '21k', distanceKm: 21, label: '21K' },
          { subEventId: '16k', distanceKm: 16, label: '16K' },
          { subEventId: '12k', distanceKm: 12, label: '12K' },
        ],
      },
      {
        year: 2026, status: 'held',
        courses: [
          { subEventId: '50k', distanceKm: 50, label: '50K' },
          { subEventId: '32k', distanceKm: 32, label: '32K' },
          { subEventId: '21k', distanceKm: 21, label: '21K' },
          { subEventId: '16k', distanceKm: 16, label: '16K' },
          { subEventId: '12k', distanceKm: 12, label: '12K' },
        ],
      },
    ],
  },
  {
    familySlug: 'wuu2k',
    name: 'WUU2K',
    shortName: 'WUU2K',
    location: 'Wellington',
    surface: 'Trail',
    seasonMonth: 7,                 // July
    // 2016 is on Drive as a PDF of separate women's and men's tables with no
    // overall place — not ingested (see TODO).
    established: 2016,
    // CURATION: next edition (register: 17 July 2027) and entry link to confirm.
    nextEdition: 'July 2027',
    entryUrl: 'https://www.wuu2k.co.nz/',
    entryText: 'wuu2k.co.nz',
    blurb: 'Wellington Urban Ultra: the city\'s town belt, ridgelines and south-coast hills.',
    sourceDir: 'WUU2K',
    mapX: 88, mapY: 159,            // Wellington, beside the road marathon's dot

    subEvents: [
      {
        id: 'ultra',
        displayName: '65K',
        aliases: ['WUU2K 62K', 'WUU2K 62km Ultra Marathon', 'WUU2K 60km'],
        // CURATION: 62K (2017–22) and 65K (2026) drafted as one lineage.
      },
      {
        id: 'marathon',
        displayName: '45K',
        aliases: ['WUU2K 43K', 'WUU2K 42km Trail Marathon', 'WUU2K 42km'],
        // CURATION: 42 km (2017), 43K (2018–22) and 45K (2026) drafted as one lineage.
      },
      {
        id: '21k',
        displayName: '21K',
        aliases: ['WUU2K 21K'],
      },
    ],

    // CURATION: Drive has nothing for 2020 or 2023–2025 (held? cancelled?),
    // and only the 21K for 2021.
    editions: [
      {
        year: 2017, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 62, label: '62km Ultra Marathon',
            sourceFile: '2017/All Results - 2017.pdf', pdfReader: 'wuu2k', pdfEvent: '62km Ultra Marathon' },
          { subEventId: 'marathon', distanceKm: 42, label: '42km Trail Marathon',
            sourceFile: '2017/All Results - 2017.pdf', pdfReader: 'wuu2k', pdfEvent: '42km Trail Marathon' },
        ],
      },
      {
        year: 2018, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 62, label: '62K' },
          { subEventId: 'marathon', distanceKm: 43, label: '43K' },
        ],
      },
      {
        year: 2019, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 62, label: '62K' },
          { subEventId: 'marathon', distanceKm: 43, label: '43K' },
        ],
      },
      {
        year: 2021, status: 'held',
        courses: [
          { subEventId: '21k', distanceKm: 21, label: '21K' },
        ],
      },
      {
        year: 2022, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 62, label: '62K' },
          { subEventId: 'marathon', distanceKm: 43, label: '43K' },
          { subEventId: '21k', distanceKm: 21, label: '21K' },
        ],
      },
      {
        year: 2026, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 65, label: '65K' },
          { subEventId: 'marathon', distanceKm: 45, label: '45K' },
          { subEventId: '21k', distanceKm: 21, label: '21K' },
        ],
      },
    ],
  },
  {
    familySlug: 'ring-of-fire',
    name: 'Ring of Fire',
    shortName: 'Ring of Fire',
    location: 'Tongariro National Park',
    surface: 'Trail',
    seasonMonth: 3,                 // March
    // CURATION: first year to confirm; Drive's CSVs start in 2018.
    established: 2018,
    // CURATION: next edition (register: 21 March 2027) and entry link to confirm.
    nextEdition: 'March 2027',
    entryUrl: 'https://www.ringoffire.nz/',
    entryText: 'ringoffire.nz',
    blurb: 'Around the volcanoes of Tongariro National Park: Ruapehu, Ngāuruhoe and Tongariro.',
    sourceDir: 'Ring of Fire',
    mapX: 99, mapY: 117,            // Tongariro, south of Lake Taupō

    subEvents: [
      {
        id: 'ultra',
        displayName: '72K',
        aliases: ['Ring of Fire 70K'],
        // CURATION: 70K (2018) and 72K (2019) drafted as one lineage.
      },
      { id: '50k', displayName: '50K', aliases: ['Ring of Fire 50K'] },
      { id: '24k', displayName: '24K', aliases: ['Ring of Fire 24K'] },
    ],

    // CURATION: 2023 and 2026 are on Drive as PDFs not ingested (a live
    // snapshot, and category-only places); nothing for 2020–22 or 2024–25.
    editions: [
      {
        year: 2018, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 70, label: '70K' },
          { subEventId: '50k', distanceKm: 50, label: '50K' },
        ],
      },
      {
        year: 2019, status: 'held',
        courses: [
          { subEventId: 'ultra', distanceKm: 72, label: '72K' },
          { subEventId: '50k', distanceKm: 50, label: '50K' },
          { subEventId: '24k', distanceKm: 24, label: '24K' },
        ],
      },
    ],
  },
];

/**
 * Canonical results-file name for a course instance. Derived (never authored)
 * so the converter, the canon build, and the app can't disagree about naming:
 *   results-{familySlug}-{subEventId}-{year}.json
 * subEventId occupies the slot road file keys use for distId.
 * @param {string} familySlug
 * @param {string} subEventId
 * @param {number} year
 */
export function trailResultsFile(familySlug, subEventId, year) {
  return `results-${familySlug}-${subEventId}-${year}.json`;
}

/**
 * File-key → metadata for every (family, sub-event) pair, in the exact shape
 * buildAthleteCanon.mjs / build-search-index.mjs key their FILE_META /
 * RACE_LABELS maps (filename minus "results-" prefix and "-YYYY.json" suffix).
 * `distByYear` carries the real measured distance per year so athlete rows can
 * show honest per-year distances; `label` is era-stable for canon/search
 * (recordIds + rebrand continuity live on subEventId, not the label).
 */
export function trailFileMeta() {
  /** @type {Record<string, { label: string, raceSlug: string, distId: string, trail: true, seasonMonth?: number, distByYear: Record<number, number> }>} */
  const meta = {};
  for (const fam of TRAIL_EVENT_FAMILIES) {
    for (const sub of fam.subEvents) {
      const key = `${fam.familySlug}-${sub.id}`;
      /** @type {Record<number, number>} */
      const distByYear = {};
      for (const ed of fam.editions) {
        for (const ci of ed.courses) {
          if (ci.subEventId === sub.id) distByYear[ed.year] = ci.distanceKm;
        }
      }
      meta[key] = {
        label: `${fam.shortName} ${sub.displayName}`,
        raceSlug: fam.familySlug,
        distId: sub.id,
        trail: true,
        seasonMonth: fam.seasonMonth,
        distByYear,
      };
    }
  }
  return meta;
}
