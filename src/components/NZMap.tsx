// NZMap — event locations for the Race Archive hero.
//
// Coastline: Natural Earth 1:110m (public domain), transverse Mercator centred on 173°E,
// baked to a 200×269 viewBox. Event dots are grouped by place. Hovering or focusing a
// place updates the caption; clicking it (or Enter/Space) selects it, and the page
// filters its table to that place.

import { useState } from 'react';

const LAND =
  'M169.9,141.5L164.1,151.4L156.6,163.9L145.6,171.0L143.3,166.1L137.5,163.3L146.0,148.1L141.6,137.7L126.2,130.0L126.7,123.2L137.3,116.8L140.0,102.5L139.6,90.4L133.7,77.8L134.2,74.5L127.1,66.7L115.2,50.1L108.7,36.9L114.5,35.4L122.8,45.8L134.7,50.8L138.7,67.5L149.2,87.4L149.7,74.6L156.4,79.9L158.2,94.1L169.9,100.6L179.8,102.6L188.6,95.9L196,98.5L191.4,114.8L186.4,125.5L175.3,124.6L171.2,130.1L172.2,138.1Z' +
  'M69.3,206.4L80.6,196.2L88.6,186.3L94.4,172.3L99.7,167.5L101.6,157.0L111.5,148.3L114.7,156.3L117.8,164.0L127.9,156.5L131.9,164.4L131.8,172.3L126.5,180.9L117.4,194.6L110.4,202.1L115.5,211.1L105.1,211.3L93.7,218.5L90.3,230.9L83.4,249.9L73.5,258.6L67.3,264.2L55.5,264.5L46.8,258.8L32.7,258.5L30,251.9L35.9,237.5L51.4,217.9L59.9,214.0Z';

const LATS: [string, number][] = [['35°S', 45.7], ['40°S', 139.1], ['45°S', 232.5]];

// Projected positions per place (same projection as LAND). The first eight came
// with the design handoff; the rest were placed by a least-squares fit of that
// projection to those eight (residuals < 0.3).
const PLACES: Record<string, { x: number; y: number }> = {
  Kerikeri:       { x: 128.9, y: 50.1 },
  Auckland:       { x: 140.7, y: 80.5 },
  Huntly:         { x: 146.4, y: 94.0 },
  Hamilton:       { x: 148.1, y: 98.3 },
  Cambridge:      { x: 150.8, y: 100.3 },
  'Mt Maunganui': { x: 161.5, y: 95.9 },
  Rotorua:        { x: 162.2, y: 105.2 },
  Taupō:          { x: 159.2, y: 115.4 },
  Napier:         { x: 170.8, y: 130.8 },
  Whanganui:      { x: 143.7, y: 138.0 },
  Wellington:     { x: 139.4, y: 163.5 },
  Nelson:         { x: 117.5, y: 163.4 },
  Blenheim:       { x: 126.4, y: 167.1 },
  Westport:       { x: 94.9,  y: 171.4 },
  Kaikōura:       { x: 123.8, y: 184.0 },
  Christchurch:   { x: 109.5, y: 205.1 },
  Ashburton:      { x: 97.6,  y: 212.4 },
  Queenstown:     { x: 57.1,  y: 234.6 },
};

// Race slug → place. Add a line here when a new race is ingested.
export const PLACE_OF: Record<string, string> = {
  'kerikeri-half-marathon': 'Kerikeri',
  'auckland-marathon': 'Auckland', 'coatesville-half-marathon': 'Auckland', 'devonport-half-marathon': 'Auckland',
  'maraetai-half-marathon': 'Auckland', 'omaha-half-marathon': 'Auckland', 'onehunga-half-marathon': 'Auckland',
  'orewa-half-marathon': 'Auckland', 'tamaki-river-half-marathon': 'Auckland', 'waterfront-half-marathon': 'Auckland',
  'mount-maunganui-half-marathon': 'Mt Maunganui',
  'rotorua-marathon': 'Rotorua', 'tarawera-ultra': 'Rotorua',
  'hawkes-bay-marathon': 'Napier',
  'wellington-marathon': 'Wellington',
  'christchurch-marathon': 'Christchurch',
  'queenstown-marathon': 'Queenstown',
  'huntly-half-marathon': 'Huntly',
  'taupo-marathon': 'Taupō',
  'whanganui-three-bridges-marathon': 'Whanganui',
  'saint-clair-vineyard-half-marathon': 'Blenheim',
  'north-shore-marathon': 'Auckland',
  'hamilton-half-marathon': 'Hamilton', 'kirikiriroa-marathon': 'Hamilton',
  'cambridge-half-marathon': 'Cambridge',
  'nelson-half-marathon': 'Nelson',
  'buller-gorge-marathon': 'Westport',
  'kaikoura-marathon': 'Kaikōura',
  'south-island-half-marathon': 'Ashburton',
};

