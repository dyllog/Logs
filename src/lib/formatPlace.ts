/** A place as shown: "=12" when it is shared with another runner (a tie). */
export function fmtPlace(place: number | undefined, tied: boolean): string {
  if (place === undefined) return '—';
  return `${tied ? '=' : ''}${place.toLocaleString()}`;
}
