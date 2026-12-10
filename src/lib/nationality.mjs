// @ts-check
/**
 * nationality.mjs — one code per country (display standard, Dec 2026).
 *
 * The archive shows ISO 3166 alpha-3 codes, the system most sources already
 * use (over 95% of rows). Sources also publish Olympic (IOC) codes, home-
 * nation codes and a timing system's own variants for the same countries, so
 * one country could count as two in national placings. This maps each such
 * value onto its ISO code when results are read; the results files keep what
 * was published.
 *
 * Applied by applyResultStatus (src/lib/resultStatus.mjs), so the site, the
 * canon, race insights and the audit all see the same code. The table is
 * reviewed in docs/display-standard.md.
 */

/** Official IOC codes, and home nations, whose ISO code is not the same. */
const IOC_TO_ISO = {
  TPE: 'TWN', GER: 'DEU', MAL: 'MYS', NED: 'NLD', RSA: 'ZAF', SIN: 'SGP',
  SUI: 'CHE', DEN: 'DNK', PHI: 'PHL', FIJ: 'FJI', LAT: 'LVA', UAE: 'ARE',
  SAM: 'WSM', SLO: 'SVN', MAD: 'MDG', POR: 'PRT', ZIM: 'ZWE', BER: 'BMU',
  NEP: 'NPL', EQG: 'GNQ', ZAM: 'ZMB', GRE: 'GRC', VIE: 'VNM', IRI: 'IRN',
  // Home nations count as Great Britain, as nearly every source records them.
  ENG: 'GBR', SCO: 'GBR', WAL: 'GBR', NIR: 'GBR',
};

/**
 * Not an official code anywhere, but the same timing systems publish the
 * official code for the same country alongside it (Singapore as SGP, SIN and
 * SNG in Queenstown, Hawke's Bay and Tarawera files). Mapped on that evidence.
 */
const VARIANT_TO_ISO = {
  SNG: 'SGP', FRP: 'PYF', VTN: 'VNM', THI: 'THA', LTH: 'LTU', ICE: 'ISL',
  LEB: 'LBN', PRU: 'PER', IRA: 'IRN',
};

/**
 * Shown as "not recorded". Valid ISO codes for places with no or almost no
 * resident population (a mis-picked list entry), and values that could mean
 * more than one country or none.
 */
const NOT_A_NATIONALITY = new Set([
  'ATA', 'HMD', 'SGS', 'VAT',
  'ANT', 'CON', 'MLD', 'PNM', 'NIA', 'VIB', 'SAR', 'REN',
]);

/**
 * The code to show for a published value: an ISO alpha-3 code, or '' when
 * nothing usable was recorded ("—", blank, "US2", "New Zealand" left over).
 * @param {unknown} raw
 * @returns {string}
 */
export function displayNat(raw) {
  const v = String(raw ?? '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(v) || NOT_A_NATIONALITY.has(v)) return '';
  return IOC_TO_ISO[v] ?? VARIANT_TO_ISO[v] ?? v;
}

export const NAT_TABLES = { IOC_TO_ISO, VARIANT_TO_ISO, NOT_A_NATIONALITY };
