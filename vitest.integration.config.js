import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["backend/tests/integration/**/*.test.js"],
    globalSetup: "backend/tests/integration/support/globalSetup.js",
    setupFiles: "backend/tests/integration/support/setupTests.js",
    fileParallelism: false, // all files share one database
    testTimeout: 15000,
  },
});
