import { expect, it, vi } from 'vitest';
import { createSharedLinks } from './shared-link.ts';

const ORIGIN = 'https://moviemigo.example';
function make(inRoom = false) {
  const tickets: string[] = [];
  const links = createSharedLinks({ origin: ORIGIN, inRoom: () => inRoom, ticket: (id) => tickets.push(id) });
  return { links, tickets };
}

it('keeps a YouTube link, also in the middle of a sentence, until somebody takes it', () => {
  const { links } = make();
  const heard = vi.fn();
  links.subscribe(heard);
  links.arrived('Look at this! https://youtu.be/aqz-KE-bpKQ?si=abc ');
  expect(links.get()).toMatchObject({ text: 'https://youtu.be/aqz-KE-bpKQ', found: { kind: 'video', id: 'aqz-KE-bpKQ', short: false } });
  links.arrived('https://www.youtube.com/shorts/tPEE9ZwTmy0');
  expect(links.get()).toMatchObject({ text: 'https://youtube.com/shorts/tPEE9ZwTmy0', found: { kind: 'video', id: 'tPEE9ZwTmy0', short: true } });
  links.arrived('https://m.youtube.com/watch?v=aqz-KE-bpKQ&pp=ygUSYmxlbmRlciBvcGVuIG1vdmll');
  expect(links.get()).toMatchObject({ text: 'https://youtu.be/aqz-KE-bpKQ' });
  links.clear();
  links.clear();
  expect(links.get()).toBeNull();
  expect(heard).toHaveBeenCalledTimes(4);
});

it('the same link shared twice is two links', () => {
  const { links } = make();
  links.arrived('https://youtu.be/aqz-KE-bpKQ');
  const first = links.get()!.key;
  links.arrived('https://youtu.be/aqz-KE-bpKQ');
  expect(links.get()!.key).not.toBe(first);
});

it('an invite leads to the door of its room, never into it; inside a room it only waits', () => {
  const out = make();
  out.links.arrived('https://youtu.be/aqz-KE-bpKQ');
  out.links.arrived(`Come! ${ORIGIN}/r/friday42abc`);
  expect(out.tickets).toEqual(['friday42abc']);
  expect(out.links.get()).toBeNull();
  const inside = make(true);
  inside.links.arrived(`${ORIGIN}/r/friday42abc`);
  expect(inside.tickets).toEqual([]);
  expect(inside.links.get()?.found).toEqual({ kind: 'room', id: 'friday42abc' });
});

it('nothing, empty text and links to other sites open nothing', () => {
  const { links, tickets } = make();
  for (const text of [null, '', '   ', '\u0000']) links.arrived(text);
  expect(links.get()).toBeNull();
  for (const text of ['https://example.com/r/friday42abc', 'javascript:alert(1)', 'moviemigo://dev', 'big buck bunny']) links.arrived(text);
  expect(tickets).toEqual([]);
  expect(links.get()?.found.kind).toBe('words');
});
