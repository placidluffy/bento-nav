import { test, expect } from '@playwright/test';

test.describe('public SEO pages', () => {
  test('explore page renders without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/explore/');
    await expect(page.locator('h1')).toHaveText('公开导航目录');
    await expect(page.locator('main')).toContainText('开发与代码');
    await context.close();
  });

  test('explore category is static and crawlable', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/explore/dev/');
    await expect(page.locator('h1')).toHaveText('开发与代码');
    await expect(page.locator('main a[href="https://github.com"]')).toBeVisible();
    await context.close();
  });

  test('root app and calendar are noindex', async ({ request }) => {
    for (const path of ['/', '/calendar/']) {
      const response = await request.get(path);
      expect(response.ok()).toBeTruthy();
      const html = await response.text();
      expect(html).toContain('noindex, nofollow');
    }
  });

  test('legacy /app redirects to the root app', async ({ request }) => {
    const response = await request.get('/app/');
    expect(response.ok()).toBeTruthy();
    const html = await response.text();
    expect(html).toContain('url=/');
    expect(html).toContain('noindex');
  });

  test('robots and sitemap expose only public pages', async ({ request }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain('Disallow: /$');
    expect(robots).toContain('Disallow: /app/');
    expect(robots).toContain('Disallow: /calendar/');
    expect(robots).toContain('Sitemap:');

    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    expect(sitemap).toContain('/explore/dev/');
    expect(sitemap).not.toContain('/app/');
    expect(sitemap).not.toContain('/calendar/');
    expect(sitemap).not.toContain('<loc>https://nav.example.com/</loc>');
  });
});
