import { describe, expect, it } from 'vitest';
import { createOutbox } from './chat-outbox.ts';

const words = (text: string, to: string | null = null, picture = false) => ({ text, to, picture, box: null });
const heard = (...texts: string[]) => texts.map((text) => ({ text, picture: false }));

describe('chat outbox', () => {
  it('forgets what the room shows, oldest first', () => {
    const box = createOutbox<null>();
    box.sent(words('one'));
    box.sent(words('two'));
    box.shown(null);
    expect(box.refused('rate_limited')).toMatchObject({ text: 'two' });
    expect(box.refused('rate_limited')).toBeNull();
  });

  it('gives back the oldest one when it was sent too fast', () => {
    const box = createOutbox<null>();
    box.sent(words('one'));
    box.sent(words('two', 'sam'));
    expect(box.refused('rate_limited')).toMatchObject({ text: 'one', to: null });
  });

  it('gives back the private one when its person has left, whatever was sent before it', () => {
    const box = createOutbox<null>();
    box.sent(words('to all'));
    box.sent(words('to one', 'sam'));
    expect(box.refused('private_gone')).toMatchObject({ text: 'to one', to: 'sam' });
    expect(box.refused('private_gone')).toBeNull();
  });

  it('other refusals are not about the chat', () => {
    const box = createOutbox<null>();
    box.sent(words('one'));
    expect(box.refused('not_host')).toBeNull();
    expect(box.refused('rate_limited')).toMatchObject({ text: 'one' });
  });

  it('a private message shown does not take a room message off', () => {
    const box = createOutbox<null>();
    box.sent(words('to all'));
    box.sent(words('to one', 'sam'));
    box.shown('sam');
    expect(box.refused('rate_limited')).toMatchObject({ text: 'to all' });
  });

  it('after the line broke, only what the room does not know was lost', () => {
    const box = createOutbox<null>();
    box.opened();
    box.sent(words('arrived'));
    box.sent(words('died with the line'));
    box.opened();
    expect(box.renewed(heard('arrived'))).toMatchObject({ lost: [{ text: 'died with the line' }], unsure: [] });
    expect(box.refused('rate_limited')).toBeNull();
  });

  it('the same words twice: one in the history counts once', () => {
    const box = createOutbox<null>();
    box.opened();
    box.sent(words('ok'));
    box.sent(words('ok'));
    box.opened();
    expect(box.renewed(heard('ok')).lost).toHaveLength(1);
  });

  it('nobody can tell whether a private word arrived: it is not called lost', () => {
    const box = createOutbox<null>();
    box.opened();
    box.sent(words('secret', 'sam'));
    box.opened();
    expect(box.renewed([])).toMatchObject({ lost: [], unsure: [{ text: 'secret' }] });
  });

  it('what was said on the new line before the room answered is still on its way', () => {
    const box = createOutbox<null>();
    box.opened();
    box.sent(words('old'));
    box.opened();
    box.sent(words('new'));
    expect(box.renewed([]).lost.map((one) => one.text)).toEqual(['old']);
    expect(box.refused('rate_limited')).toMatchObject({ text: 'new' });
  });

  it('a picture is only found again with a picture', () => {
    const box = createOutbox<null>();
    box.opened();
    box.sent(words('look', null, true));
    box.opened();
    expect(box.renewed(heard('look')).lost).toHaveLength(1);
  });
});
