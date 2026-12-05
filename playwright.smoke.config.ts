import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './tests/smoke', use: { baseURL: 'http://127.0.0.1:3007' }, webServer: { command: 'npm run dev -- --hostname 127.0.0.1 --port 3007', url: 'http://127.0.0.1:3007', reuseExistingServer: !process.env.CI, timeout: 120_000 } });
