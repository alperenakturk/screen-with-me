import { STICKER_MARK, type Fact, type Recap, type RecapPerson } from '@swm/shared/recap';
import { afterEach, describe, expect, it } from 'vitest';
import { setLanguage, t } from '../../texts/index.ts';
import { backOf, numbersOf, photoWordsOf, signOf } from './words.ts';

const sam: RecapPerson = { name: 'Sam', avatar: 'elf', chat: 7, reactions: 4, pins: 1, pauses: 3, seeks: 5, top: '😂', sad: 2, laugh: 3 };
const recap: Recap = { id: 'r', from: Date.UTC(2026, 11, 28, 18), to: Date.UTC(2026, 11, 28, 21), watchSec: 7500, videoSec: 9375, videos: 2, titles: ['Six scoops', 'Night Train'], peak: 3, chat: 9, reactions: 4, pins: 1, pauses: 3, seeks: 5, emojis: [['😂', 4]], people: [sam] };
const sign = (fact: Fact) => signOf(fact, recap);
afterEach(() => setLanguage('en'));

describe('what the sign says', () => {
  it('says the same as the website, person by person', () => {
    expect(sign({ kind: 'time' })).toEqual({ kicker: 'Now showing', big: 'Our movie night', sub: '2 h 5 min, 3 people' });
    expect(sign({ kind: 'talker', person: sam })).toEqual({ kicker: 'Chattiest', big: 'Sam', sub: '7 messages', who: { name: 'Sam', avatar: sam.avatar } });
    expect(sign({ kind: 'reactor', person: sam })).toEqual({ kicker: 'Emoji storm', big: 'Sam', sub: '4 reactions, mostly 😂', who: { name: 'Sam', avatar: sam.avatar }, emoji: '😂' });
    expect(sign({ kind: 'reactor', person: { ...sam, top: STICKER_MARK } })).toMatchObject({ sub: '4 reactions' });
    expect(sign({ kind: 'sad', person: sam })).toMatchObject({ kicker: 'Most emotional', sub: 'Got sad 2 times', line: '😢 Got sad 2 times', emoji: '😢' });
    expect(sign({ kind: 'laugh', person: sam })).toMatchObject({ kicker: 'Cracked up', sub: 'Laughed 3 times', emoji: '😂' });
    expect(sign({ kind: 'pauser', person: sam })).toMatchObject({ kicker: 'Pause master', big: 'Sam', sub: 'Paused 3 times' });
    expect(sign({ kind: 'seeker', person: sam })).toMatchObject({ kicker: 'Back and forth', sub: 'Skipped around 5 times' });
  });

  it('what stands under a name fits on one line, in both languages', () => {
    const busy: RecapPerson = { ...sam, chat: 240, reactions: 120, pauses: 40, seeks: 40, sad: 30, laugh: 30 };
    for (const language of ['en', 'tr'] as const) {
      setLanguage(language);
      for (const kind of ['talker', 'reactor', 'sad', 'laugh', 'pauser', 'seeker'] as const) expect(sign({ kind, person: busy }).sub.length).toBeLessThanOrEqual(28);
    }
  });

  it('and about the room', () => {
    expect(sign({ kind: 'videos' })).toEqual({ kicker: 'Different videos', big: '2', sub: 'Six scoops, Night Train' });
    expect(sign({ kind: 'speed', rate: 1.25 })).toEqual({ kicker: 'Your average speed', big: '1.25×', sub: 'Watching faster saved you 31 min' });
    expect(sign({ kind: 'speed', rate: 0.8 })).toEqual({ kicker: 'Slow and steady', big: '0.8×', sub: 'You savored every moment' });
    expect(sign({ kind: 'emoji', emoji: '😂', count: 4 })).toEqual({ kicker: 'The room’s emoji', big: '😂', sub: 'Sent 4 times' });
    expect(sign({ kind: 'pins', person: sam })).toEqual({ kicker: 'Moments pinned', big: '1', sub: 'Sam pinned the most (1)' });
    expect(sign({ kind: 'crowd' })).toEqual({ kicker: 'Quite the crowd!', big: '3', sub: 'At one point there were 3 of you' });
    expect(sign({ kind: 'summary' })).toEqual({ kicker: 'Now showing', big: 'In short', sub: '' });
  });

  it('writes a picture emoji of the room as a word, for it cannot be drawn here', () => {
    expect(sign({ kind: 'emoji', emoji: '🖼️', count: 4 }).big).toBe('🖼️');
    expect(sign({ kind: 'reactor', person: { ...sam, top: '🖼️' } }).emoji).toBe('🎉');
  });

  it('speaks Turkish', () => {
    setLanguage('tr');
    expect(sign({ kind: 'talker', person: sam })).toMatchObject({ kicker: 'En konuşkan', big: 'Sam', sub: '7 mesaj attı' });
    expect(sign({ kind: 'time' })).toMatchObject({ kicker: 'Şimdi gösterimde', big: 'Bizim film gecemiz', sub: '2 sa 5 dk, 3 kişi' });
  });

  it('gives every fact a ground of its own kind', () => {
    expect(['time', 'talker', 'emoji', 'videos', 'crowd', 'pauser', 'summary'].map((kind) => backOf({ kind } as Fact))).toEqual(['night', 'bubbles', 'rain', 'reel', 'seats', 'popcorn', 'poster']);
  });
});

describe('the numbers in short', () => {
  it('leaves out what there was none of', () => {
    expect(numbersOf(recap).map((n) => n.words)).toEqual(['2 h 5 min', '2 videos', '9 messages', '4 reactions', '1 pin', '3 people']);
    expect(numbersOf({ ...recap, videos: 1, chat: 0, reactions: 0, pins: 0, peak: 1 }).map((n) => n.words)).toEqual(['2 h 5 min', '1 video', '1 person']);
  });
});

describe('what the photo says', () => {
  it('names the evening, how long it was and what was on', () => {
    expect(photoWordsOf(recap, 'Friday crew')).toMatchObject({
      room: 'Friday crew', together: '2 h 5 min together', watched: 'We watched “Night Train” and 1 more', admit: 'ADMIT ALL', oneNight: 'ONE NIGHT ONLY', at: recap.from,
    });
    expect(photoWordsOf({ ...recap, titles: [] }, null)).toMatchObject({ room: t('recap.night'), watched: '' });
    expect(photoWordsOf({ ...recap, titles: ['W'.repeat(60)] }, null).watched).toBe(`We watched “${'W'.repeat(47)}…”`);
  });
});
