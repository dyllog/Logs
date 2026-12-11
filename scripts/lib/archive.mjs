/**
 * archive.mjs — shared vocabulary for the generate pipeline and its checks.
 *
 * Each of these used to be copied between scripts under a "must stay in sync"
 * comment (recordId in the canon, the cluster flagger and the worksheets; the
 * age-band sanity rules in the flagger and the worksheets; the category shapes
 * in the distribution check; the mojibake patterns in the encoding check).
 * A checker that keeps its own copy of the rules can drift away from the thing
 * it checks, so they live here once and every consumer imports them.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { roadFileMeta } from '../../src/data/roadEvents.mjs';
import { trailFileMeta } from '../../src/data/trailEvents.mjs';
import { ageFromBand } from '../../src/lib/ageBand.mjs';
import { applyResultStatus } from '../../src/lib/resultStatus.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA_DIR = path.join(ROOT, 'public', 'data');

// ─── Result files ────────────────────────────────────────────────────────────

/** Every results-*.json in public/data, sorted. */
export function resultFiles(dir = DATA_DIR) {
  return fs.readdirSync(dir).filter(f => f.startsWith('results-') && f.endsWith('.json')).sort();
}

/** "results-chc-half-2019.json" → { key: "chc-half", year: 2019 }. Auckland's key is "". */
export function parseResultFile(filename) {
  const base = path.basename(filename);
  const key = base.replace(/^results-/, '').replace(/-?\d{4}\.json$/, '');
  const yM = base.match(/(\d{4})\.json$/);
  return { key, year: yM ? parseInt(yM[1], 10) : 0 };
}

const ROAD_META = roadFileMeta();
const TRAIL_META = trailFileMeta();

/**
 * Race metadata for a results file, road or trail, or null when the key is not
 * registered. For trail, subEventId occupies the distId slot (era-stable) and
 * `dist` is the real measured distance for that year.
 */
export function fileMeta(filename) {
  const { key, year } = parseResultFile(filename);
  const meta = ROAD_META[key];
  if (meta) return { ...meta, year, key };
  const tm = TRAIL_META[key];
  if (tm) {
    const km = tm.distByYear[year];
    return {
      label: tm.label, raceSlug: tm.raceSlug, distId: tm.distId,
      dist: km ? `${km} km` : 'trail',
      trail: true, seasonMonth: tm.seasonMonth,
      year, key,
    };
  }
  return null;
}

// ─── Identity of one result ──────────────────────────────────────────────────

/**
 * Stable per-result identity: one finisher occupies exactly one (race, year,
 * distance, position) slot, so this is globally unique except for an exact
 * published tie, and, unlike an array index, it survives re-runs. Used by
 * manual splits, the cluster flagger, the worksheets and the audit's exceptions.
 * `r` needs raceSlug, year, distId, pos and sec. Where a correction changed the
 * time (src/lib/resultStatus.mjs), the published seconds travel as `pubSec`
 * and the id uses them, so a corrected result keeps its identity.
 */
export function recordId(r) {
  return `${r.raceSlug}:${r.year}:${r.distId}:p${r.pos}:${r.pubSec ?? r.sec}`;
}

// ─── Times ───────────────────────────────────────────────────────────────────

/** "H:MM:SS", "HH:MM:SS" or "MM:SS" → seconds; null when unparseable. */
export function toSec(t) {
  const s = String(t ?? '').trim();
  // A published fraction of a second (".58") is truncated, as `sec` is.
  let m = s.match(/^(\d+):(\d{2}):(\d{2})(?:\.\d+)?$/);
  if (m) return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]);
  m = s.match(/^(\d+):(\d{2})(?:\.\d+)?$/);
  if (m) return (+m[1]) * 60 + (+m[2]);
  return null;
}

// ─── Categories and age bands ────────────────────────────────────────────────

/**
 * Every category SHAPE the archive is allowed to store.
 *
 * Bands, open-ended bands, a single exact age (sources that publish gender+age
 * rather than a band), the named non-age classes, a bare gender, and the
 * explicit "not recorded" placeholder. Anything else is a format this pipeline
 * does not understand.
 */
