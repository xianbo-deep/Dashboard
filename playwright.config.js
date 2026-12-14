import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4187'
export default defineConfig({
  testDir: './tests',
  outputDir: './node_modules/.cache/orbit-tests',
  reporter: 'list',
  use: {
    baseURL,
    timezoneId: 'Asia/Shanghai',
    channel: process.env.ORBIT_BROWSER || (process.platform === 'win32' ? 'chrome' : undefined),
  },
  webServer: {
    command: 'npm run preview -- --outDir node_modules/.cache/orbit-e2e --host 127.0.0.1 --port 4187 --strictPort',
    url: baseURL,
  },
})
