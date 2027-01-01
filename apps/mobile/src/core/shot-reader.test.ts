import { expect, it } from 'vitest';
import { readerAnswer, readerPage, readScript } from './shot-reader.ts';

const ORIGIN = 'https://rooms.example.com';

it('the page loads the reader from our address and may reach nothing else', () => {
  const html = readerPage(ORIGIN);
  expect(html).toContain(`src="${ORIGIN}/ocr/read-picture.js"`);
  const may = /content="([^"]+)"/.exec(html)![1]!;
  expect(may).toContain("default-src 'none'");
  // The app's page stands at the app's own address: a worker of another one may only begin as a `blob:` that loads it.
  expect(may).toContain('worker-src blob:;');
  expect(may).toContain("'wasm-unsafe-eval'");
  expect(may.replace('worker-src blob:', '').replace("'wasm-unsafe-eval'", '')).not.toMatch(/\*|unsafe|data:|blob:/);
  for (const address of may.match(/https?:\/\/[^\s;]+/g)!) expect(address.startsWith(`${ORIGIN}/`)).toBe(true);
});

it('only a picture is handed to it', () => {
  expect(readScript('data:image/webp;base64,AAAA', ['eng', 'tur'])).toBe('window.readPicture && window.readPicture("data:image/webp;base64,AAAA", ["eng","tur"]); true;');
  for (const bad of ['', 'https://example.com/a.png', 'data:text/html;base64,AAAA', 'data:image/webp;base64,AA"); alert(1); ("', 'data:image/webp;base64,AA\nAA']) expect(readScript(bad, ['eng']), bad).toBeNull();
});

it('reads what it says, and nothing that looks otherwise', () => {
  expect(readerAnswer('{"t":"ready"}')).toEqual({ t: 'ready' });
  expect(readerAnswer('{"t":"progress","share":0.4}')).toEqual({ t: 'progress', share: 0.4 });
  expect(readerAnswer('{"t":"lines","lines":["Queen – One", 5, "Abba – Two"]}')).toEqual({ t: 'lines', lines: ['Queen – One', 'Abba – Two'] });
  expect(readerAnswer('{"t":"problem","why":"x"}')).toEqual({ t: 'problem' });
  const many = readerAnswer(JSON.stringify({ t: 'lines', lines: Array.from({ length: 90 }, () => 'a'.repeat(400)) }));
  expect(many).toMatchObject({ t: 'lines' });
  expect((many as { lines: string[] }).lines).toHaveLength(50);
  expect((many as { lines: string[] }).lines[0]).toHaveLength(120);
  for (const bad of [undefined, 5, '', '{', 'null', '[]', '{"t":"progress","share":7}', '{"t":"progress"}', '{"t":"lines"}', '{"t":"else"}', `"${'a'.repeat(50_000)}"`]) expect(readerAnswer(bad), String(bad).slice(0, 30)).toBeNull();
});
