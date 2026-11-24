import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Timing tests run alone (npm run test:perf): under the parallel suite the
    // 200-seed surprise test saturates the CPU and timings mean nothing.
    exclude: ["**/node_modules/**", "src/**/*.perf.test.ts"],
    testTimeout: 60000,
  },
});
