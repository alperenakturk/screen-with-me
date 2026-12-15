// Card MUS5: the screenshot reader's files (Tesseract.js, Apache-2.0) are served from our own address under `/ocr/`,
// never from a CDN: its worker, its three engine builds (plain, SIMD, relaxed SIMD; the worker picks the one the
// browser runs) and the English and Turkish language data. A Vite plugin: copied from node_modules into the build
// (≈ 17 MB in all, fetched only after someone picks a picture), served from node_modules in dev. `_headers` gives
// `/ocr/*` the `'wasm-unsafe-eval'` the worker needs.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pkg = (name) => require.resolve(`${name}/package.json`, { paths: [fileURLToPath(new URL('../apps/web/', import.meta.url))] }).replace(/package\.json$/, '');

/** Published name under /ocr/ → file on disk. */
export function ocrFileMap() {
  const core = pkg('tesseract.js-core');
  const files = {
    'worker.min.js': `${pkg('tesseract.js')}dist/worker.min.js`,
    'eng.traineddata.gz': `${pkg('@tesseract.js-data/eng')}4.0.0_best_int/eng.traineddata.gz`,
    'tur.traineddata.gz': `${pkg('@tesseract.js-data/tur')}4.0.0_best_int/tur.traineddata.gz`,
  };
  for (const build of ['', 'simd-', 'relaxedsimd-']) files[`tesseract-core-${build}lstm.wasm.js`] = `${core}tesseract-core-${build}lstm.wasm.js`;
  return files;
}

export function ocrFiles() {
  const files = ocrFileMap();
  return {
    name: 'ocr-files',
    configureServer(server) {
      server.middlewares.use('/ocr/', (req, res, next) => {
        const file = files[(req.url ?? '').replace(/^\//, '').split('?')[0]];
        if (!file) return next();
        res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream');
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const [name, file] of Object.entries(files)) this.emitFile({ type: 'asset', fileName: `ocr/${name}`, source: readFileSync(file) });
    },
  };
}
