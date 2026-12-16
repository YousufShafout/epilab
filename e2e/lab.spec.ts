import { expect, test, type Page } from '@playwright/test';

const day = async (page: Page) => {
  const text = (await page.locator('output.transport__time').innerText()).replace(/\s+/g, ' ');
  const m = /Day (\d+) \/ (\d+)/.exec(text);
  if (!m) throw new Error(`Unexpected day readout: ${text}`);
  return Number(m[1]);
};

const counts = async (page: Page) => {
  const vals = await page.locator('.readouts__compartments .readout__value').allInnerTexts();
  return vals.map((v) => Number(v.replace(/[^\d.]/g, '')));
};

const countsText = async (page: Page) => (await page.locator('.readouts__compartments').innerText()).replace(/\s+/g, ' ');

const scrub = (page: Page, d: number) => page.getByLabel('Simulation time').fill(String(d));

test.beforeEach(async ({ page }) => {
  await page.goto('/lab');
  await expect(page.getByRole('heading', { level: 1, name: 'Laboratory' })).toBeVisible();
});

test('initial readouts at day 0', async ({ page }) => {
  expect(await day(page)).toBe(0);
  expect(await counts(page)).toEqual([995, 5, 0]);
  await expect(page.locator('output.transport__time')).toContainText('/ 140');
  await expect(page.getByText('Infections rising')).toBeVisible();
  await expect(page.getByLabel('Simulation time')).toHaveAttribute('max', '140');
});

test('play advances the day and pause stops it', async ({ page }) => {
  await page.getByRole('button', { name: 'Play simulation' }).click();
  await expect.poll(() => day(page)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByRole('button', { name: 'Play simulation' })).toBeVisible();
  const d = await day(page);
  await page.waitForTimeout(500);
  expect(await day(page)).toBe(d);
});

test('restart returns to day 0', async ({ page }) => {
  await scrub(page, 25);
  expect(await day(page)).toBe(25);
  await page.getByRole('button', { name: 'Restart from day 0' }).click();
  expect(await day(page)).toBe(0);
  expect(await counts(page)).toEqual([995, 5, 0]);
});

test('forward and back step one day', async ({ page }) => {
  await page.getByRole('button', { name: 'Forward one day' }).click();
  await expect.poll(() => day(page)).toBe(1);
  await page.getByRole('button', { name: 'Forward one day' }).click();
  await expect.poll(() => day(page)).toBe(2);
  await page.getByRole('button', { name: 'Back one day' }).click();
  await expect.poll(() => day(page)).toBe(1);
  await page.getByRole('button', { name: 'Back one day' }).click();
  await expect.poll(() => day(page)).toBe(0);
  await expect(page.getByRole('button', { name: 'Back one day' })).toBeDisabled();
});

test('scrubber seek near the peak shows a high infectious count', async ({ page }) => {
  await scrub(page, 19);
  expect(await day(page)).toBe(19);
  const [s, i, r] = await counts(page);
  expect(i).toBeGreaterThan(200);
  expect(i).toBeLessThan(270);
  expect(Math.abs(s! + i! + r! - 1000)).toBeLessThanOrEqual(2);
  // Keyboard on the slider
  const slider = page.getByLabel('Simulation time');
  await slider.focus();
  await page.keyboard.press('Home');
  expect(await day(page)).toBe(0);
});

test('speed radios switch', async ({ page }) => {
  const two = page.getByRole('radio', { name: '2× speed' });
  const one = page.getByRole('radio', { name: '1× speed' });
  await expect(one).toBeChecked();
  await two.check();
  await expect(two).toBeChecked();
  await expect(one).not.toBeChecked();
  await page.getByRole('radio', { name: '4× speed' }).check();
  await expect(page.getByRole('radio', { name: '4× speed' })).toBeChecked();
});

test('space shortcut toggles play', async ({ page }) => {
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Pause simulation' })).toBeVisible();
  await expect.poll(() => day(page)).toBeGreaterThan(0);
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Play simulation' })).toBeVisible();
});

test('arrow keys step a day', async ({ page }) => {
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => day(page)).toBe(1);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => day(page)).toBe(0);
});

test('zero initially infectious: nothing happens', async ({ page }) => {
  await page.getByLabel('Initially infectious').fill('0');
  await expect(page.getByText('No infections')).toBeVisible();
  const before = await counts(page);
  expect(before[1]).toBe(0);
  await scrub(page, 140);
  expect(await day(page)).toBe(140);
  expect(await counts(page)).toEqual(before);
  await expect(page.getByText('No infections')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Replay simulation' })).toBeVisible();
});

test('70% starting immunity: infections falling at day 0', async ({ page }) => {
  await page.getByLabel('Starting immunity').fill('70');
  await expect(page.getByText('Infections falling')).toBeVisible();
  await expect(page.getByText('Infections rising')).toHaveCount(0);
});

test('Reset restores defaults', async ({ page }) => {
  const preset = page.getByLabel('Classroom preset');
  const defaultPreset = await preset.inputValue();
  await page.getByLabel('Starting immunity').fill('70');
  await page.getByLabel('Initially infectious').fill('20');
  await preset.selectOption('rapid');
  await expect(preset).not.toHaveValue(defaultPreset);
  await scrub(page, 30);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByLabel('Starting immunity')).toHaveValue('0');
  await expect(page.getByLabel('Initially infectious')).toHaveValue('5');
  await expect(preset).toHaveValue(defaultPreset);
  expect(await day(page)).toBe(0);
  expect(await counts(page)).toEqual([995, 5, 0]);
});

test('replay is deterministic', async ({ page }) => {
  await scrub(page, 30);
  const first = await countsText(page);
  await page.getByRole('button', { name: 'Restart from day 0' }).click();
  expect(await day(page)).toBe(0);
  await scrub(page, 30);
  expect(await countsText(page)).toBe(first);
});

test('charts expose data tables and slider surfaces', async ({ page }) => {
  await expect(page.getByRole('img').first()).toBeVisible();
  await expect(page.getByText('Data table').first()).toBeAttached();
  await expect(page.getByRole('slider').first()).toBeAttached();
});
