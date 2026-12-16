import { expect, test } from '@playwright/test';

const PAGES = [
  { link: 'Laboratory', path: '/lab', h1: /^Laboratory$/ },
  { link: 'Compare', path: '/compare', h1: /Compare two hypothetical scenarios/ },
  { link: 'Learn', path: '/learn', h1: /^Learn$/ },
  { link: 'Methods', path: '/methods', h1: /How the simulation works/ },
  { link: 'About', path: '/about', h1: /About EpiLab/ },
];

test.describe('navigation', () => {
  test('each nav link reaches its page and sets aria-current', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    for (const p of PAGES) {
      await nav.getByRole('link', { name: p.link, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${p.path}$`));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.h1);
      await expect(page).toHaveTitle(/EpiLab/);
      await expect(nav.getByRole('link', { name: p.link, exact: true })).toHaveAttribute('aria-current', 'page');
      await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    }
  });

  test('landing has a title and no active nav link', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/EpiLab/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' }).locator('[aria-current="page"]')).toHaveCount(0);
  });

  test('browser back and forward work', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await nav.getByRole('link', { name: 'Compare', exact: true }).click();
    await expect(page).toHaveURL(/\/compare$/);
    await nav.getByRole('link', { name: 'Learn', exact: true }).click();
    await expect(page).toHaveURL(/\/learn$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/compare$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Compare two/);
    await expect(nav.getByRole('link', { name: 'Compare', exact: true })).toHaveAttribute('aria-current', 'page');
    await page.goForward();
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Learn');
  });

  for (const [path, h1] of [
    ['/lab', /^Laboratory$/],
    ['/methods', /How the simulation works/],
  ] as const) {
    test(`deep link and reload of ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
      await page.reload();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
      await expect(page).toHaveTitle(/EpiLab/);
    });
  }

  test('unknown path shows the 404 page', async ({ page }) => {
    await page.goto('/nope');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not part of the laboratory');
    await expect(page).toHaveTitle(/EpiLab/);
    await page.getByRole('link', { name: 'Open the laboratory' }).click();
    await expect(page).toHaveURL(/\/lab$/);
  });

  test('Launch Laboratory goes to /lab', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Launch Laboratory' }).click();
    await expect(page).toHaveURL(/\/lab$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Laboratory' })).toBeVisible();
  });

  test('skip link exists and targets main', async ({ page }) => {
    await page.goto('/lab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toHaveAttribute('href', '#main');
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(page.locator('main#main')).toBeAttached();
  });
});
