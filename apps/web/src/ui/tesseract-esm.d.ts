// Card MUS5: the browser ESM build of Tesseract.js has no types of its own; its default export is the package's API.
declare module 'tesseract.js/dist/tesseract.esm.min.js' {
  import type Tesseract from 'tesseract.js';
  const api: typeof Tesseract;
  export default api;
}
