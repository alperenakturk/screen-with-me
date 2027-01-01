import { STICKER_MAX_CHARS } from '@swm/shared/protocol';
import { expect, it } from 'vitest';
import { pickPicture, pickShot } from './pick.ts';

const webp = 'data:image/webp;base64,UklGRg==';
/** A GIF of one dot, with a comment in it ("Hi"). */
const HEAD = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0, 0, 0];
const DOT = [0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 1, 0, 0x3b];
const gif = (bytes: number[]) => `data:image/gif;base64,${btoa(String.fromCharCode(...bytes))}`;

it('brings what the phone made small, and nothing where nobody chose', async () => {
  expect(await pickPicture(async () => webp)).toEqual({ data: webp });
  expect(await pickPicture(async () => null)).toBeNull();
});

it('a GIF keeps moving but loses what is hidden in it', async () => {
  expect(await pickPicture(async () => gif([...HEAD, 0x21, 0xfe, 2, 0x48, 0x69, 0, ...DOT]))).toEqual({ data: gif([...HEAD, ...DOT]) });
  expect(await pickPicture(async () => gif([...HEAD, 0x2c]))).toEqual({ problem: 'broken' });
});

it('says why it did not work; what the room would refuse is never offered', async () => {
  const fails = (code: string) => pickPicture(async () => { throw Object.assign(new Error('x'), { code }); });
  expect(await fails('ERR_TOO_BIG')).toEqual({ problem: 'too_big' });
  expect(await fails('ERR_PICK')).toEqual({ problem: 'broken' });
  expect(await pickPicture(async () => `data:image/webp;base64,${'A'.repeat(STICKER_MAX_CHARS)}`)).toEqual({ problem: 'too_big' });
  expect(await pickPicture(async () => 'data:image/svg+xml;base64,PHN2Zz4=')).toEqual({ problem: 'broken' });
});

it('a screenshot to read may be larger than a picture for the chat, but it is a picture', async () => {
  const large = `data:image/webp;base64,${'A'.repeat(900_000)}`;
  expect(await pickShot(async () => large)).toEqual({ data: large });
  expect(await pickShot(async () => null)).toBeNull();
  expect(await pickShot(async () => 'data:image/svg+xml;base64,AAAA')).toEqual({ problem: 'broken' });
  expect(await pickShot(async () => { throw new Error('gone'); })).toEqual({ problem: 'broken' });
});
