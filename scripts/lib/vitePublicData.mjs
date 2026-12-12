/**
 * vitePublicData.mjs — Vite plugin that publishes public/ through the
 * publication boundary (scripts/lib/publicData.mjs).
 *
 *   build    Vite's own verbatim copy of public/ is turned off; the plugin
 *            writes it instead, with every results file projected, so the
 *            build output (dist/, what is deployed) never holds a withheld
 *            name. Applies to every `vite build` mode.
 *   serve    the dev server answers /data/results-*.json with the same
 *            projection, so local testing sees what production serves.
 *
 * `vite preview` serves dist/, which is already projected.
 */
import fs from 'fs';
import path from 'path';
import { loadStatus, projectResultsFile, writePublicDir } from './publicData.mjs';

export function publicDataPlugin() {
  let config;
  return {
    name: 'logs-public-data',
    config: () => ({ build: { copyPublicDir: false } }),
    configResolved(c) { config = c; },
    writeBundle() {
      if (!config.publicDir) return;
      const outDir = path.resolve(config.root, config.build.outDir);
      const { files, projected, redactedRows } = writePublicDir({ publicDir: config.publicDir, outDir });
      config.logger.info(`logs-public-data: ${files} public files, ${projected} results files projected, ${redactedRows} names withheld`);
    },
    configureServer(server) {
      // Added before Vite's static middleware, so it answers first.
      server.middlewares.use((req, res, next) => {
        const m = /^\/data\/(results-[^/?#]+\.json)(?:[?#].*)?$/.exec(req.url ?? '');
        if (!m || !config.publicDir) return next();
        const src = path.join(config.publicDir, 'data', m[1]);
        if (!fs.existsSync(src)) return next();
        const body = projectResultsFile(src, loadStatus()) ?? fs.readFileSync(src);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(body);
      });
    },
  };
}
