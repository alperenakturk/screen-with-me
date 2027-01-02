import type { SoloKind } from '@swm/shared/games/catalog';
import type { PlainStore } from '../../core/stores.ts';
import type { Language } from '../../texts/index.ts';
import { createFrames, type FramesSession } from './frames/frames-store.ts';

/** The games alone (card APP23), under the website's names for them. Last Heart is not one of them: the stores' age limits. */
export const SOLO_GAMES = ['word'] as const satisfies readonly SoloKind[];
export type SoloGame = (typeof SOLO_GAMES)[number];

/** A game I play alone: it lives as long as it is open, and everything worth keeping is written down at once. */
export type Solo = { readonly what: 'word'; readonly session: FramesSession };

export const playAlone = (plain: PlainStore, language: () => Language) => (game: SoloGame): Solo => ({ what: game, session: createFrames({ plain, lang: language() }) });
