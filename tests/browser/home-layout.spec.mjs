import { test, expect } from '@playwright/test';

// Home layout details the copy exposed (home copy rewrite).
const box = (locator) => locator.evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { top: r.top, bottom: r.bottom };
});

test('on phones the lead sits at least 16px below the location line', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  const head = await box(page.locator('.hero-head'));
  const body = await box(page.locator('.hero-body'));
  expect(body.top - head.bottom).toBeGreaterThanOrEqual(16);
});

for (const width of [320, 1280]) {
  test(`at ${width}px an employer line after a job has a rule with space on both sides`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const org = page.locator('.job + .org');
    await expect(org).toHaveCount(1);
    await expect(org).toHaveCSS('border-top-width', '1px');
    const space = await org.evaluate((el) => {
      const s = getComputedStyle(el);
      return { above: parseFloat(s.marginTop), below: parseFloat(s.paddingTop) };
    });
    expect(space.above).toBeGreaterThan(24);
    expect(space.below).toBeGreaterThan(0);
  });
}

for (const width of [320, 768, 1280]) {
  // UI/UX review item 7: every project's domain sits on its own line under its title.
  test(`at ${width}px each project's domain is a line of its own under its title`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const projects = page.locator('.work');
    await expect(projects).toHaveCount(4);
    for (const project of await projects.all()) {
      await expect(project.locator('h3 a')).toHaveCount(0);
      const site = project.locator('h3 + p.site');
      await expect(site.locator('a')).toHaveCount(1);
      await expect(site).not.toContainText('·');
      const title = await box(project.locator('h3'));
      const domain = await box(site);
      expect(domain.top).toBeGreaterThanOrEqual(title.bottom);
    }
  });
}

// Section labels (UI/UX review item 4). From 70em the single-column sections put the label in the
// hero's left column, level with the first line of their content, which takes the right column.
// Selected work and Experience keep the label above: their items already split 5/7.
const SIDE = ['About', 'How I work with AI', 'Toolbox', 'Contact'];
const ABOVE = ['Selected work', 'Experience'];
const section = (page, name) => page.getByRole('region', { name, exact: true });

// Boxes of the label and of the other children, plus the baseline of the first line of each:
// a zero-size inline-block probe before the first text sits on that line's baseline.
const labelled = (loc) => loc.evaluate((el) => {
  const box = (node) => { const r = node.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
  const baseline = (node) => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.data.trim() ? 1 : 3) });
    const text = walker.nextNode();
    const probe = document.createElement('span');
    probe.style.cssText = 'display: inline-block; margin: 0; padding: 0; border: 0'; // page rules such as `.pullquote span` must not move it
    text.parentNode.insertBefore(probe, text);
    const y = probe.getBoundingClientRect().bottom;
    probe.remove();
    return y;
  };
  const [label, ...content] = el.children;
  return {
    label: { ...box(label), baseline: baseline(label) },
    content: content.map((child) => ({ ...box(child), baseline: baseline(child) })),
  };
});

for (const width of [1120, 1280]) {
  test(`at ${width}px About, How I work with AI, Toolbox and Contact put the label beside the content`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const head = await page.locator('.hero-head').evaluate((el) => el.getBoundingClientRect().right);
    const body = await page.locator('.hero-body').evaluate((el) => el.getBoundingClientRect().left);
    for (const name of SIDE) {
      const { label, content } = await labelled(section(page, name));
      expect(label.right, `${name} label`).toBeLessThanOrEqual(head + 1);
      for (const child of content) expect(Math.abs(child.left - body), `${name} content`).toBeLessThanOrEqual(1);
      expect(Math.abs(label.baseline - content[0].baseline), `${name} baseline`).toBeLessThanOrEqual(1);
    }
  });
}

for (const width of [768, 1280]) {
  test(`at ${width}px each screenshot stays level with its text, stack disclosures closed or open`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const offsets = () => page.locator('.work').evaluateAll((items) => items.map((item) =>
      item.querySelector('.shot').getBoundingClientRect().top - item.querySelector('.work-text').getBoundingClientRect().top));
    const summaries = page.locator('.stack-more summary');
    await expect(summaries).toHaveCount(4);
    expect(await offsets()).toEqual([0, 0, 0, 0]);
    for (const summary of await summaries.all()) await summary.click();
    expect(await offsets()).toEqual([0, 0, 0, 0]);
  });
}

test('at 1280px Selected work and Experience keep the label above the first item', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  for (const name of ABOVE) {
    const { label, content } = await labelled(section(page, name));
    expect(label.bottom, name).toBeLessThanOrEqual(content[0].top);
  }
});

for (const width of [320, 768, 1119]) {
  test(`at ${width}px every section label sits above its content`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    for (const name of [...ABOVE, ...SIDE]) {
      const { label, content } = await labelled(section(page, name));
      expect(label.bottom, name).toBeLessThanOrEqual(content[0].top);
    }
  });
}

test('at 1280px sections stay 56px apart', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const gaps = await page.locator('main > section:not(.hero)').evaluateAll((sections) => sections.slice(1).map((el) => {
    const top = Math.min(...[...el.children].map((child) => child.getBoundingClientRect().top));
    const above = el.previousElementSibling.lastElementChild.getBoundingClientRect().bottom;
    return Math.round(top - above);
  }));
  expect(gaps).toEqual([56, 56, 56, 56, 56]);
});