export const KNOWN_CAT_SHAPES = [
  /^[MW]\s+\d{1,3}\s*[–—-]\s*\d{1,3}$/,   // M 40–44
  /^[MW]\s+\d{1,3}\s*\+$/,                 // W 75+
  /^[MW]\s+\d{1,3}$/,                      // W 37   (exact age, band unpublished)
  /^[MW]\s+(Open|Elite|Senior|Junior|Masters)$/i,
  /^[MW]\s+Under\s*\d{1,3}$/i,             // M Under 10  (youth band, Mt Maunganui 5k)
  /^[MW]$/,                                // gender only
  /^\d{1,3}\s*[–—-]\s*\d{1,3}$/,            // 40–44  (band published, gender not recorded)
  /^\d{1,3}\s*\+$/,                          // 70+    (likewise)
  /^(Open|Elite)$/i,                       // class known, gender not recorded
  /^(—|-)?$/,                              // not recorded
];
export const isKnownCatShape = (c) => KNOWN_CAT_SHAPES.some(re => re.test(String(c ?? '').trim()));

/** 'M' | 'W' from a stored category, or null when gender is not recorded. */
export function genderOf(cat) {
  const m = /^([MW])\b/.exec(String(cat ?? ''));
  return m ? m[1] : null;
}

/** True when a category parses to a numeric band that fails sanity: zero-width
 *  ("29-29"), inverted ("18-17"), or implausible bounds. Such bands are source
 *  noise — preserved in the data, excluded from inference. Kept separate from
 *  ageRange so parsing stays side-effect free. */
export function isBadBand(cat) {
  const s = String(cat || '');
  let m = s.match(/(\d{1,3})\s*[–—-]\s*(\d{2,3})/);
  // A lower bound under 5 is a youth "and under" band written with a leading
  // zero ("M 00–19", "M 01–11"), real only when the band ends in the teens.
  // Exception: a band from 0 is an "up to" band as published ("M0034",
  // Auckland: 34 and under), real up to 39; "0–99" says nothing.
  if (m) {
    const lo = +m[1], hi = +m[2];
    return lo >= hi || (lo < 5 && hi > 19 && !(lo === 0 && hi <= 39)) || hi > 110;
  }
  m = s.match(/(\d{2,3})\s*\+/);
  if (m) { const lo = +m[1]; return lo < 5 || lo > 110; }
  return false;
}

/** Parse an age category into an inclusive [lo, hi] range, or null when the
 *  band is open-ended/unknown OR fails the sanity check. Pure. */
export function ageRange(cat) {
  const s = String(cat || '');
  if (isBadBand(s)) return null;
  let m = s.match(/(\d{1,3})\s*[–—-]\s*(\d{2,3})/);
  if (m) return { lo: +m[1], hi: +m[2], open: false, width: +m[2] - +m[1] };
  m = s.match(/(\d{2,3})\s*\+/);
  if (m) return { lo: +m[1], hi: 200, open: true, width: Infinity };
  return null; // Open / unbounded / no age info — absent, not invalid
}

// ─── Text ────────────────────────────────────────────────────────────────────

/**
 * Sequences that indicate text mis-decoded before it reached us.
 *
 * Deliberately anchored to letter context rather than matching bare accented
 * characters: "Ú" is a real letter in Spanish and Portuguese names, and a
 * detector that flags every one of them would be noise the moment an
 * international trail field lands. These patterns catch an accented capital
 * sitting mid-word among capitals, or the classic UTF-8-read-as-Latin-1 pairs.
 */
export const MOJIBAKE = [
  { re: /[ÃÂ][\u0080-¿]/u, why: 'UTF-8 read as Latin-1 (Ã/Â + continuation byte)' },
  { re: /â€[\u0099\u009C\u009D“”˜™]/u, why: 'UTF-8 smart quote read as Latin-1 (â€™ / â€œ)' },
  { re: /[A-ZÀ-Þ]{2,}[ÆÚÕÐØÞ][A-ZÀ-Þ]/u, why: 'accented capital mid-word in an all-caps name (DOS codepage mis-decode)' },
  { re: /[a-zà-þ]+[ÆÚÕÐÞ][A-Za-z]/u, why: 'accented capital inside a lowercase word' },
  { re: /[÷±þ¾³·§Θ]|\p{L}°\p{L}/u, why: 'DOS (code page 850) glyph for a Windows-1252 letter (÷ for ö, ± for ñ, · for ú …)' },
  { re: /\p{L}Æ\p{L}/u, why: 'DOS glyph Æ for an apostrophe (OÆNEILL)' },
  { re: /\uFFFD/u, why: 'U+FFFD replacement character — file is NOT valid UTF-8' },
];

