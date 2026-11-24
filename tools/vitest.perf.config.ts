import { defineConfig } from 'vitest/config';

// Timing tests only, one file at a time, so nothing else competes for the CPU.
export default defineConfig({
  test: { environment: 'node', include: ['src/**/*.perf.test.ts'], fileParallelism: false, testTimeout: 120000 },
});
