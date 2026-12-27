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
    // A clip-path would add a mask layer that phones drop, making the section blink.
    await expect(preview).toHaveCSS('clip-path', 'none');
    const lens = chapter.locator('.lens');
    await expect(lens).toHaveCSS('clip-path', 'none');
    await expect(lens).toHaveCSS('overflow-y', 'clip');
    if (i === 1) await expect(chapter.locator('.laser')).toHaveCSS('opacity', '1');
    await seek(1);
    await expect(stage).toBeHidden();
    await expect(lens).toHaveCSS('overflow-y', 'visible');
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

test('the mobile menu fills the screen, holds focus and closes', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  const nav = page.locator('nav');
  const toggle = page.locator('#toggle');
  await expect(nav).toBeHidden();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [640, 320],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
    await toggle.click();
    await expect(nav).toBeVisible();
    expect(await nav.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    const last = (await nav.locator('a').last().boundingBox())!;
    expect(last.y + last.height).toBeLessThanOrEqual(height);
    await expect(page.locator('main')).toHaveAttribute('inert');
    await expect(nav.locator('[aria-current]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(toggle).toBeFocused();
    await expect(page.locator('main')).not.toHaveAttribute('inert');
  }
  await toggle.click();
  await nav.getByText('About').click();
  await expect(nav).toBeHidden();
  await expect(page).toHaveURL(/#about$/);
});

test('ambient light covers the page and rests with reduced motion', async ({ page }, info) => {
  await page.goto('/');
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  const ambient = page.locator('.ambient');
  await expect(ambient).toBeVisible();
  expect(await ambient.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize()! });
  await expect(ambient).toHaveCSS('pointer-events', 'none');
  await page.waitForTimeout(500);
  const before = await page.screenshot();
  await page.waitForTimeout(1500);
  expect(before.equals(await page.screenshot())).toBe(info.project.name === 'mobile');
});

test('opening the menu does not move or scroll the page', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  await page.evaluate(() => scrollTo({ top: 200, behavior: 'instant' }));
  await page.locator('#toggle').click();
  // Hiding the overflow removes classic scrollbars and resizes the page.
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'visible');
  await page.mouse.move(200, 500);
  await page.mouse.wheel(0, 600);
  await page.keyboard.press('PageDown');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(200);
  await page.keyboard.press('Escape');
  // The same holds for an open project, over its backdrop too.
  await page.locator('.details').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const top = await page.evaluate(() => scrollY);
  await page.mouse.move(5, 20);
  await page.mouse.wheel(0, 3000);
  await page.mouse.wheel(0, 3000);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(top);
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'visible');
});

test('preparing the scenes leaves no trace on the page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  // Interrupt the warm-up halfway, as an impatient visitor would.
  await page.waitForTimeout(250);
  await page.evaluate(() => scrollTo({ top: 200, behavior: 'instant' }));
  await page.waitForTimeout(300);
  const styles = () =>
    page
      .locator('.chapter > .pin')
      .evaluateAll((pins) => pins.map((pin) => (pin as HTMLElement).style.cssText));
  expect(await styles()).toEqual(['', '', '']);
  await page.reload();
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(styles).toEqual(['', '', '']);
  expect(errors).toEqual([]);
});

test('phones do not repaint the section or hidden artwork during a zoom', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const rocket = page.locator('.rocket');
  const seek = (t: number) =>
    rocket.evaluate((el, t) => {
      const travel = el.querySelector<HTMLElement>('.landing')!.offsetTop;
      scrollTo({ top: (el as HTMLElement).offsetTop + travel * t, behavior: 'instant' });
    }, t);
  await seek(0.4);
  await expect(rocket.locator('.burn')).toBeVisible();
  await seek(0.75);
  await expect(rocket.locator('.surface')).toHaveCSS('will-change', 'transform');
  await expect(rocket.locator('#message')).toHaveCSS('backdrop-filter', 'none');
  await expect(rocket.locator('.burn')).toBeHidden();
  // Nothing foreign may show if a frame arrives without the section.
  await expect(rocket.locator('.glare')).toHaveCSS('opacity', '0');
  await seek(0.4);
  await expect(rocket.locator('.burn')).toBeVisible();
});

test('project cards link to the live site and repository without opening the dialog', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const card = page.locator('.card').filter({ has: page.locator('#bandas') });
  const site = card.getByRole('link', { name: 'Live site: Samaniego Suena' });
  const repo = card.getByRole('link', { name: 'GitHub: Samaniego Suena' });
  await expect(site).toHaveAttribute('href', 'https://bandas-samaniego.pages.dev/');
  await expect(repo).toHaveAttribute('href', /github\.com\/danilokosam\/bandas-musicales/);
  await page.context().route('https://github.com/**', (r) => r.fulfill({ body: 'repo' }));
  const popup = page.waitForEvent('popup');
  await repo.click();
  await expect(await popup).toHaveURL(/bandas-musicales-samaniego/);
  await expect(page.getByRole('dialog')).toBeHidden();
  // Every project is online, but private repositories have no button: visitors would get a 404.
  await expect(page.locator('.card-links a[aria-label^="Live site"]')).toHaveCount(8);
  await expect(page.locator('.card-links a[aria-label^="GitHub"]')).toHaveCount(5);
});
