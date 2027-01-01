import { expect, it } from 'vitest';
import { bulbsOf, createTryout, type TryPhone } from './tryout.ts';

type Said = 'yes' | 'no' | 'never';
function setUp(said: Partial<Record<'mic' | 'cam', Said>> = {}) {
  let loud = 0;
  const asked: string[] = [];
  const open = new Set<string>();
  const waits: (() => void)[] = [];
  let slow = false;
  const later = async () => { if (slow) await new Promise<void>((resolve) => waits.push(resolve)); };
  const phone: TryPhone = {
    async allow() { asked.push('mic'); await later(); return said.mic ?? 'yes'; },
    async allowCam() { asked.push('cam'); await later(); return said.cam ?? 'yes'; },
    async mic() { await later(); open.add('mic'); return { level: () => loud, close: () => void open.delete('mic') }; },
    async cam() { await later(); open.add('cam'); return { at: 'picture', front: true, close: () => void open.delete('cam') }; },
  };
  const tryout = createTryout(phone);
  return { tryout, phone, asked, open, speak: (how: number) => { loud = how; }, slowly: () => { slow = true; }, go: async () => { waits.shift()?.(); await new Promise((resolve) => setTimeout(resolve)); } };
}

it('asks for nothing and opens nothing before the tap that wants it', async () => {
  const { tryout, asked, open } = setUp();
  expect([asked, open.size, tryout.get().mic, tryout.get().cam]).toEqual([[], 0, 'no', 'no']);
  await tryout.mic();
  expect([asked, [...open], tryout.get().mic, tryout.get().cam]).toEqual([['mic'], ['mic'], 'yes', 'no']);
  await tryout.cam();
  expect([asked, [...open].sort(), tryout.get().picture]).toEqual([['mic', 'cam'], ['cam', 'mic'], { at: 'picture', front: true }]);
});

it('closes one of them with a second tap and both when it is over', async () => {
  const { tryout, open } = setUp();
  await tryout.mic();
  await tryout.cam();
  await tryout.cam();
  expect([[...open], tryout.get().cam, tryout.get().picture]).toEqual([['mic'], 'no', null]);
  await tryout.cam();
  tryout.close();
  expect([open.size, tryout.get()]).toEqual([0, { mic: 'no', cam: 'no', picture: null, heard: false }]);
});

it('opens nothing for somebody who has gone while the phone asked, and lets go of what came too late', async () => {
  const asking = setUp();
  asking.slowly();
  void asking.tryout.mic();
  asking.tryout.close();
  await asking.go();
  await asking.go();
  expect([asking.open.size, asking.tryout.get().mic]).toEqual([0, 'no']);
  const late = setUp();
  late.slowly();
  void late.tryout.cam();
  await late.go();
  late.tryout.close();
  await late.go();
  expect([late.open.size, late.tryout.get().cam]).toEqual([0, 'no']);
});

it('says why there is nothing, and a tap tries once more', async () => {
  const no = setUp({ mic: 'no', cam: 'never' });
  await no.tryout.mic();
  await no.tryout.cam();
  expect([no.tryout.get().mic, no.tryout.get().cam, no.open.size]).toEqual(['refused', 'never', 0]);
  await no.tryout.mic();
  expect(no.asked).toEqual(['mic', 'cam', 'mic']);
  const broken = setUp();
  broken.phone.mic = () => Promise.reject(new Error('busy'));
  await broken.tryout.mic();
  expect(broken.tryout.get().mic).toBe('failed');
});

it('knows the microphone works once a voice has been heard for a moment, not at a click', async () => {
  const { tryout, speak } = setUp();
  expect(tryout.listen()).toBe(0);
  await tryout.mic();
  speak(0.4);
  tryout.listen();
  speak(0);
  for (let i = 0; i < 9; i++) tryout.listen();
  expect(tryout.get().heard).toBe(false);
  speak(0.1);
  for (let i = 0; i < 4; i++) tryout.listen();
  expect(tryout.get().heard).toBe(true);
  await tryout.mic();
  expect(tryout.get().heard).toBe(false);
});

it('is left open while another page of the phone stands before it only if nothing is open yet', async () => {
  const { tryout, open, slowly, go } = setUp();
  await tryout.cam();
  slowly();
  void tryout.mic();
  tryout.away();
  expect([open.size, tryout.get().cam, tryout.get().mic]).toEqual([0, 'no', 'coming']);
  await go();
  await go();
  expect(tryout.get().mic).toBe('yes');
});

it('lights more bulbs for a louder voice, none for silence', () => {
  expect([bulbsOf(0, 7), bulbsOf(0.004, 7), bulbsOf(1, 7)]).toEqual([0, 0, 7]);
  const voice = [0.02, 0.05, 0.1, 0.2, 0.3].map((how) => bulbsOf(how, 7));
  expect(voice).toEqual([...voice].sort((a, b) => a - b));
  expect(voice[0]).toBeGreaterThan(0);
  expect(voice.at(-1)).toBe(7);
});
