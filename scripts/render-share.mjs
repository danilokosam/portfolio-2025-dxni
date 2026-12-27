import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Render a dedicated social card with the actual hero assets and self-hosted typeface.
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    reducedMotion: 'reduce',
  });
  const html = (await readFile('dist/index.html', 'utf8')).replace(
    /<script\b[^>]*>[\s\S]*?<\/script>/gi,
    '',
  );
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://portfolio.local') return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
    return route.fulfill({ path: resolve('dist', '.' + url.pathname) });
  });
  page.setDefaultTimeout(5000);
  await page.goto('https://portfolio.local/');
  await page.addStyleTag({
    content: `
  body,main,#home,.hero{width:1200px;height:630px;min-height:0;margin:0;padding:0;overflow:hidden}
  header,.chapter,footer,.scroll,.intro :is(.status,.summary,.actions,.links){display:none}
  #home{background:radial-gradient(ellipse at 50% 34%,#164886,#091630 48%,#050a16 88%)}
  .hero{display:flex;flex-direction:column-reverse;justify-content:center;align-items:center;gap:0}
  .art{position:absolute;width:424px;height:424px;top:10px}
  .intro{text-align:center;position:absolute;bottom:40px}
  .intro h1{font-size:92px;margin:0 0 7px;font-weight:760}
  .role{font-size:45px;font-weight:530;letter-spacing:-.036em}
  .waves{opacity:1;height:66%;bottom:3%;mask-image:linear-gradient(to right,#000 0%,transparent 33% 67%,#000 100%)}
  .water i{opacity:.42}
  .ts b{font-size:18px}
 `,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#portrait img').evaluate((img) => img.decode());
  await page.screenshot({ path: 'public/daniel-portfolio.jpg', type: 'jpeg', quality: 92 });
} finally {
  await browser.close();
}
