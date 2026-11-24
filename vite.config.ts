import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: './',
  plugins: [react()],
  // 98.css 0.1.21 contains `@media (not(hover))`, which the default CSS minifier (lightningcss)
  // rejects. The stylesheet is small, so ship it unminified.
  build: { cssMinify: false },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    // Timing tests run alone (npm run test:perf): under the parallel suite the
    // 200-seed surprise test saturates the CPU and timings mean nothing.
    exclude: ["**/node_modules/**", "src/**/*.perf.test.ts"],
    testTimeout: 60000,
    // At most 6 test processes. With one per core (20) every process loads all
    // six fonts, and together with Kiro, Docker and VS Code this machine (16 GB)
    // ran out of memory and the IDE crashed (Day 3).
    maxWorkers: 6,
  },
});