/**
 * Static locator for a single race — the race page's nameplate "portrait".
 * Every archived place is drawn faint for context; this race's place is the
 * one accent pin, labelled.
 */
export function NZLocator({ slug }: { slug: string }) {
  const here = PLACE_OF[slug];
  const pin = here ? PLACES[here] : undefined;
  const others = Object.entries(PLACES).filter(([n]) => n !== here);
  const labelLeft = pin ? pin.x > 120 : false;
  return (
    <svg className="nzloc" viewBox="0 0 200 269" role="img"
         aria-label={here ? `Map of New Zealand marking ${here}` : 'Map of New Zealand'}>
      {LATS.map(([t, y]) => (
        <g key={t} aria-hidden="true">
          <line className="nzmap-grat" x1="0" x2="200" y1={y} y2={y} />
          <text className="nzmap-tick" x="2" y={y - 4}>{t}</text>
        </g>
      ))}
      <path className="nzmap-land" d={LAND} aria-hidden="true" />
      {others.map(([n, p]) => <circle key={n} className="nzloc-other" cx={p.x} cy={p.y} r={1.6} />)}
      {pin && (
        <g>
          <circle className="nzmap-ring" cx={pin.x} cy={pin.y} r={7} />
          <circle className="nzmap-dot" cx={pin.x} cy={pin.y} r={3} />
          <text className="nzloc-lbl" x={pin.x + (labelLeft ? -11 : 11)} y={pin.y + 3}
                textAnchor={labelLeft ? 'end' : 'start'}>{here}</text>
        </g>
      )}
    </svg>
  );
}

interface Props {
  races: { slug: string }[];
  selected?: string | null;
  onSelect?: (place: string | null) => void;
}

const plural = (n: number) => `${n} event${n === 1 ? '' : 's'}`;

export default function NZMap({ races, selected = null, onSelect }: Props) {
  const [hover, setHover] = useState<string | null>(null);

  const counts = new Map<string, number>();
  races.forEach(r => {
    const p = PLACE_OF[r.slug];
    if (p && PLACES[p]) counts.set(p, (counts.get(p) ?? 0) + 1);
  });
  // North to south, so keyboard tab order follows the map.
  const places = [...counts.entries()].sort((a, b) => PLACES[a[0]].y - PLACES[b[0]].y);

  const shown = hover ?? selected;
  const toggle = (name: string) => onSelect?.(selected === name ? null : name);

  return (
    <figure className="nzmap">
      <svg viewBox="0 0 200 269" width="200" height="269" role="group" aria-label="Map of New Zealand showing event locations">
        {LATS.map(([t, y]) => (
          <g key={t} aria-hidden="true">
            <line className="nzmap-grat" x1="0" x2="200" y1={y} y2={y} />
            <text className="nzmap-tick" x="0" y={y - 4}>{t}</text>
          </g>
        ))}
        <path className="nzmap-land" d={LAND} aria-hidden="true" />
        {places.map(([name, n]) => {
          const { x, y } = PLACES[name];
          const on = hover === name || selected === name;
          return (
            <g
              key={name}
              className={`nzmap-loc${on ? ' on' : ''}${selected === name ? ' sel' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selected === name}
              aria-label={`${name}, ${plural(n)}`}
              onMouseEnter={() => setHover(name)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(name)}
              onBlur={() => setHover(null)}
              onClick={() => toggle(name)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(name); }
                if (e.key === 'Escape' && selected) onSelect?.(null);
              }}
            >
              {n > 1 && <circle className="nzmap-ring" cx={x} cy={y} r={3 + Math.sqrt(n) * 1.6} />}
              <circle className="nzmap-dot" cx={x} cy={y} r={2.4} />
              <circle className="nzmap-hit" cx={x} cy={y} r={9} />
            </g>
          );
        })}
      </svg>
      <figcaption className="nzmap-cap">
        <span>{shown ?? 'Event locations'}</span>
        <span>{shown ? plural(counts.get(shown) ?? 0) : `${places.length} places`}</span>
      </figcaption>
    </figure>
  );
}
