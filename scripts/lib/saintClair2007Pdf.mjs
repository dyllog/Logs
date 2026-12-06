/**
 * Saint Clair Vineyard Half, 2007 — the one edition held only as a PDF.
 *
 * The source is "Final Vineyard Half Times.xls" printed to PDF on 14 May 2007:
 * two tables, each under the header
 *
 *   Race No. Last Name First Name Town/city Time {Walk|Run} Place
 *
 * — 93 walkers (bibs 5xx) and then 123 runners (bibs 6xx–7xx). Each page also
 * carries a footer label, "WALKERS" or "RUNNERS", which is not a heading and
 * is ignored. There is no gender, category or age column at all, so these rows
 * are stored without one; nothing is inferred from first names.
 *
 * Row shape (pdftotext -raw):
 *   712 Morrow Paul Christchurch 1.13.27 1
 *   ^bib ^surname ^first ^town   ^time   ^place
 *
 * NAME VS TOWN. The columns are space-separated, surnames can be several words
 * ("Van Den Bogaardt", "van der Geest"), and two towns are two words. The town
 * is therefore matched against an explicit list rather than guessed: the last
 * token, or last two, must be a known town, and anything else stops the read.
 * One row ("Forgie Craig") has no town; a row of exactly two name tokens is
 * accepted as that case, and only that.
 */

/** Every town in the file, as printed. "Palm North" is Palmerston North, truncated in the source. */
const TOWNS = new Set([
  'Arrowtown', 'Auckland', 'Blenheim', 'Brisbane', 'Christchurch', 'Coromandel',
  'Dunedin', 'Feilding', 'Havelock', 'Kaikoura', 'Manawatu', 'Napier', 'Nelson',
  'Picton', 'Renwick', 'Richmond', 'Seddon', 'Sydney', 'Waiau', 'Wanganui',
  'Wellington',
]);
const TWO_WORD_TOWNS = new Set(['Wairau Valley', 'Palm North']);

const HEADINGS = {
  run:  { distKey: 'half' },
  // Recognised and deliberately NOT ingested — walkers are a different
  // discipline over the same course (same rule as the Taupō walk tables).
  walk: { exclude: 'walk — different discipline' },
};

const HEADING_RE = /^Race No\.\s+Last Name\s+First Name\s+Town\/city\s+Time\s+(Walk|Run)\s+Place$/i;

/** 'run' / 'walk' for a table header line, otherwise null. */
export function sc2007HeadingOf(line) {
  const m = line.trim().match(HEADING_RE);
  return m ? m[1].toLowerCase() : null;
}

export function resolveSc2007Heading(label) {
  return HEADINGS[label] ?? null;
}

const ROW_RE = /^(\d+)\s+(.+?)\s+(\d)\.(\d{2})\.(\d{2})\s+(\d+)$/;

/** Parse one result line into the converter's PDF row shape, or null. */
export function parseSc2007Row(line) {
  const m = line.trim().match(ROW_RE);
  if (!m) return null;
  const [, bib, middle, h, mm, ss, place] = m;
  const tokens = middle.split(/\s+/);

  let townLen = 0;
  if (tokens.length >= 4 && TWO_WORD_TOWNS.has(tokens.slice(-2).join(' '))) townLen = 2;
  else if (tokens.length >= 3 && TOWNS.has(tokens[tokens.length - 1])) townLen = 1;
  else if (tokens.length !== 2) {
    throw new Error(`Saint Clair 2007: cannot separate name from town in "${line.trim()}" — `
      + `add the town to TOWNS in scripts/lib/saintClair2007Pdf.mjs if it is one`);
  }

  const nameTokens = tokens.slice(0, tokens.length - townLen);
  const first = nameTokens[nameTokens.length - 1];
  const surname = nameTokens.slice(0, -1).join(' ');
  return {
    pos:      parseInt(place, 10),
    bibRaw:   bib,
    name:     `${first} ${surname}`,
    gender:   '',
    ageGroup: '',
    club:     '',
    time:     `${h}:${mm}:${ss}`,
  };
}