/** The first mojibake pattern a string trips, or null. */
export function mojibakeIn(s) {
  const t = String(s ?? '');
  for (const p of MOJIBAKE) if (p.re.test(t)) return p.why;
  return null;
}

// ─── Doubtful results (need verifying before they can be a record or PB) ────
// Road only, on the four WMA distances. Shared by buildResultStatus.mjs, which
// marks these results unverified on the site, and auditArchive.mjs, which
// reports them, so the two cannot disagree about which results are doubtful.


const WMA = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'wmaRoad2025.json'), 'utf8'));
export const WMA_DISTS = new Set(['5k', '10k', 'half', 'mar']);
const wmaSex = (g) => (g === 'M' ? 'M' : g === 'W' ? 'F' : null);

/** "H:MM:SS" or "M:SS" from seconds, for messages. */
export const hms = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = Math.round(s % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
};

/** WMA age grade in percent, or null when the band, sex or distance cannot support one. */
export function ageGrade(sec, cat, distId) {
  const sex = wmaSex(genderOf(cat));
  const age = ageFromBand(cat);
  if (!sex || age == null || !(sec > 0)) return null;
  const std = WMA.standards[sex]?.[String(age)]?.[distId];
  return std ? (std / sec) * 100 : null;
}

/** World best (open standard) for a sex and distance; unknown sex is held to the men's, so it is never flagged unfairly. */
export const worldBest = (g, distId) => WMA.openStandardsSec[wmaSex(g) ?? 'M'][distId];

/**
 * Why a result is doubtful, as a list of { check, detail } (empty when it is
 * not). `meta` is fileMeta(); `fieldSize` is only used in the message.
 */
export function doubtfulChecks(r, meta, fieldSize) {
  if (!meta || meta.trail || !WMA_DISTS.has(meta.distId) || !(r.sec > 0)) return [];
  const out = [];
  const g = genderOf(r.cat);
  const wb = worldBest(g, meta.distId);
  if (r.sec < wb) {
    out.push({ check: 'result.faster-than-world-best', detail: `${r.name} ${hms(r.sec)} (${r.cat}) vs world best ${hms(wb)}` });
  }
  const grade = ageGrade(r.sec, r.cat, meta.distId);
  if (grade != null && grade > 100) {
    out.push({ check: 'result.age-grade-over-100', detail: `${r.name} ${hms(r.sec)} ${r.cat} grades ${grade.toFixed(1)}% (pos ${r.pos}/${fieldSize})` });
  }
  return out;
}

/**
 * Index of every results file by edition, "raceSlug:year:distId" → filename,
 * so a recordId can be resolved to the file that holds it.
 */
export function editionIndex(dir = DATA_DIR) {
  const idx = new Map();
  for (const f of resultFiles(dir)) {
    const m = fileMeta(f);
    if (!m) continue;
    const k = `${m.raceSlug}:${m.year}:${m.distId}`;
    if (idx.has(k)) throw new Error(`two results files for one edition ${k}: ${idx.get(k)} and ${f}`);
    idx.set(k, f);
  }
  return idx;
}

/** "raceSlug:year:distId:pPOS:SEC" → { edition, pos, sec }, or null when malformed. */
export function parseRecordId(rid) {
  const m = /^(.+):(\d{4}):([^:]+):p(\d+):(\d+)$/.exec(String(rid ?? ''));
  return m ? { edition: `${m[1]}:${m[2]}:${m[3]}`, pos: +m[4], sec: +m[5] } : null;
}

// ─── Reading results with the status layer ──────────────────────────────────
// Every pipeline step after buildResultStatus.mjs reads results through here,
// so a withheld name, a corrected value or an unverified status reaches the
// canon, the race insights, the search index and the audit the same way it
// reaches the app. Loaded lazily: buildResultStatus.mjs writes the file.


let STATUS = null;
/** resultStatus.json's per-file entries (empty when it has not been built). */
export function resultStatus() {
  if (!STATUS) {
    const p = path.join(ROOT, 'src', 'data', 'resultStatus.json');
    STATUS = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')).files ?? {} : {};
  }
  return STATUS;
}

/** The published rows of one results file, exactly as stored. */
export const readPublished = (file, dir = DATA_DIR) => JSON.parse(fs.readFileSync(path.join(dir, path.basename(file)), 'utf8'));

/** The rows of one results file as the site shows them: the status layer applied. */
export const readResults = (file, dir = DATA_DIR) => applyResultStatus(readPublished(file, dir), resultStatus()[path.basename(file)]);
