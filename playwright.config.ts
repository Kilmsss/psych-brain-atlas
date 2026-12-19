import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  timeout: 90_000,
  workers: 1,
  use: {
    channel: 'msedge', offline: true, serviceWorkers: 'block',
    reducedMotion: 'reduce', viewport: { width: 1366, height: 768 },
  },
})
