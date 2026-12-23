import { defineConfig, devices } from "@playwright/test";

import { e2eDatabaseUrl } from "./e2e/env";

const port = 3100;
// Con un Chromium propio (CI, contenedores) no está el ffmpeg de Playwright que graba los videos.
const chromiumPath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

// Requiere un build previo (`npm run build`). El servidor usa la base aislada de E2E,
// nunca la de desarrollo: ver docs/operations.md.
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: chromiumPath ? "off" : "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { executablePath: chromiumPath },
      },
    },
  ],
  webServer: {
    command: `npm run start -- -p ${port}`,
    url: `http://127.0.0.1:${port}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { DATABASE_URL: e2eDatabaseUrl() },
  },
});
