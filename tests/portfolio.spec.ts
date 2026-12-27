import { test, expect } from '@playwright/test';

test('the first view stays light and the portrait respects reduced motion', async ({
  page,
}, info) => {
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url()));
  await page.goto('/');
  await expect(page.locator('.card:visible')).toHaveCount(6);
  expect(requests.some((url) => /portrait\.|\/projects\//.test(url))).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const portrait = page.locator('#portrait');
  await portrait.hover({ position: { x: 120, y: 170 } });
  if (info.project.name === 'mobile') {
    await expect(portrait.locator('img')).toBeVisible();
    expect(requests.some((url) => url.includes('portrait.'))).toBe(false);
  } else {
    const canvas = portrait.locator('canvas');
    await expect(canvas).toBeVisible();
    const before = await canvas.screenshot();
    await portrait.hover({ position: { x: 345, y: 215 } });
    await expect.poll(async () => before.equals(await canvas.screenshot())).toBe(false);
  }
});

test('theme, navigation, project filters and keyboard dismissal', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  if (info.project.name === 'mobile') await page.locator('#toggle').click();
  await page.locator('nav').getByText('Projects').click();
  await expect(page).toHaveURL(/#projects$/);
  await expect
    .poll(() =>
      page.locator('#projects').evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(1);
  for (const [name, count] of [
    ['Websites', 2],
    ['Apps', 3],
    ['3D & games', 3],
    ['All', 6],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.locator('.card:visible')).toHaveCount(count);
  }
  await page.locator('.more').click();
  await expect(page.locator('.card:visible')).toHaveCount(8);
  await page.getByRole('button', { name: 'View B2B Wholesale project' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('hexagonal architecture');
  await expect
    .poll(() => dialog.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('the contact form keeps failed drafts and resets after a successful retry', async ({
  page,
}) => {
  let success = false;
  await page.route('https://api.emailjs.com/**', (r) =>
    r.fulfill({
      status: success ? 200 : 500,
      body: success ? 'OK' : 'Failed',
      headers: { 'Access-Control-Allow-Origin': '*' },
    }),
  );
  await page.goto('/#contact');
  await page.getByLabel('Name', { exact: true }).fill('Test');
  await page.getByLabel('Email', { exact: true }).fill('test@example.com');
  const message = page.getByLabel('Message', { exact: true });
  await message.fill('Test message');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('output')).toContainText('Couldn’t send');
  await expect(message).toHaveValue('Test message');
  success = true;
  await page.clock.setFixedTime(new Date(Date.now() + 11000));
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('output')).toContainText('has been sent');
  await expect(message).toHaveValue('');
});

test('scrolling opens the three full-screen scenes and rewinds them', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const chapters = page.locator('.chapter');
  await expect(chapters).toHaveCount(3);
  for (const [i, t] of [0.37, 0.68, 0.72].entries()) {
    const chapter = chapters.nth(i);
    const seek = async (progress: number) => {
      await chapter.evaluate(async (el, fraction) => {
        const travel = el.querySelector<HTMLElement>('.landing')!.offsetTop;
        window.scrollTo({
          top: (el as HTMLElement).offsetTop + travel * fraction,
          behavior: 'instant',
        });
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
      }, progress);
    };
    await seek(t);
    const stage = chapter.locator('.stage');
    await expect(stage).toBeVisible();
    const rect = await stage.boundingBox();
    expect(rect!.height).toBe(page.viewportSize()!.height);
    expect(rect!.width).toBe(page.viewportSize()!.width);
    expect(Math.abs(rect!.y)).toBeLessThan(1);
    const preview = chapter.locator('.aperture');
    await expect(preview).toHaveCSS('opacity', '1');
    await expect(preview).toHaveCSS('clip-path', i === 2 ? /circle/ : /inset/);
    if (i === 1) await expect(chapter.locator('.laser')).toHaveCSS('opacity', '1');
    await seek(1);
    await expect(stage).toBeHidden();
    await expect(preview).toHaveCSS('clip-path', 'none');
    await expect(preview).toHaveCSS('pointer-events', 'auto');
    await expect(chapter.locator('.laser')).toBeHidden();
    await seek(t);
    await expect(stage).toBeVisible();
    await seek(1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
});
