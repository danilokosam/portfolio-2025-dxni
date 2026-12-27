import { build, preview, type AstroInlineConfig } from 'astro';
import type { FullConfig } from '@playwright/test';

export default async function setup(config: FullConfig) {
  const url = new URL(config.projects[0].use.baseURL!);
  const options: AstroInlineConfig = {
    logLevel: 'error',
    outDir: './.work/test-dist',
    server: { host: url.hostname, port: Number(url.port) },
    vite: {
      define: {
        'import.meta.env.VITE_SERVICE_ID': JSON.stringify('service_test'),
        'import.meta.env.VITE_TEMPLATE_ID': JSON.stringify('template_test'),
        'import.meta.env.VITE_PUBLIC_KEY': JSON.stringify('local_test'),
      },
    },
  };
  await build(options);
  const server = await preview(options);
  if (server.port !== Number(url.port)) {
    await server.stop();
    throw new Error('Test port is already in use');
  }
  return () => server.stop();
}
