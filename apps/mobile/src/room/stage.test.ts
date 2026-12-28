import { expect, it } from 'vitest';
import { countOn, createStage, placesOf } from './stage.ts';

const crowd = (cams: string, all = 'mabcdef') => [...all].map((id) => ({ id, cam: cams.includes(id) }));
const ids = (stage: { shown: readonly string[] }) => stage.shown.join('');

it('one row while few cameras are on: a second one takes the place of the chat only for a fourth picture', () => {
  expect([placesOf(1, 1), placesOf(2, 1), placesOf(3, 3), placesOf(4, 1), placesOf(7, 3), placesOf(4, 4), placesOf(8, 6)]).toEqual([1, 2, 3, 3, 3, 4, 4]);
});

it('fewer places: whoever has a camera stays, then whoever spoke last', () => {
  const stage = createStage();
  expect(ids(stage(crowd('abcd'), 'm', [], 0))).toBe('abcd');
  expect(ids(stage(crowd('acd'), 'm', [], 10))).toBe('acd');
  expect(ids(stage(crowd('ac'), 'm', ['d'], 20))).toBe('acd');
});

it('up to four people all stand there, I at the end, and nobody changes places', () => {
  const stage = createStage();
  expect(stage(crowd('a', 'mab'), 'm', [], 0)).toEqual({ shown: ['a', 'b', 'm'], more: 0, again: null });
  expect(ids(stage(crowd('abmc', 'mbac'), 'm', ['b'], 10))).toBe('abcm');
});

it('with more people the cameras go first, and the rest is a number', () => {
  const stage = createStage();
  expect(stage(crowd('ce'), 'm', [], 0)).toMatchObject({ shown: ['a', 'c', 'e'], more: 4 });
  // My own camera is always there: I want to see what the others see of me.
  expect(ids(stage(crowd('cedm'), 'm', [], 10))).toBe('dcem');
  expect(ids(stage(crowd('cedmab'), 'm', ['a', 'b'], 20))).toBe('dcem');
});

it('a camera takes the place of a drawn face at once', () => {
  const stage = createStage();
  stage(crowd('a'), 'm', [], 0);
  const next = stage(crowd('af'), 'm', [], 100);
  expect(next.shown).toContain('f');
  expect(next.shown).toContain('a');
});

it('whoever talks takes the place of the one who has been silent longest, but nobody after less than five seconds', () => {
  const stage = createStage();
  expect(ids(stage(crowd('abcde'), 'm', [], 0))).toBe('abcd');
  stage(crowd('abcde'), 'm', ['a'], 1000);
  expect(stage(crowd('abcde'), 'm', ['e'], 2000)).toMatchObject({ shown: ['a', 'b', 'c', 'd'], again: 3000 });
  expect(ids(stage(crowd('abcde'), 'm', ['e'], 5000))).toBe('aecd');
  // Somebody else speaks a moment later: e has just come and stays, c goes.
  expect(ids(stage(crowd('abcde'), 'm', ['b'], 5100))).toBe('aebd');
});

it('nobody who talks goes for somebody who talks', () => {
  const stage = createStage();
  stage(crowd('abcde'), 'm', [], 0);
  expect(stage(crowd('abcde'), 'm', ['a', 'b', 'c', 'd', 'e'], 9000)).toMatchObject({ shown: ['a', 'b', 'c', 'd'], again: null });
});

it('whoever leaves frees the place for the next one', () => {
  const stage = createStage();
  stage(crowd('abcde'), 'm', [], 0);
  expect(stage(crowd('abde', 'mabde'), 'm', [], 10)).toMatchObject({ shown: ['a', 'b', 'd', 'e'], more: 1 });
});

it('where fewer have room, whoever has been silent longest goes, and comes back with the room', () => {
  const stage = createStage();
  const all = crowd('mabc', 'mabc');
  expect(ids(stage(all, 'm', ['a'], 0))).toBe('abcm');
  expect(stage(all, 'm', ['c'], 1000, 3)).toMatchObject({ shown: ['a', 'c', 'm'], more: 1 });
  expect(ids(stage(all, 'm', ['c'], 2000))).toBe('acbm');
});

it('the number of the people without a picture stands on a friend, not on me', () => {
  expect(countOn(['sam', 'alex', 'me'], 'me')).toBe('alex');
  expect(countOn(['sam', 'alex'], 'me')).toBe('alex');
  expect(countOn(['me'], 'me')).toBe('me');
});

it('the picture I made large stands first, whoever talks, until I make it small again', () => {
  const stage = createStage();
  const large = (id: string | null) => crowd('bcdef').map((one) => ({ ...one, big: one.id === id }));
  stage(crowd('bcdef'), 'm', [], 0);
  const next = stage(large('f'), 'm', [], 100);
  expect(next.shown[0]).toBe('f');
  expect(next.shown).toHaveLength(4);
  expect(stage(large('f'), 'm', ['b', 'c', 'd', 'e'], 60_000).shown[0]).toBe('f');
  // My own too.
  expect(ids(stage(crowd('mb', 'mab').map((one) => ({ ...one, big: one.id === 'm' })), 'm', [], 70_000))).toMatch(/^m/);
  expect(placesOf(6, 1, true)).toBe(4);
  expect(placesOf(2, 1, true)).toBe(2);
});

it('with a large picture there is a fourth place: I stand there too, without a camera of my own', () => {
  const stage = createStage();
  expect(stage(crowd('ab', 'mabc'), 'm', [], 0)).toMatchObject({ shown: ['a', 'b', 'c'], more: 1 });
  expect(stage(crowd('ab', 'mabc').map((one) => ({ ...one, big: one.id === 'a' })), 'm', ['a'], 100, 4)).toMatchObject({ shown: ['a', 'b', 'c', 'm'], more: 0 });
});
