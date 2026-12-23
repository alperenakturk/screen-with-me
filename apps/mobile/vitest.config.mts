import { defineConfig } from 'vitest/config';

// Only plain TypeScript is tested here (no phone, no React): the parts that decide something.
export default defineConfig({ test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs', 'plugins/**/*.test.ts'] } });
