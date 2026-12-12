// The /races index, derived from what the site actually has pages for.
//
// Every road race in RACE_META and every trail family in TRAIL_FAMILIES gets a
// row, so a race added to the archive appears here with no further step, and
// the count matches the home page's "races tracked" (scripts/computeSiteStats).
//
// INDEX_NOTES holds what the data cannot say: the founding year, the total
// editions held (including years before the archive's results begin), a short
// tagline and the index location. A race without notes still appears, with
// its first year on file, editions on file, and its epithet or blurb.

import { RACE_META, type RaceMeta } from './raceMeta';
import { TRAIL_FAMILIES, type TrailEventFamily } from './trailEventConfig';

export type RaceCat = 'road' | 'trail' | 'ultra';

export interface RaceIndexEntry {
  name: string;
  slug: string;
  location: string;
  date: string;
  distances: string[];
  surface: string;
  since: number;
  editions: number;
  tagline: string;
  cat: RaceCat;
}

type Notes = Partial<Omit<RaceIndexEntry, 'name' | 'slug' | 'distances'>>;

const INDEX_NOTES: Record<string, Notes> = {
  "auckland-marathon": {location: "Auckland",date: "31 Oct 2027",surface: "Road",since: 1992,editions: 34,tagline: "New Zealand's largest field marathon.",cat: "road"},
  "christchurch-marathon": {location: "Christchurch",date: "18 Apr 2027",surface: "Road",since: 2007,editions: 19,tagline: "South Island's premier marathon.",cat: "road"},
  "coatesville-half-marathon": {location: "Coatesville, Rodney",date: "14 Feb 2027",surface: "Road & trail",since: 2011,editions: 14,tagline: "Scenic countryside run through Rodney.",cat: "road"},
  "devonport-half-marathon": {location: "Devonport",date: "2027",surface: "Mixed",since: 2015,editions: 12,tagline: "Harbour views and rolling climbs.",cat: "road"},
  "hawkes-bay-marathon": {location: "Napier",date: "15 May 2027",surface: "Road",since: 2016,editions: 10,tagline: "Flat and fast along the coast.",cat: "road"},
  "kerikeri-half-marathon": {location: "Kerikeri, Northland",date: "2027",surface: "Road",since: 2003,editions: 22,tagline: "Bay of Islands running classic.",cat: "road"},
  "maraetai-half-marathon": {location: "Maraetai Beach",date: "14 Mar 2027",surface: "Road",since: 2019,editions: 8,tagline: "Coastal run on Auckland's eastern shore.",cat: "road"},
  "mount-maunganui-half-marathon": {location: "Mount Maunganui, Bay of Plenty",date: "28 Aug 2027",surface: "Road",since: 2016,editions: 10,tagline: "Ocean and harbour course at the Mount.",cat: "road"},
  "omaha-half-marathon": {location: "Omaha Beach, Rodney",date: "2027",surface: "Road",since: 2015,editions: 12,tagline: "Beach, estuary and farmland.",cat: "road"},
  "onehunga-half-marathon": {location: "Onehunga, Auckland",date: "2027",surface: "Road",since: 2021,editions: 6,tagline: "Auckland inner-city half marathon.",cat: "road"},
  "orewa-half-marathon": {location: "Orewa, Auckland",date: "2027",surface: "Road",since: 2021,editions: 6,tagline: "North Shore coastal road race.",cat: "road"},
  "queenstown-marathon": {location: "Queenstown",date: "13 Nov 2027",surface: "Mixed",since: 2014,editions: 13,tagline: "Scenic alpine marathon through Queenstown.",cat: "road"},
  "rotorua-marathon": {location: "Rotorua",date: "1 May 2027",surface: "Road",since: 1967,editions: 59,tagline: "New Zealand's oldest marathon.",cat: "road"},
  "tamaki-river-half-marathon": {location: "Panmure, Auckland",date: "2027",surface: "Road",since: 2021,editions: 6,tagline: "East Auckland riverside course.",cat: "road"},
  "tarawera-ultra": {location: "Rotorua",date: "13–14 Feb 2027",surface: "Trail",since: 2009,editions: 14,tagline: "New Zealand's flagship trail ultra.",cat: "ultra"},
  "waterfront-half-marathon": {location: "Auckland",date: "11 Apr 2027",surface: "Road",since: 2018,editions: 8,tagline: "Auckland waterfront and Tāmaki Estuary.",cat: "road"},
  "wellington-marathon": {location: "Wellington",date: "4 Jul 2027",surface: "Road",since: 1996,editions: 29,tagline: "Capital city course with harbour views.",cat: "road"},
  "buller-gorge-marathon": {location: "Westport",date: "13 Feb 2027",surface: "Road",since: 1983,editions: 4,tagline: "West Coast marathon run near Westport since 1983.",cat: "road"},
  "cambridge-half-marathon": {location: "Cambridge, Waikato",date: "—",surface: "Road",since: 2011,editions: 11,tagline: "Waikato town half marathon.",cat: "road"},
  "hamilton-half-marathon": {location: "Hamilton",date: "14 Mar 2027",surface: "Road",since: 2024,editions: 3,tagline: "Hamilton Gardens and the Waikato River banks.",cat: "road"},
  "huntly-half-marathon": {location: "Huntly, Waikato",date: "16 May 2027",surface: "Road & trail",since: 1981,editions: 6,tagline: "New Zealand's longest-running standalone half marathon.",cat: "road"},
  "kaikoura-marathon": {location: "Kaikōura",date: "—",surface: "Road",since: 2019,editions: 5,tagline: "The Whale Run, on the Kaikōura coast.",cat: "road"},
  "kirikiriroa-marathon": {location: "Hamilton",date: "—",surface: "Road",since: 2016,editions: 8,tagline: "Kirikiriroa is the Māori name for Hamilton.",cat: "road"},
  "nelson-half-marathon": {location: "Saxton Field, Nelson",date: "—",surface: "Road",since: 2017,editions: 8,tagline: "The Nelson Half Festival of Running.",cat: "road"},
  "north-shore-marathon": {location: "North Shore, Auckland",date: "29 Aug 2027",surface: "Road",since: 2007,editions: 7,tagline: "Marathon on Auckland's North Shore.",cat: "road"},
  "saint-clair-vineyard-half-marathon": {location: "Blenheim, Marlborough",date: "1 May 2027",surface: "Mixed",since: 2007,editions: 18,tagline: "Vineyard rows, stop banks and river tracks.",cat: "road"},
  "south-island-half-marathon": {location: "Ashburton, Canterbury",date: "—",surface: "Road",since: 2017,editions: 9,tagline: "Mid-Canterbury half marathon in Ashburton.",cat: "road"},
  "dunedin-marathon": {location: "Dunedin",date: "12 Sep 2027",surface: "Road",since: 1979,editions: 46,tagline: "Ōtepoti's marathon, run since 1979.",cat: "road"},
  "taupo-marathon": {location: "Taupō",date: "7 Aug 2027",surface: "Road",since: 2019,editions: 8,tagline: "Lake Taupō shoreline and the Great Lake Pathway.",cat: "road"},
  "whanganui-three-bridges-marathon": {location: "Whanganui",date: "2027",surface: "Road",since: 2016,editions: 9,tagline: "Along the Whanganui River banks from Kowhai Park.",cat: "road"},
};

