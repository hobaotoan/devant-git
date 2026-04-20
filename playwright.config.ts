import { defineConfig } from '@playwright/test'
import { config } from 'dotenv'
import { resolve } from 'path'

// Load environment: bun test --env=staging → env.staging
const env = process.env.TEST_ENV || 'dev'
config({ path: resolve(__dirname, `env.${env}`) })

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: '50%',
  retries: 1,
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    channel: 'chrome',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'default', use: {} },
  ],
})
