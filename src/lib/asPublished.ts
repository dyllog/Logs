import type { ResultStatusFields } from '@/data/logsDataExt';

/** A results row as the status layer leaves it (src/lib/resultStatus.mjs). */
export type StatusRow = ResultStatusFields & { name: string };

/** Tooltip text for a value a correction replaced: "As published: …". */
export function asPublished(r: StatusRow, field: 'name' | 'cat' | 'time'): string | undefined {
  const v = r.published?.[field];
  if (v === undefined) return undefined;
  return `As published: ${String(v).trim() || '(blank)'}. Corrected from the source; see Methodology.`;
}