const firstSentence = (s?: string) => {
  if (!s) return '';
  const m = /^.*?[.!?](?=\s|$)/.exec(s.trim());
  return m ? m[0] : s.trim();
};

function roadEntry(m: RaceMeta): RaceIndexEntry {
  const n = INDEX_NOTES[m.slug] ?? {};
  const years = [...new Set(m.distances.flatMap(d => d.stats.map(s => s.year)))].sort((a, b) => a - b);
  return {
    name: m.title,
    slug: m.slug,
    location: n.location ?? m.location,
    date: m.nextEdition ?? n.date ?? '—',
    distances: m.distances.map(d => d.distLabel),
    surface: n.surface ?? 'Road',
    since: n.since ?? years[0] ?? 0,
    editions: n.editions ?? years.length,
    tagline: n.tagline ?? firstSentence(m.epithet ?? m.secondaryBody),
    cat: n.cat ?? 'road',
  };
}

function trailEntry(f: TrailEventFamily): RaceIndexEntry {
  const n = INDEX_NOTES[f.familySlug] ?? {};
  const held = f.editions.filter(e => e.status === 'held');
  const latest = held[held.length - 1];
  const kms = [...new Set((latest?.courses ?? []).map(c => c.distanceKm))].sort((a, b) => b - a);
  return {
    name: f.name,
    slug: f.familySlug,
    location: n.location ?? f.location,
    date: f.nextEdition ?? n.date ?? '—',
    distances: kms.map(k => `${k} km`),
    surface: n.surface ?? 'Trail',
    since: n.since ?? f.established ?? held[0]?.year ?? 0,
    editions: n.editions ?? held.length,
    tagline: n.tagline ?? firstSentence(f.blurb),
    cat: n.cat ?? (kms[0] > 42.2 ? 'ultra' : 'trail'),
  };
}

export const RACE_INDEX: RaceIndexEntry[] = [
  ...RACE_META.map(roadEntry),
  ...TRAIL_FAMILIES.map(trailEntry),
];
