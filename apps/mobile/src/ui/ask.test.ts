import { afterEach, describe, expect, it, vi } from 'vitest';
import { answer, ask, onQuestion, question, tell } from './ask.ts';

describe('questions', () => {
  afterEach(() => { for (let q = question(); q; q = question()) answer(q, false); });

  it('one at a time; each answer goes to the question that was seen', () => {
    const [leave, stay, gone] = [vi.fn(), vi.fn(), vi.fn()];
    ask('Leave the room?', undefined, { text: 'Leave', onPress: leave }, { text: 'Stay', onPress: stay });
    ask('Forget it?', 'It is gone then.', { text: 'Forget', onPress: gone });
    const first = question()!;
    expect(first.title).toBe('Leave the room?');
    answer(first, false);
    // A second tap that was already on its way.
    answer(first, true);
    expect([leave.mock.calls.length, stay.mock.calls.length, gone.mock.calls.length]).toEqual([0, 1, 0]);
    answer(question()!, true);
    expect(gone).toHaveBeenCalledOnce();
    expect(question()).toBeNull();
  });

  it('an answer may ask the next thing', () => {
    ask('Delete?', undefined, { text: 'Delete', onPress: () => tell('Your data is gone', undefined, 'OK') });
    answer(question()!, true);
    expect(question()).toMatchObject({ title: 'Your data is gone', no: null });
  });

  it('tells whoever shows it', () => {
    const seen = vi.fn();
    const off = onQuestion(seen);
    tell('Hello', undefined, 'OK');
    off();
    answer(question()!, true);
    expect(seen).toHaveBeenCalledOnce();
  });
});
