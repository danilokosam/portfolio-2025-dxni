import { defineConfig } from 'astro/config';

const site =
  process.env.SITE_URL ||
  (process.env.NETLIFY && process.env.URL) ||
  'https://portfolio-2025-dxni.netlify.app/';

export default defineConfig({
  site: new URL(site).origin,
  output: 'static',
  devToolbar: { enabled: false },
  vite: { envPrefix: ['PUBLIC_', 'VITE_SERVICE_ID', 'VITE_TEMPLATE_ID', 'VITE_PUBLIC_KEY'] },
});
