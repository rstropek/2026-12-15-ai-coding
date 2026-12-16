import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Pixel 7"],
    viewport: { width: 390, height: 844 },
    // Skips the waiting times of the animations. Single tests switch it off.
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
  // The production build, because that is what the family gets to see.
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    // A server left over from before would silently test an old build.
    reuseExistingServer: false,
  },
});
