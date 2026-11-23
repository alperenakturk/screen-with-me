// Draw & Guess word themes (P10; DG4 added `kids`). A small module of its own, so the page's chunk gets the theme ids
// without the word lists (those stay on the server: `draw-words.ts`). New themes are only appended.

export const DRAW_CATEGORIES = ['animals', 'food', 'home', 'places', 'transport', 'nature', 'jobs', 'sports', 'things', 'cinema', 'fantasy', 'actions', 'kids'] as const;
export type DrawCategory = (typeof DRAW_CATEGORIES)[number];
