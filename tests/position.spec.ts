import { test, expect, type Page } from '@playwright/test';

async function seek(page: Page, scene: string, t: number) {
  await page.locator('.' + scene).evaluate(async (el, t) => {
    const distance = el.querySelector<HTMLElement>('.landing')!.offsetTop;
    scrollTo({ top: (el as HTMLElement).offsetTop + distance * t, behavior: 'instant' });
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  }, t);
}

test.use({ reducedMotion: 'no-preference' });
test('the first project row loads before the laptop powers on', async ({ page }) => {
  await page.goto('/');
  await seek(page, 'computer', -0.22);
  const firstRow = await page
    .locator('.grid')
    .evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length);
  await expect
    .poll(() =>
      page
        .locator('.preview > img')
        .evaluateAll(
          (images, count) =>
            images.slice(0, count).every((img) => (img as HTMLImageElement).naturalWidth > 0),
          firstRow,
        ),
    )
    .toBe(true);
  await expect(page.locator('.computer .aperture')).toHaveCSS('opacity', '0');
});

test('laptop, beam and cabin stay aligned on small and wide displays', async ({ page }, info) => {
  test.setTimeout(60000);
  const screens =
    info.project.name === 'mobile'
      ? [
          [320, 568],
          [568, 320],
          [390, 844],
          [640, 320],
          [768, 1024],
          [844, 390],
        ]
      : [
          [1024, 768],
          [1280, 720],
          [1440, 900],
          [1920, 1080],
          [2560, 1080],
        ];
  await page.goto('/');
  for (const [width, height] of screens) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    await seek(page, 'computer', 0.36);
    const label = width + 'x' + height;
    const frame = await page.evaluate(() => {
      const bounds = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect();
      const laptop = bounds('.lid'),
        screen = bounds('.display'),
        preview = bounds('.preview'),
        title = bounds('.projects h2');
      return {
        margin: laptop.top - bounds('header').bottom,
        keyboard: bounds('.edge').bottom,
        heading: title.top - screen.top,
        card: screen.bottom - preview.bottom,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    expect(frame.margin, label).toBeGreaterThanOrEqual(0);
    expect(frame.keyboard, label).toBeLessThanOrEqual(height);
    expect(frame.heading, label).toBeGreaterThan(0);
    expect(frame.card, label).toBeGreaterThan(-2);
    expect(frame.overflow, label).toBe(0);
    await expect
      .poll(() =>
        page
          .locator('.preview > img')
          .first()
          .evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    await seek(page, 'robot', 0.47);
    const offset = await page.evaluate(() => {
      const eye = document.querySelector('.eyes rect')!.getBoundingClientRect();
      const beam = document.querySelector('.laser')!.getBoundingClientRect();
      return Math.abs(eye.top + eye.height / 2 - beam.top);
    });
    expect(offset, label).toBeLessThan(2);
    for (const t of [0.45, 0.65, 0.74, 0.8, 0.84, 0.9, 0.95, 1]) {
      await seek(page, 'rocket', t);
      const metrics = await page.evaluate(() => {
        const bounds = (selector: string) =>
          document.querySelector(selector)!.getBoundingClientRect();
        const title = bounds('.contact h2'),
          panel = bounds('#message');
        const ship = bounds('.ship > circle:last-of-type');
        return {
          heading: title.top - bounds('header').bottom,
          offset: Math.abs((title.left + panel.right - ship.left - ship.right) / 2),
          bottom: panel.bottom,
          width: document.documentElement.scrollWidth,
        };
      });
      const step = label + ' at ' + t;
      expect(metrics.heading, step).toBeGreaterThan(0);
      expect(metrics.width, step).toBe(width);
      if (t <= 0.74) {
        expect(metrics.offset, step).toBeLessThan(2);
        expect(metrics.bottom, step).toBeLessThanOrEqual(height + 1);
      }
    }
  }
});

test('rotating a phone preserves the progress of each scene', async ({ page }) => {
  await page.goto('/');
  for (const [name, progress] of [
    ['computer', 0.39],
    ['robot', 0.63],
    ['rocket', 0.68],
  ] as const) {
    await page.setViewportSize({ width: 390, height: 844 });
    await seek(page, name, progress);
    for (const viewport of [
      { width: 844, height: 390 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() =>
          page
            .locator('.' + name)
            .evaluate(
              (el) =>
                -el.getBoundingClientRect().top /
                el.querySelector<HTMLElement>('.landing')!.offsetTop,
            ),
        )
        .toBeCloseTo(progress, 2);
    }
  }
});

test('rotating after following a direct link keeps the heading in view', async ({ page }) => {
  for (const name of ['projects', 'about', 'contact']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('about:blank');
    await page.goto('/#' + name);
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(
          () =>
            page.locator('.' + name + ' h2').evaluate((h) => {
              const top = h.getBoundingClientRect().top;
              const margin = top - document.querySelector('header')!.getBoundingClientRect().bottom;
              return margin > 0 && margin < 55;
            }),
          { message: name + ' at ' + viewport.width },
        )
        .toBe(true);
      await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#' + name);
    }
  }
});
