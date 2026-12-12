import path from "node:path";
import { defineConfig } from "vitest/config";

const appRoot = path.resolve(__dirname);
const repoRoot = path.resolve(__dirname, "../..");

export default defineConfig({
  resolve: {
    alias: { "@": appRoot },
  },
  test: {
    environment: "jsdom",
    // Root at the monorepo so lcov SF paths are `apps/grab-help-docs/...`
    // and Codecov's flag_management paths match without path-fixing guesses.
    root: repoRoot,
    include: ["apps/grab-help-docs/test/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/.next/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "lcov"],
      reportsDirectory: "apps/grab-help-docs/coverage",
      reportOnFailure: true,
      // Only the code-graph surface the suite exercises — not the whole Next
      // app (pages, MDX content, Fumadocs wiring). Matches what Codecov flags
      // under grab-help-docs.
      include: [
        "apps/grab-help-docs/components/fumadocs/codegraph/**/*.{ts,tsx}",
        "apps/grab-help-docs/lib/fumadocs/code-graph/**/*.{ts,tsx}",
      ],
      exclude: [
        "**/node_modules/**",
        "**/.next/**",
        "**/coverage/**",
        "**/*.d.ts",
        "**/*.{test,spec}.{ts,tsx}",
      ],
    },
  },
});
