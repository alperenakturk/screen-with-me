import { validateFeedback, type Feedback, type FeedbackKind } from '@swm/shared/feedback';

export interface Letter { kind: FeedbackKind; text: string; email: string; /** Which app and phone, only if the person sends it along. */ about: { app: string; system: string } | null }

/** A word to us as the server takes it, or what is still wrong with it. */
export function feedbackOf({ kind, text, email, about }: Letter): Feedback | 'text' | 'email' {
  const info = about ? { info: { site: `app ${about.app}`, browser: about.system } } : {};
  if (!validateFeedback({ kind, text })) return 'text';
  return validateFeedback({ kind, text, email: email.trim(), ...info }) ?? 'email';
}
