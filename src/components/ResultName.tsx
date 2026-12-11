import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { titleCaseName } from '@/lib/nameCase';
import { asPublished, type StatusRow as Row } from '@/lib/asPublished';

/**
 * The name cell of a results table, with the status layer made visible
 * (src/lib/resultStatus.mjs, docs/proposal-result-corrections.md):
 *
 *   withheld     "Name withheld · bib 754": never a link, never title-cased
 *   corrected    the corrected name; the published one on hover
 *   unverified   an "Unverified" tag, explained on the Methodology page: the
 *                result stands in the table but is not a record or a PB
 */
export function ResultName({ r, slug, onClick, linkStyle }: {
  r: Row;
  slug: string | null | undefined;
  onClick?: () => void;
  linkStyle?: CSSProperties;
}) {
  const title = asPublished(r, 'name');
  const name = r.withheld ? r.name : titleCaseName(r.name);
  return (
    <>
      {slug && !r.withheld
        ? <Link to={`/athletes/${slug}`} onClick={onClick} className="res-name" style={linkStyle} title={title}>{name}</Link>
        : <span className={`res-name${r.withheld ? ' res-withheld' : ''}`} title={title}>{name}</span>}
      {r.unverified && (
        <span
          className="tag res-unverified"
          title="Unverified: this result is queried and needs checking before it can count as a record or a PB. Know the right result? See Methodology."
        >
          Unverified
        </span>
      )}
    </>
  );
}
