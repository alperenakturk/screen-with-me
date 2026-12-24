/** Where a person reaches us without the app's help. The site shows the same address (`apps/web/src/ui/report.ts`, the terms). */
export const CONTACT = 'screenwithme.app@gmail.com';

/** Opens the phone's mail app with a subject. Never a name, a chat line or a note: those the person writes themselves. */
export const mailTo = (subject: string): string => `mailto:${CONTACT}?subject=${encodeURIComponent(subject)}`;
