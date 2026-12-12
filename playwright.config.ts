import { defineConfig } from '@playwright/test'

export default defineConfig({
  timeout: 60000,
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    gracefulShutdown: { signal: 'SIGTERM', timeout: 3000 },
    command:
      'npm run build && vite preview --bypass-lock --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
  },
})
