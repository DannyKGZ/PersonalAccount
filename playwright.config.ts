import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: process.env.DEMO_URL || 'http://127.0.0.1:4173/',
    channel: process.env.BROWSER_CHANNEL,
    locale: 'ru-RU',
  },
  globalSetup: process.env.DEMO_URL ? undefined : './tests/preview.ts',
})
