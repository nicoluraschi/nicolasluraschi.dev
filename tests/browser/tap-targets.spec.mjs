import { test, expect } from '@playwright/test';
import { PAGES, fixtureUrl, tapTargetFailures } from './helpers.mjs';

// AC10. Header and contact links keep 44px tap targets at the narrowest viewport.
for (const { url } of PAGES) {
  test(`${url} header and contact links are at least 44px tall at 320px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(url);
    expect(await tapTargetFailures(page)).toEqual([]);
  });
}

// The stack summaries are in tapTargetFailures too; 44px holds only while each fits one line.
test('each stack summary is one line, 44px tall, at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const heights = await page.locator('.stack-more summary').evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().height)));
  expect(heights).toEqual([44, 44, 44, 44]);
});

test('a header link under 44px is named', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(fixtureUrl('tap-short-link.html'));
  const failures = await tapTargetFailures(page);
  expect(failures).toHaveLength(1);
  expect(failures[0]).toMatch(/Short link.*px/);
});
