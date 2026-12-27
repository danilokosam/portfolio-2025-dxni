import { test, expect } from '@playwright/test';

test.use({ javaScriptEnabled: false });
test('social cards and crawler files work without browser scripts', async ({ page, request }) => {
  await page.goto('/');
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(canonical).toMatch(/^https:\/\/[^/]+\/$/);
  const meta = (key: string) =>
    page.locator(`meta[property="${key}"],meta[name="${key}"]`).getAttribute('content');
  const title = await page.title();
  const description = await meta('description');
  expect(description?.length).toBeGreaterThan(80);
  const image = await meta('og:image');
  expect(image).toBe(canonical + 'daniel-portfolio.jpg');
  expect(await meta('og:url')).toBe(canonical);
  expect(await meta('twitter:card')).toBe('summary_large_image');
  for (const prefix of ['og', 'twitter']) {
    expect(await meta(prefix + ':title')).toBe(title);
    expect(await meta(prefix + ':description')).toBe(description);
    expect(await meta(prefix + ':image')).toBe(image);
    expect(await meta(prefix + ':image:alt')).toBeTruthy();
  }
  const jpg = await request.get(new URL(image!).pathname);
  expect(jpg.ok()).toBeTruthy();
  expect(jpg.headers()['content-type']).toContain('image/jpeg');
  expect((await jpg.body()).length).toBeLessThan(300000);
  const graph = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  );
  expect(
    graph['@graph'].find((obj: { '@type': string }) => obj['@type'] === 'ProfilePage').hasPart,
  ).toHaveLength(8);
  expect(await (await request.get('/robots.txt')).text()).toContain(
    'Sitemap: ' + canonical + 'sitemap.xml',
  );
  expect(await (await request.get('/sitemap.xml')).text()).toContain(
    '<loc>' + canonical + '</loc>',
  );
  await expect(page.locator('.preview noscript img')).toHaveCount(8);
  const declared = [Number(await meta('og:image:width')), Number(await meta('og:image:height'))];
  await page.goto('/daniel-portfolio.jpg');
  const dimensions = await page
    .locator('img')
    .evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
  expect(dimensions).toEqual(declared);
  expect(dimensions).toEqual([1200, 630]);
});
