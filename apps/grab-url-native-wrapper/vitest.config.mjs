/// <reference types="vitest/config" />
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(appRoot, "../..");

// Per-package Vitest setup. Coverage is written under this app's
// coverage/lcov.info so Codecov can flag it under "native-app-wrapper".
// Project root is the monorepo so SF paths are `apps/grab-url-native-wrapper/...`.
export default defineConfig({
  test: {
    environment: "node",
    root: repoRoot,
    include: [
      "apps/grab-url-native-wrapper/{test,tests,src}/**/*.{test,spec}.{js,mjs,ts,tsx}",
    ],
    exclude: ["**/node_modules/**", "**/dist/**"],
    // Infrastructure is in place before every package has a suite.
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "lcov"],
      reportsDirectory: "apps/grab-url-native-wrapper/coverage",
      reportOnFailure: true,
      include: [
        "apps/grab-url-native-wrapper/bin/**/*.{js,mjs}",
        "apps/grab-url-native-wrapper/scripts/**/*.{js,mjs}",
      ],
      exclude: [
        "**/node_modules/**",
        "**/dist/**",
        "**/build/**",
        "**/coverage/**",
        "**/demo/**",
        "**/*.d.ts",
        "**/*.config.*",
        "**/*.{test,spec}.*",
        "**/*.template.*",
      ],
    },
  },
});
