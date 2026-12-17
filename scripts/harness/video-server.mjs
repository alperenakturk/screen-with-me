// Card CI6: serves the CI test video (and any file next to it) with byte ranges, so a <video> can seek. Python's
// `http.server`, used before, answers every request with the whole file and no `Accept-Ranges`: Chrome then treats the
// video as not seekable and a seek into the middle snapped back near 0 (SLOT1 lost 4 seeks to it).
//   node scripts/harness/video-server.mjs <dir> [port=5300]
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const root = process.argv[2] ?? '/tmp/vid';
const port = Number(process.argv[3] ?? 5300);
const types = { '.webm': 'video/webm', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8' };

createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = join(root, path);
  if (!file.startsWith(root)) return res.writeHead(403).end();
  let size;
  try {
    const stat = statSync(file);
    // A folder ("/" or a typo) is a 404, not a read that throws EISDIR and stops the server mid-run.
    if (!stat.isFile()) throw new Error('not a file');
    size = stat.size;
  } catch {
    return res.writeHead(404).end();
  }
  const head = { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (!m) {
    res.writeHead(200, { ...head, 'content-length': size });
    return req.method === 'HEAD' ? res.end() : createReadStream(file).pipe(res);
  }
  let start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let end = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size || start > end) return res.writeHead(416, { 'content-range': `bytes */${size}` }).end();
  res.writeHead(206, { ...head, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
  return req.method === 'HEAD' ? res.end() : createReadStream(file, { start, end }).pipe(res);
}).listen(port, () => console.log(`video server: ${root} on ${port}`));
