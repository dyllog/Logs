/**
 * Load the site's TypeScript data modules from a Node script.
 *
 * The race pages, the /races index and the landing page read figures from
 * TypeScript modules (RACE_META, RACE_INDEX, logsData). Scripts that check those
 * figures against the results files must read the same objects the site
 * renders, not a regex over the source, so this bundles them with esbuild
 * (already installed as Vite's) into a temporary ESM file and imports it.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function loadSiteData() {
  const entry = `
    export { RACE_META } from '@/data/raceMeta';
    export { RACE_INDEX } from '@/data/raceIndex';
    export { upcoming, recordsMen, recordsWomen, race as aucklandRace } from '@/data/logsData';
    export { RACE_DATES } from '@/data/raceDates';
  `;
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'logs-sitedata-')), 'site.mjs');
  await build({
    stdin: { contents: entry, resolveDir: ROOT, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error',
    alias: { '@': path.join(ROOT, 'src') },
    loader: { '.json': 'json' },
  });
  try {
    return await import(pathToFileURL(out).href);
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true });
  }
}
