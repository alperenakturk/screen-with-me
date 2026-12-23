// A WebSocket client in the raw, for what Node's own cannot do: a phone whose network died. It never answers a Close
// frame, sends no keepalive, and its connection can end late (`drop`) or answer the close late (`echo`).
import { randomBytes } from 'node:crypto';
import { request as plain } from 'node:http';
import { request as secure } from 'node:https';

/** A masked client frame (payload under 64 kB). */
function frame(op, payload) {
  const mask = randomBytes(4);
  const head = payload.length < 126 ? [0x80 | op, 0x80 | payload.length] : [0x80 | op, 0x80 | 126, payload.length >> 8, payload.length & 255];
  return Buffer.concat([Buffer.from(head), mask, Buffer.from(payload.map((b, i) => b ^ mask[i % 4]))]);
}

/** Joins `room` with `hello` and answers once the welcome is there. */
export function rawClient(base, room, hello, ms = 8000) {
  const url = new URL(`${base.replace(/^ws/, 'http')}/api/rooms/${room}/ws`);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('raw client: no welcome')), ms);
    const req = (url.protocol === 'https:' ? secure : plain)(url, {
      headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': randomBytes(16).toString('base64') },
    });
    req.on('error', reject);
    req.on('upgrade', (_res, socket) => {
      const send = (m) => socket.write(frame(1, Buffer.from(JSON.stringify(m))));
      let text = '';
      socket.on('error', () => {});
      socket.on('data', (chunk) => {
        if (text === null) return;
        text += chunk.toString('latin1');
        const id = /"t":"welcome","you":"([^"]+)"/.exec(text)?.[1];
        if (!id) return;
        text = null;
        clearTimeout(timer);
        resolve({ id, send, drop: () => socket.destroy(), echo: (code) => socket.write(frame(8, Buffer.from([code >> 8, code & 255]))) });
      });
      send({ t: 'hello', v: 3, ...hello });
    });
    req.end();
  });
}
