/**
 * Where each race is, for the /races map and each race page's locator.
 *
 * Shared by the app (src/components/NZMap.tsx) and the generate pipeline
 * (scripts/auditRaceRegistry.mjs), so a race page without a map position
 * fails the build instead of silently losing its dot.
 *
 * PLACES are positions in the map's 200×269 viewBox (Natural Earth coastline,
 * transverse Mercator centred on 173°E). The first eight came with the design
 * handoff; the rest were placed by a least-squares fit of that projection to
 * them (residuals under 1 px). To add a place, fit its longitude and latitude
 * the same way, or copy a nearby town's position.
 *
 * ADDING A RACE: one line in PLACE_OF, plus a PLACES entry if its town is new.
 */

/** @type {Record<string, { x: number, y: number }>} */
export const PLACES = {
  Kerikeri:       { x: 128.9, y: 50.1 },
  Auckland:       { x: 140.7, y: 80.5 },
  Huntly:         { x: 146.4, y: 94.0 },
  Hamilton:       { x: 148.1, y: 98.3 },
  Cambridge:      { x: 150.8, y: 100.3 },
  'Mt Maunganui': { x: 161.5, y: 95.9 },
  Rotorua:        { x: 162.2, y: 105.2 },
  Taupō:          { x: 159.2, y: 115.4 },
  Tongariro:      { x: 151.1, y: 124.7 },
  Napier:         { x: 170.8, y: 130.8 },
  Whanganui:      { x: 143.7, y: 138.0 },
  Wellington:     { x: 139.4, y: 163.5 },
  Nelson:         { x: 117.5, y: 163.4 },
  Blenheim:       { x: 126.4, y: 167.1 },
  Westport:       { x: 94.9,  y: 171.4 },
  Lyell:          { x: 100.9, y: 172.7 },
  Kaikōura:       { x: 123.8, y: 184.0 },
  Christchurch:   { x: 109.5, y: 205.1 },
  Ashburton:      { x: 97.6,  y: 212.4 },
  'Lake Tekapo':  { x: 80.5,  y: 214.5 },
  Wānaka:         { x: 63.0,  y: 228.0 },
  Queenstown:     { x: 57.1,  y: 234.6 },
  'Te Anau':      { x: 45.2,  y: 242.0 },
  Dunedin:        { x: 82.0,  y: 250.3 },
};

/** Race slug → place. @type {Record<string, string>} */
export const PLACE_OF = {
  'kerikeri-half-marathon': 'Kerikeri',
  'auckland-marathon': 'Auckland', 'coatesville-half-marathon': 'Auckland', 'devonport-half-marathon': 'Auckland',
  'maraetai-half-marathon': 'Auckland', 'omaha-half-marathon': 'Auckland', 'onehunga-half-marathon': 'Auckland',
  'orewa-half-marathon': 'Auckland', 'tamaki-river-half-marathon': 'Auckland', 'waterfront-half-marathon': 'Auckland',
  'north-shore-marathon': 'Auckland',
  'huntly-half-marathon': 'Huntly',
  'hamilton-half-marathon': 'Hamilton', 'kirikiriroa-marathon': 'Hamilton',
  'cambridge-half-marathon': 'Cambridge',
  'mount-maunganui-half-marathon': 'Mt Maunganui',
  'rotorua-marathon': 'Rotorua', 'tarawera-ultra': 'Rotorua',
  'taupo-marathon': 'Taupō',
  'ring-of-fire': 'Tongariro',
  'hawkes-bay-marathon': 'Napier',
  'whanganui-three-bridges-marathon': 'Whanganui',
  'wellington-marathon': 'Wellington', 'wuu2k': 'Wellington',
  'nelson-half-marathon': 'Nelson',
  'saint-clair-vineyard-half-marathon': 'Blenheim',
  'buller-gorge-marathon': 'Westport',
  'old-ghost-ultra': 'Lyell',
  'kaikoura-marathon': 'Kaikōura',
  'dunedin-marathon': 'Dunedin',
  'christchurch-marathon': 'Christchurch', 'crater-rim-ultra': 'Christchurch',
  'south-island-half-marathon': 'Ashburton',
  'race-tekapo': 'Lake Tekapo',
  'motatapu': 'Wānaka',
  'queenstown-marathon': 'Queenstown',
  'kepler-challenge': 'Te Anau',
};
