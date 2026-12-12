import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  timeout: 90000,
  workers: 3,
  use: { channel: 'chrome', reducedMotion: 'no-preference' },
})
