import { chromium } from 'playwright';
import { stripTypeScriptTypes } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';

// Render the very same resting pose that visitors see on pointer entry.
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  const source = stripTypeScriptTypes(await readFile('src/scripts/portrait.ts', 'utf8'));
  await page.route('http://portrait.local/**', (route) => {
    const file = new URL(route.request().url()).pathname;
    if (file === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script><canvas></canvas>`,
      });
    if (file === '/portrait.js')
      return route.fulfill({ contentType: 'text/javascript', body: source });
    return route.fulfill({ path: 'node_modules/three' + file });
  });
  await page.goto('http://portrait.local/');
  const poster = await page.evaluate(async () => {
    const { createPortrait } = await import('/portrait.js');
    const canvas = document.querySelector('canvas');
    createPortrait(canvas, 960);
    return canvas.toDataURL('image/webp', 0.93);
  });
  await writeFile('public/daniel.webp', Buffer.from(poster.split(',')[1], 'base64'));
} finally {
  await browser.close();
}
