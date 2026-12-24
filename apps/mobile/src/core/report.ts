import { REPORT_LINE_MAX, REPORT_LINES, REPORT_NAME_MAX, REPORT_NOTE_MAX, validateReport, type Report, type ReportReason } from '@swm/shared/feedback';

/** What can be wrong, in the order the list shows it (docs/internal/design/mobile-app/phone-8-safety.png). */
export const REASONS = ['abuse', 'sexual', 'child', 'danger', 'spam', 'other'] as const;
export type Reason = (typeof REASONS)[number];
/** Here the emergency number comes first: we read reports within 72 hours, not within minutes. */
export const DANGER: readonly Reason[] = ['child', 'danger'];

/** The server has four names for a reason. The other two stand in the note, for whoever reads the report. */
const SAID: Partial<Record<Reason, string>> = { child: 'A CHILD MAY BE AT RISK', danger: 'SOMEONE IS IN DANGER' };
const nameOf = (reason: Reason): ReportReason => (reason === 'child' || reason === 'danger' ? 'other' : reason);

/** So long the note may be: where a line of ours stands in front of it, a little less. */
export const noteMax = (reason: Reason): number => REPORT_NOTE_MAX - (SAID[reason] ? SAID[reason].length + 1 : 0);

export interface ReportParts { reason: Reason; room: string; name: string; lines: readonly string[]; note: string }

/** The report as it goes out: what the room saw anyway, and the note. Never an id of this phone or of the person. */
export function reportOf({ reason, room, name, lines, note }: ReportParts): Report {
  const said = [SAID[reason], note.trim()].filter(Boolean).join('\n').slice(0, REPORT_NOTE_MAX).trim();
  const last = lines.map((line) => line.slice(0, REPORT_LINE_MAX)).filter((line) => line.trim()).slice(-REPORT_LINES);
  const report: Report = { kind: 'report', reason: nameOf(reason), room, name: name.trim().slice(0, REPORT_NAME_MAX) || '?', lines: last, ...(said ? { note: said } : {}) };
  // The server cleans it the same way; done here too, what is sent is what arrives.
  return validateReport(report) ?? report;
}
