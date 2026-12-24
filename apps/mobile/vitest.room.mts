import { defineConfig } from 'vitest/config';

/** `npm run room -- <address>`: the app's own room code against a real server. Needs one, so `npm test` leaves it out. */
export default defineConfig({ test: { include: ['test/room.check.ts'], testTimeout: 60_000, hookTimeout: 20_000 } });
