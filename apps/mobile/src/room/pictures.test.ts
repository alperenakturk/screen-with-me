import { describe, expect, it } from 'vitest';
import { linkPicture } from './pictures.ts';

describe('the picture of a pasted link', () => {
  it('is as wide as it may be where there is room', () => {
    expect(linkPicture(316, 400)).toEqual({ width: 316, height: 178 });
    expect(linkPicture(800, 600)).toEqual({ width: 480, height: 270 });
  });
  it('gets smaller, and stays whole, where the page has less room', () => {
    const small = linkPicture(316, 120);
    expect(small.height).toBe(120);
    expect(small.width / small.height).toBeCloseTo(16 / 9, 1);
  });
  it('is not made too small to know the video by: then the page scrolls', () => {
    expect(linkPicture(316, 30)).toEqual({ width: 160, height: 90 });
  });
  it('is as large as it may be before the page has been measured', () => {
    expect(linkPicture(316, null)).toEqual({ width: 316, height: 178 });
  });
});
