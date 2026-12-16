import { expect, test, type Page } from '@playwright/test';

const QUICK = {
  immunity: 'Same spread, more immunity',
  threshold: 'Just below vs above the threshold',
  spread: 'Slow vs rapid spread',
};

const cell = (page: Page, row: RegExp, col: 'A' | 'B') =>
  page.getByRole('row', { name: row }).getByRole('cell').nth(col === 'A' ? 0 : 1);

test.beforeEach(async ({ page }) => {
  await page.goto('/compare');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Compare two/);
});

test('two scenario panels and summary exist', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 2, name: 'Scenario A' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Scenario B' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Statistical summary' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'What the model shows' })).toBeVisible();
});

test('quick comparison buttons set aria-pressed and update the table', async ({ page }) => {
  const btn = (n: string) => page.getByRole('button', { name: n, exact: true });
  await expect(btn(QUICK.immunity)).toHaveAttribute('aria-pressed', 'true');
  await expect(btn(QUICK.threshold)).toHaveAttribute('aria-pressed', 'false');
  await expect(cell(page, /^Starting immunity/, 'A')).toHaveText('0%');
  await expect(cell(page, /^Starting immunity/, 'B')).toHaveText('40%');

  await btn(QUICK.threshold).click();
  await expect(btn(QUICK.threshold)).toHaveAttribute('aria-pressed', 'true');
  await expect(btn(QUICK.immunity)).toHaveAttribute('aria-pressed', 'false');
  await expect(cell(page, /^Starting immunity/, 'A')).toHaveText('50%');
  await expect(cell(page, /^Starting immunity/, 'B')).toHaveText('65%');

  await btn(QUICK.spread).click();
  await expect(btn(QUICK.spread)).toHaveAttribute('aria-pressed', 'true');
  await expect(btn(QUICK.threshold)).toHaveAttribute('aria-pressed', 'false');
  await expect(cell(page, /^Starting immunity/, 'B')).toHaveText('0%');
  const r0a = await cell(page, /^R₀/, 'A').innerText();
  const r0b = await cell(page, /^R₀/, 'B').innerText();
  expect(Number(r0b)).toBeGreaterThan(Number(r0a));
});

test('threshold comparison explains there is no epidemic wave', async ({ page }) => {
  await page.getByRole('button', { name: QUICK.threshold, exact: true }).click();
  await expect(page.locator('.explain-list')).toContainText(/no epidemic wave/i);
  await expect(cell(page, /^Infections grow at first/, 'B')).toHaveText('No');
});

test('changing Scenario B immunity changes B peak', async ({ page }) => {
  const peakB = cell(page, /^Peak infectious/, 'B');
  const before = await peakB.innerText();
  await page.getByLabel('Scenario B: Starting immunity').fill('20');
  await expect(peakB).not.toHaveText(before);
  // Quick comparison no longer matches exactly
  await expect(page.getByRole('button', { name: QUICK.immunity, exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.getByLabel('Scenario B: Starting immunity').fill('0');
  await expect(peakB).toHaveText(await cell(page, /^Peak infectious/, 'A').innerText());
});

test('shared play advances both panels', async ({ page }) => {
  const first = page.locator('.compare-card__counts').nth(0);
  const second = page.locator('.compare-card__counts').nth(1);
  const a0 = await first.innerText();
  const b0 = await second.innerText();
  await page.getByRole('button', { name: 'Play simulation' }).click();
  await expect(first).not.toHaveText(a0);
  await expect(second).not.toHaveText(b0);
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.locator('output.transport__time')).not.toContainText('Day   0');
});
