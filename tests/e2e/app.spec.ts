import { test, expect } from '@playwright/test';

async function freshApp(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('[data-id]')).toHaveCount(16);
}

test('adds, searches, edits and deletes a bookmark', async ({ page }) => {
  await freshApp(page);

  await page.getByRole('button', { name: '添加', exact: true }).click();
  await page.getByLabel('网站名称 *').fill('Example Site');
  await page.getByLabel('网站链接 (URL) *').fill('example.com');
  await page.getByRole('button', { name: '保存书签' }).click();
  await expect(page.locator('[data-id]')).toHaveCount(17);
  await expect(page.getByText('新书签已添加')).toBeVisible();

  const search = page.getByLabel('搜索书签或网页');
  await search.fill('Example Site');
  await expect(page.locator('[data-id]')).toHaveCount(1);
  await expect(page.locator('text=站内匹配到 1 个书签')).toBeVisible();
  await search.fill('');

  await page.getByRole('button', { name: '编辑', exact: true }).click();
  const card = page.locator('[data-id]').first();
  await card.getByTitle('编辑').click();
  await page.getByLabel('网站名称 *').fill('Edited Site');
  await page.getByRole('button', { name: '保存书签' }).click();
  await expect(page.getByText('Edited Site')).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await card.getByTitle('删除', { exact: true }).click();
  await expect(page.locator('[data-id]')).toHaveCount(16);
});

test('manages categories and persists them', async ({ page }) => {
  await freshApp(page);
  await page.getByRole('button', { name: /管理文件夹/ }).click();
  await page.locator('#new-category-name').fill('测试分类');
  await page.getByRole('button', { name: /新建/ }).click();
  await expect(page.getByLabel(/^重命名/)).toHaveCount(5);
  await page.getByLabel('关闭').click();
  await expect(page.locator('main')).toContainText('测试分类');

  await page.reload();
  await expect(page.locator('main')).toContainText('测试分类');
});

test('rejects malformed JSON import without losing data', async ({ page }) => {
  await freshApp(page);
  await page.getByTitle('配置备份与恢复 (JSON)').click();
  await page.locator('#json-textarea').fill('{bad json');
  await page.getByRole('button', { name: '导入并应用' }).click();
  await expect(page.getByText(/JSON 解析失败/)).toBeVisible();
  await page.getByLabel('关闭').click();
  await expect(page.locator('[data-id]')).toHaveCount(16);
});

test('migrates legacy localStorage data', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem(
      'bento_startpage_data_v1',
      JSON.stringify({
        settings: { theme: 'light', defaultEngine: 'google' },
        categories: [
          { id: 'all', name: '全部' },
          { id: 'dev', name: '开发' },
        ],
        links: [
          {
            id: 'l1',
            title: 'Old Link',
            desc: 'old',
            url: 'https://example.com',
            categoryId: 'dev',
            pinned: true,
          },
        ],
      }),
    );
  });
  await page.reload();
  await expect(page.getByText('Old Link').first()).toBeVisible();
  await expect(page.locator('[data-id]')).toHaveCount(1);
  const version = await page.evaluate(
    () => JSON.parse(localStorage.getItem('bento_startpage_data_v1') || '{}').schemaVersion,
  );
  expect(version).toBe(2);
});

test('calendar memos survive reload', async ({ page }) => {
  await page.goto('/calendar/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const memoForm = page.locator('form').filter({
    has: page.getByPlaceholder('记录日程、灵感或提醒...'),
  });
  await memoForm.getByPlaceholder('记录日程、灵感或提醒...').fill('Playwright memo');
  await memoForm.getByRole('button', { name: '添加', exact: true }).click();
  await expect(page.locator('aside')).toContainText('Playwright memo');

  await page.reload();
  await expect(page.locator('aside')).toContainText('Playwright memo');
});

test('calendar shows holidays and solar terms', async ({ page }) => {
  await page.goto('/calendar/');
  await expect(page.locator('body')).toContainText('本月节日与节气');

  for (let index = 0; index < 24; index += 1) {
    const title = await page.locator('h1').innerText();
    if (title.includes('2026年 2月')) break;
    await page.getByTitle('上个月').click();
    await page.waitForTimeout(40);
  }

  await expect(page.locator('h1')).toContainText('2026年 2月');
  await expect(page.locator('body')).toContainText('除夕');
  await expect(page.locator('body')).toContainText('春节');
  await expect(page.locator('body')).toContainText('立春');
});

test('supports theme toggle and the legacy #calendar link', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const html = page.locator('html');
  const wasDark = (await html.getAttribute('class'))?.includes('dark');
  await page.getByTitle('切换深色/浅色主题').click();
  const isDark = (await html.getAttribute('class'))?.includes('dark');
  expect(isDark).toBe(!wasDark);

  await page.goto('/#calendar');
  await expect(page).toHaveURL(/\/calendar\/$/);
});
