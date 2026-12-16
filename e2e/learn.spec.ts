import { expect, test } from '@playwright/test';

const CHAPTERS = [
  'The three compartments',
  'Predict the curve',
  'Why it rises and then falls',
  'Starting immunity',
  'Models have limits',
  'Knowledge check',
];

test.beforeEach(async ({ page }) => {
  await page.goto('/learn');
  await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible();
});

test('six chapters; Next/Previous update aria-current', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Chapters' });
  await expect(nav.getByRole('button')).toHaveCount(6);
  const current = nav.locator('[aria-current="step"]');
  await expect(current).toContainText(CHAPTERS[0]!);
  await expect(page.getByRole('button', { name: /Previous/ })).toBeDisabled();

  for (let i = 1; i < CHAPTERS.length; i++) {
    await page.getByRole('button', { name: /Next/ }).click();
    await expect(current).toHaveCount(1);
    await expect(current).toContainText(CHAPTERS[i]!);
    await expect(page.getByRole('heading', { level: 2, name: CHAPTERS[i]! })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: /Open the Laboratory/ })).toBeVisible();
  await page.getByRole('button', { name: /Previous/ }).click();
  await expect(current).toContainText(CHAPTERS[4]!);

  await nav.getByRole('button', { name: new RegExp(CHAPTERS[2]!) }).click();
  await expect(current).toContainText(CHAPTERS[2]!);
});

test('answering the first prediction reveals feedback', async ({ page }) => {
  await page.getByRole('button', { name: /Next/ }).click();
  const lock = page.getByRole('button', { name: 'Lock in my prediction' });
  await expect(lock).toBeDisabled();
  await page.getByRole('radio', { name: 'It rises, reaches a peak, then falls.' }).check();
  await expect(lock).toBeEnabled();
  await lock.click();
  await expect(page.getByText('Correct.')).toBeVisible();
  await expect(lock).toHaveCount(0);
  // The revealed chart is available
  await expect(page.getByRole('figure', { name: /Infectious people over time/ })).toBeVisible();
});

test('a wrong prediction gets corrective feedback', async ({ page }) => {
  await page.getByRole('button', { name: /Next/ }).click();
  await page.getByRole('radio', { name: 'It stays about the same.' }).check();
  await page.getByRole('button', { name: 'Lock in my prediction' }).click();
  await expect(page.getByText('Not quite.')).toBeVisible();
});

test('knowledge check shows a score', async ({ page }) => {
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Knowledge check/ }).click();
  const answers = [
    'Each infectious person infects 1.5 people on average at that moment.',
    'Susceptible people are depleted until Rₑ drops below 1.',
    'Infections never grow; Rₑ starts below 1.',
    'It is the transmission rate per day multiplied by the infectious period 1/γ.',
    'Its parameters are fictional and it ignores real data, behaviour and uncertainty.',
  ];
  for (const a of answers) {
    await page.getByRole('radio', { name: a }).check();
    await page.getByRole('button', { name: 'Check answer' }).first().click();
  }
  await expect(page.getByText('Score: 5 of 5.')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText(/Score:/)).toHaveCount(0);
});

test('knowledge check score reflects wrong answers', async ({ page }) => {
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Knowledge check/ }).click();
  const wrong = [
    'Exactly 1.5% of the population is infectious.',
    'Everyone has been infected, so nobody is left.',
    'Infections stay constant.',
    'It is the fraction of people who will be infected.',
    'The equations are mathematically incorrect.',
  ];
  for (const a of wrong) {
    await page.getByRole('radio', { name: a }).check();
    await page.getByRole('button', { name: 'Check answer' }).first().click();
  }
  await expect(page.getByText('Score: 0 of 5.')).toBeVisible();
});
