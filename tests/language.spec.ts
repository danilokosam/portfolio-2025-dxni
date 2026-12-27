import { test, expect, type Page } from '@playwright/test';

const keys = (page: Page) =>
  page
    .locator('[data-t]')
    .evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.t!).sort());

test('both languages are complete pages that point at each other', async ({ page, request }) => {
  await page.goto('/');
  const english = await keys(page);
  expect(new Set(english).size).toBe(english.length);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  await page.goto('/es/');
  expect(await keys(page)).toEqual(english);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('h1')).toHaveText('Hola, soy Daniel');
  await expect(page).toHaveTitle(/Desarrollador/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical + 'es/');
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', canonical!);
  await expect(page.locator('link[hreflang="es"]')).toHaveAttribute('href', canonical + 'es/');
  expect(await (await request.get('/sitemap.xml')).text()).toContain(canonical + 'es/</loc>');
});

for (const reducedMotion of ['no-preference', 'reduce'] as const)
  test(`switching keeps the place and the draft (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/#contact');
    await page.getByLabel('Message', { exact: true }).fill('Hola');
    const offset = () =>
      page.locator('.contact h2').evaluate((el) => el.getBoundingClientRect().top);
    const before = await offset();
    await page.getByRole('link', { name: 'Cambiar a español' }).click();
    await expect(page.locator('.contact h2')).toHaveText('Hablemos');
    await expect(page).toHaveURL(/\/es\/#contact$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.getByLabel('Mensaje', { exact: true })).toHaveValue('Hola');
    await expect.poll(async () => Math.abs((await offset()) - before)).toBeLessThan(3);
    await expect(page.locator('html')).not.toHaveAttribute('data-switching');
    // Scripts keep working on the translated page.
    await page.getByRole('button', { name: 'Cambiar al modo claro' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).not.toHaveAttribute('data-switching');
    await expect(page.locator('#theme')).toHaveAccessibleName('Cambiar al modo oscuro');
    await page.getByRole('link', { name: 'Switch to English' }).click();
    await expect(page.locator('.contact h2')).toHaveText('Get in touch');
    await expect(page).toHaveURL(/4333\/#contact$/);
    await expect(page.locator('#theme')).toHaveAccessibleName('Switch to dark mode');
  });

test('pressing the theme button quickly settles on the last choice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.evaluate(() => {
    const button = document.querySelector<HTMLButtonElement>('#theme')!;
    for (let i = 0; i < 5; i++) button.click();
  });
  await expect(page.locator('html')).not.toHaveAttribute('data-switching');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
  expect(errors).toEqual([]);
});

test('the Spanish header and hero fit every width', async ({ page }) => {
  await page.goto('/es/');
  for (const width of [320, 360, 390, 768, 800, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const layout = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const nav = box('nav');
      const inline = getComputedStyle(document.querySelector('#toggle')!).display === 'none';
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        brand: (inline ? nav.left : box('.switches').left) - box('.brand').right,
        switches: inline ? box('.switches').left - nav.right : 1,
      };
    });
    expect(layout.overflow, String(width)).toBeLessThanOrEqual(0);
    expect(layout.brand, String(width)).toBeGreaterThan(0);
    expect(layout.switches, String(width)).toBeGreaterThan(0);
  }
});
