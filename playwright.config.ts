import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4333';
export default defineConfig({
  testDir: 'tests',
  use: { baseURL, launchOptions: { args: ['--enable-unsafe-swiftshader'] } },
  globalSetup: './tests/setup.ts',
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' } },
  ],
});
