import { REPORT_LINES, REPORT_NAME_MAX, REPORT_NOTE_MAX, validateReport } from '@swm/shared/feedback';
import { describe, expect, it } from 'vitest';
import { DANGER, noteMax, REASONS, reportOf } from './report.ts';

const base = { room: 'friday123', name: 'Alex', lines: ['one', 'two'], note: '' };

describe('reportOf', () => {
  it('is what the server takes, word for word, with nothing it did not ask for', () => {
    for (const reason of REASONS) {
      const report = reportOf({ ...base, reason, note: ' he said it again ' });
      expect(validateReport(JSON.parse(JSON.stringify(report))), reason).toEqual(report);
    }
    expect(reportOf({ ...base, reason: 'abuse' })).toEqual({ kind: 'report', reason: 'abuse', room: 'friday123', name: 'Alex', lines: ['one', 'two'] });
  });

  it('says a danger in the note, first and in English, because the server has no name for it yet', () => {
    expect(DANGER).toEqual(['child', 'danger']);
    expect(reportOf({ ...base, reason: 'child' })).toMatchObject({ reason: 'other', note: 'A CHILD MAY BE AT RISK' });
    expect(reportOf({ ...base, reason: 'danger', note: 'She said where she is.' })).toMatchObject({ reason: 'other', note: 'SOMEONE IS IN DANGER\nShe said where she is.' });
  });

  it('cuts what is too long, never the danger in front', () => {
    const report = reportOf({ reason: 'danger', room: 'friday123', name: 'A'.repeat(90), lines: Array.from({ length: 9 }, (_, i) => `${i}`.repeat(900)), note: 'x'.repeat(2000) });
    expect(report.note).toHaveLength(REPORT_NOTE_MAX);
    expect(report.note!.startsWith('SOMEONE IS IN DANGER\nx')).toBe(true);
    expect([report.name.length, report.lines.length, report.lines.at(-1)![0]]).toEqual([REPORT_NAME_MAX, REPORT_LINES, '8']);
    expect(validateReport(report)).toEqual(report);
  });

  it('says how long a note may be, so the end of it is never lost', () => {
    for (const reason of REASONS) expect(reportOf({ ...base, reason, note: `${'x'.repeat(noteMax(reason) - 3)}end` }).note!.endsWith('xend'), reason).toBe(true);
    expect([noteMax('abuse'), noteMax('danger') < REPORT_NOTE_MAX]).toEqual([REPORT_NOTE_MAX, true]);
  });

  it('leaves out empty lines and has a name in any case', () => {
    expect(reportOf({ ...base, reason: 'spam', name: '  ', lines: ['', ' ', 'x'] })).toMatchObject({ name: '?', lines: ['x'] });
  });
});
