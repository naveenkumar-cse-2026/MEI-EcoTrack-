// Playwright configuration for MEI EcoTrack E2E Authentication & RBAC Suite
// Run with: PLAYWRIGHT_BASE_URL=https://mei-ecotrack.vercel.app npx playwright test

export default {
  testDir: './tests',
  timeout: 45_000,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'https://mei-ecotrack.vercel.app',
    headless: true,
  },
};
