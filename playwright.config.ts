import { defineConfig, devices } from "@playwright/test";

// Tests run on the built site, under the same subpath as GitHub Pages. Run `npm run build` first.
const url = "http://localhost:4173/daddykogi/";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: url, trace: "retain-on-failure" },
  projects: [
    { name: "laptop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["iPhone 15"] },
  ],
  webServer: { command: "npx vite preview --base /daddykogi/ --port 4173 --strictPort", url },
});
