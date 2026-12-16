import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/lab', '/compare', '/learn', '/methods', '/about', '/nope'];

for (const route of ROUTES) {
  test.describe(`route ${route}`, () => {
    test('axe: no serious or critical violations', async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      const summary = bad
        .map(
          (v) =>
            `[${v.impact}] ${v.id}: ${v.help}\n` +
            v.nodes.map((n) => `    - ${n.target.join(' ')}\n      ${n.failureSummary?.split('\n').join(' | ')}`).join('\n'),
        )
        .join('\n');
      expect(bad, `Axe violations on ${route}:\n${summary}`).toEqual([]);
    });

    test('no console errors or page errors', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
    });

    test('only localhost network requests', async ({ page }) => {
      const external: string[] = [];
      page.on('request', (r) => {
        const u = new URL(r.url());
        if (/^https?:|^wss?:/.test(u.protocol) && u.hostname !== 'localhost') external.push(r.url());
      });
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(external).toEqual([]);
    });
  });
}

test.describe('motion preferences', () => {
  test('landing hero does not autoplay with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Play the preview animation' });
    await expect(toggle).toHaveText('Play');
    const label = page.locator('.hero-sim__head .eyebrow');
    const before = await label.innerText();
    await page.waitForTimeout(600);
    expect(await label.innerText()).toBe(before);
    await expect(toggle).toHaveText('Play');
  });

  test('landing hero autoplays by default', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Pause the preview animation' })).toHaveText('Pause');
  });
});

test('axe: Learn chapters with charts revealed have no serious or critical violations', async ({ page }) => {
  await page.goto('/learn');
  const chapters = page.getByRole('navigation', { name: 'Chapters' }).getByRole('button');
  // Chapter 3 renders charts immediately; chapter 4 after its prediction is locked in.
  await chapters.nth(2).click();
  await expect(page.getByRole('slider').first()).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
});
