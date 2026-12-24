import { requireOptionalNativeModule } from 'expo';

/** Our own small part inside the phone (modules/phone). Each system has only what it needs. */
interface PhonePart { takeSharedText?(): string | null; keepOutOfBackups?(): boolean }
const part = requireOptionalNativeModule<PhonePart>('MoviemigoPhone');

/** What another app shared with us since the last time we asked (Android). */
export const takeSharedText = (): string | null => part?.takeSharedText?.() ?? null;

/** iPhone: the folder of the app's own store stays out of every backup. Android does it with a rule (plugins/with-no-backup.js). */
export const keepOutOfBackups = (): void => { part?.keepOutOfBackups?.(); };
