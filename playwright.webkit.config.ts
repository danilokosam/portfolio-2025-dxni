import config from './playwright.config';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  ...config,
  workers: 2,
  use: { baseURL: config.use?.baseURL, browserName: 'webkit' },
  testMatch: ['**/position.spec.ts', '**/metadata.spec.ts', '**/language.spec.ts'],
});
