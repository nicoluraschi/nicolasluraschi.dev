import { test, expect } from '@playwright/test';

// PR 4: the essay layout. Wide screens get a 70rem page with a sticky contents column; narrow
// screens get one column with the contents list first. Prose keeps the reading measure while
// diagrams use the whole content column.
const REM = 16;
const PAGE_WIDTH = 70 * REM;
const MEASURE = 37 * REM;

const toc = (page) => page.getByRole('navigation', { name: 'Contents' });
const body = (page) => page.locator('.essay-body');

async function open(page, width) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('/how-i-work/');
  await page.evaluate(() => document.fonts.ready);
}

const box = async (locator) => locator.evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
});

test('at 1280px the page is 70rem wide with the contents beside the body', async ({ page }) => {
  await open(page, 1280);
  expect((await box(page.locator('main.essay'))).width).toBe(PAGE_WIDTH);
  const nav = await box(toc(page));
  const main = await box(body(page));
  expect(nav.right).toBeLessThanOrEqual(main.left);
  expect(main.width).toBeGreaterThan(MEASURE);
});

test('at 1280px the contents stay in view while the body scrolls', async ({ page }) => {
  await open(page, 1280);
  await expect(toc(page)).toHaveCSS('position', 'sticky');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const nav = await box(toc(page));
  expect(nav.top).toBeGreaterThanOrEqual(0);
  expect(nav.bottom).toBeLessThanOrEqual(800);
});

test('at 1280px prose keeps the measure and diagrams span the content column', async ({ page }) => {
  await open(page, 1280);
  const column = (await box(body(page))).width;
  const prose = await body(page).locator(':scope > section > :is(p, ul, ol):not(.diagram)').evaluateAll(
    (els) => els.map((el) => el.getBoundingClientRect().width));
  expect(prose.length).toBeGreaterThan(0);
  for (const width of prose) expect(width).toBeLessThanOrEqual(MEASURE);
  const diagrams = await body(page).locator('.diagram').evaluateAll(
    (els) => els.map((el) => el.getBoundingClientRect().width));
  expect(diagrams.length).toBeGreaterThan(0);
  for (const width of diagrams) expect(width).toBe(column);
});

test('at 1280px the flow cards in a row start at the same height', async ({ page }) => {
  await open(page, 1280);
  // Rows stretch to the tallest card; a card's title must not drift down inside the extra height.
  const offsets = await page.locator('.flow li').evaluateAll((els) => els.map((el) =>
    Math.round(el.querySelector('.t').getBoundingClientRect().top - el.getBoundingClientRect().top)));
  expect(offsets).toHaveLength(6);
  for (const offset of offsets) expect(offset).toBe(offsets[0]);
});

for (const width of [320, 360]) {
  test(`at ${width}px it is one column with the contents first`, async ({ page }) => {
    await open(page, width);
    const nav = await box(toc(page));
    const main = await box(body(page));
    expect(nav.bottom).toBeLessThanOrEqual(main.top);
    expect(nav.left).toBe(main.left);
    await expect(toc(page)).not.toHaveCSS('position', 'sticky');
  });
}

// Phones: the contents fold into a closed disclosure, so the body starts close under the pull quote.
test('at 375px the contents are a closed disclosure that opens on tap', async ({ page }) => {
  await open(page, 375);
  const summary = toc(page).locator('summary');
  await expect(summary).toHaveText('Contents');
  await expect(toc(page).getByRole('link').first()).toBeHidden();
  // The open list took about 250px; closed, the contents are one 44px tap target.
  const nav = await box(toc(page));
  expect(nav.bottom - nav.top).toBeLessThanOrEqual(80);
  expect((await box(summary)).bottom - (await box(summary)).top).toBeGreaterThanOrEqual(44);
  await summary.click();
  await expect(toc(page).getByRole('link')).toHaveCount(8);
  for (const link of await toc(page).getByRole('link').all()) await expect(link).toBeVisible();
});

test('at 1280px the contents are open, with no disclosure summary shown', async ({ page }) => {
  await open(page, 1280);
  await expect(toc(page).locator('summary')).toBeHidden();
  // The column keeps its visible "Contents" label.
  expect(await toc(page).evaluate((el) => getComputedStyle(el, '::before').content)).toContain('Contents');
  for (const link of await toc(page).getByRole('link').all()) await expect(link).toBeVisible();
});

// Phones: the step cards repeat the list under them, so only the list shows, carrying the chips.
const listChips = (page) => page.locator('#flow ol:not(.flow) .chip');
const CHIPS = ['My call', 'Codex, on risky work', 'My call to merge'];

test('at 375px the flow shows the numbered list only, with the decision chips', async ({ page }) => {
  await open(page, 375);
  await expect(page.locator('ol.flow')).toBeHidden();
  await expect(listChips(page)).toHaveText(CHIPS);
  for (const chip of await listChips(page).all()) await expect(chip).toBeVisible();
});

test('at 1280px the flow shows the cards, and the list carries no chips', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('ol.flow')).toBeVisible();
  await expect(listChips(page)).toHaveCount(3);
  for (const chip of await listChips(page).all()) await expect(chip).toBeHidden();
});

test('contents links name the sections in order and reach them', async ({ page }) => {
  await open(page, 1280);
  const links = toc(page).getByRole('link');
  const headings = body(page).locator('section > h2');
  const names = await links.allTextContents();
  expect(names.length).toBeGreaterThan(0);
  expect(names.map((n) => n.trim())).toEqual((await headings.allTextContents()).map((n) => n.trim()));
  for (const link of await links.all()) {
    const target = (await link.getAttribute('href')).slice(1);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`#${target}$`));
    const heading = page.locator(`[id="${target}"] > h2`);
    await expect(heading).toBeInViewport();
  }
});

test('the essay opens with the roles, the flow and the risk table; the tools come late', async ({ page }) => {
  await open(page, 1280);
  const headings = (await body(page).locator('section > h2').allTextContents()).map((n) => n.trim());
  expect(headings).toEqual([
    'Who does what',
    'How a piece of work flows',
    'Process sized by risk',
    'The second opinion',
    'Guardrails',
    'The tools',
    'A setup that keeps changing',
    'What this means for a team',
  ]);
});

test('the essay carries the five diagrams, and only the flow is hidden', async ({ page }) => {
  await open(page, 1280);
  const classes = await page.locator('.diagram').evaluateAll((els) => els.map((el) => el.classList[0]));
  expect(classes).toEqual(['roles', 'flow', 'risk', 'loop', 'guards']);
  const hidden = await page.locator('[aria-hidden="true"]').evaluateAll((els) => els.map((el) => el.className));
  // The loop is read as a list; only its visual step numbers are hidden, so they aren't read twice.
  expect(hidden).toEqual(['flow diagram', 'n', 'n', 'n', 'n', 'n']);
  await expect(page.locator('.loop .n:not([aria-hidden="true"])')).toHaveCount(0);
});

test('the flow diagram and the numbered list under it name the same six steps', async ({ page }) => {
  await open(page, 1280);
  const steps = (await page.locator('.flow .t').allTextContents()).map((t) => t.trim());
  const list = (await page.locator('.flow + ol > li > strong').allTextContents()).map((t) => t.trim());
  expect(steps).toHaveLength(6);
  expect(steps).toEqual(list);
});

test('process by risk is a table of lanes against steps', async ({ page }) => {
  await open(page, 1280);
  const table = page.getByRole('table', { name: 'How much process each kind of change gets' });
  const lanes = await table.locator('thead th[scope="col"]').allTextContents();
  expect(lanes.map((l) => l.trim().split(/\s/)[0])).toEqual(['Trivial', 'Light', 'High-risk']);
  const steps = await table.locator('tbody th[scope="row"]').allTextContents();
  expect(steps.map((s) => s.trim())).toEqual(['Plan', 'Tests', 'Review', 'Second provider', 'Security']);
  // Tests come first in every lane, so that row is one cell across the three lanes.
  await expect(table.locator('tbody tr td')).toHaveCount(13);
  const tests = table.locator('tbody tr').nth(1).locator('td');
  await expect(tests).toHaveCount(1);
  await expect(tests).toHaveAttribute('colspan', '3');
  await expect(tests).toHaveText('Tests first');
});

test('at 1280px the high-risk column is wider than the other two lanes', async ({ page }) => {
  await open(page, 1280);
  const [trivial, light, high] = await page.locator('table.risk thead th[scope="col"]').evaluateAll(
    (els) => els.map((el) => el.getBoundingClientRect().width),
  );
  expect(high).toBeGreaterThan(trivial);
  expect(high).toBeGreaterThan(light);
});

for (const width of [320, 360]) {
  test(`at ${width}px the risk table stacks each step with labelled lanes`, async ({ page }) => {
    await open(page, width);
    const cells = await page.locator('table.risk tbody td').evaluateAll((els) => {
      const table = els[0].closest('table').getBoundingClientRect().width;
      return els.map((el) => ({
        share: el.getBoundingClientRect().width / table,
        label: getComputedStyle(el, '::before').content,
      }));
    });
    expect(cells).toHaveLength(13);
    // Plan, Tests (one cell for every lane), Review, Second provider, Security.
    const lanes = ['Trivial', 'Light', 'High-risk', 'All lanes', 'Trivial', 'Light', 'High-risk', 'Trivial', 'Light', 'High-risk', 'Trivial', 'Light', 'High-risk'];
    cells.forEach((cell, i) => {
      // A cell spans its card (minus padding), not a quarter of the table.
      expect(cell.share).toBeGreaterThan(0.75);
      expect(cell.label).toContain(lanes[i]);
    });
    // The caption spans the stacked cards instead of a one-word-per-line column.
    const caption = await box(page.locator('table.risk caption'));
    const table = await box(page.locator('table.risk'));
    expect(caption.width / table.width).toBeGreaterThan(0.75);
    // Stacking must not cost the table its semantics.
    await expect(page.getByRole('table', { name: 'How much process each kind of change gets' })).toBeVisible();
    await expect(page.getByRole('rowheader', { name: 'Security' })).toBeVisible();
  });
}

test('the pull-quote says a second provider reviews the risky work', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('.pullquote')).toContainText('Codex reviews the risky work');
  await expect(page.locator('#flow')).toContainText('every blocking assumption');
});

// The rewrite against the real setup: each claim below is scoped to what the workflow does.
test('the cross-review loop is a readable list of steps with a two-round limit', async ({ page }) => {
  await open(page, 1280);
  const loop = page.locator('figure.loop');
  await expect(loop.locator('figcaption')).toContainText('at most two rounds');
  const steps = loop.locator('ol > li');
  await expect(steps).toHaveCount(5);
  await expect(loop.locator('ol > li .n')).toHaveText(['1', '2', '3', '4', '5']);
  await expect(steps.nth(2)).toContainText('accepted');
  await expect(steps.nth(2)).toContainText('rejected');
  await expect(steps.nth(3)).toContainText('no third');
});

test('who writes the code is stated per tier, and Codex needs consent', async ({ page }) => {
  await open(page, 1280);
  // Said once, on the role cards; the tools list only names each tool.
  await expect(page.locator('#who')).toContainText('separate agent writes the code and the tests');
  await expect(page.locator('#tools')).not.toContainText('separate agent');
  // Consent is stated once, plainly, where a team reads it, and kept on the Codex detail.
  await expect(page.locator('#team')).toContainText('only on projects where that\'s allowed');
  await expect(page.locator('#tools')).toContainText('where that\'s allowed');
  await expect(page.locator('table.risk tbody tr').nth(3).locator('td').nth(2)).toContainText('Where allowed');
  await expect(page.locator('#flow ol:not(.flow) > li').nth(3)).toContainText('where allowed');
  await expect(page.locator('#who .roles li').nth(2)).toContainText('Where allowed');
  await expect(page.locator('#second-opinion > p').first()).toContainText('where that\'s allowed');
});

test('the page ends with what this means for a team, backed by experience', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('.essay-head .meta')).toHaveText('Last updated December 2026');
  // The date line keeps its own space below, so it doesn't read as part of the lead.
  const meta = await box(page.locator('.essay-head .meta'));
  const lead = await box(page.locator('.essay-head .lead'));
  expect(lead.top - meta.bottom).toBeGreaterThanOrEqual(16);
  await expect(page.locator('.essay-body > section').last()).toHaveAttribute('id', 'team');
  const team = page.locator('#team');
  await expect(team.locator('h2')).toHaveText('What this means for a team');
  await expect(team).toContainText('nine years');
  await expect(team).toContainText('engineering leadership');
  // The employer and job titles stay on the home page's Experience section.
  for (const name of ['Neocoast', 'Head of Technology']) await expect(page.locator('main')).not.toContainText(name);
  // Not yet used on a client repo: the copy describes the design, not past experience.
  await expect(team).toContainText("built to work in repos I don't own");
  await expect(team).not.toContainText('the setup works in repos');
  await expect(team.locator('a[href="/#work-h"]')).toHaveCount(1);
  // The workflow grew with the products; it didn't exist in full when they started.
  await expect(team).toContainText('grew out of building');
  // The setup itself is public; the essay points to it once.
  await expect(team.locator('a[href="https://github.com/nicoluraschi/ai-dev-workflow"]')).toHaveCount(1);
  // Every sensitive change gets a code audit; only high-risk work adds a threat model.
  await expect(team).toContainText('A code audit before merge on any sensitive change, however small, and a threat model on high-risk work');
  await expect(page.locator('#principles')).toHaveCount(0);
});

test('the page says the setup keeps changing, and why', async ({ page }) => {
  await open(page, 1280);
  // Said once, in its own section, not again in the lead.
  await expect(page.locator('.lead')).not.toContainText('refining');
  const section = page.locator('#improves');
  await expect(section.locator('h2')).toHaveText('A setup that keeps changing');
  const opening = section.locator('p').first();
  await expect(opening).toContainText('None of this is fixed');
  for (const source of ['my own sessions', 'audits of the setup itself', 'other developers']) {
    await expect(opening).toContainText(source);
  }
});

test('the security and data checks claim no more than the setup does', async ({ page }) => {
  await open(page, 1280);
  const guardrails = page.locator('#guardrails');
  await expect(guardrails).toContainText('A critical finding blocks the work by default');
  await expect(guardrails).not.toContainText('override');
  await expect(guardrails).toContainText('A migration gets a migration-safety review');
  await expect(guardrails).toContainText("gets a data-integrity review while it's still a design");
  await expect(guardrails).toContainText('Finished code also goes through deterministic tools, not only AI opinions');
});

test('the hooks list is three plain rules, without internals', async ({ page }) => {
  await open(page, 1280);
  const guards = page.locator('figure.guards');
  await expect(guards.locator('li')).toHaveCount(3);
  for (const internal of ['turn', 'QA agent', 'shell']) await expect(guards).not.toContainText(internal);
});

test('the high-risk lane keeps a short header and lists every trigger under the table', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('table.risk thead th').nth(2)).toHaveText('High-risk sensitive or structural');
  const note = page.locator('table.risk + .note');
  // The definition is tied to the table for assistive tech, not only placed after it.
  await expect(page.locator('table.risk')).toHaveAttribute('aria-describedby', 'risk-note');
  await expect(note).toHaveAttribute('id', 'risk-note');
  for (const trigger of ['permissions', 'data model', 'dependency', 'public API', 'new subsystem']) {
    await expect(note).toContainText(trigger);
  }
  await expect(page.locator('table.risk tbody tr').nth(2).locator('td').nth(2)).toContainText('I launch');
});

test('guardrails and the improvement loop are described', async ({ page }) => {
  await open(page, 1280);
  const guardrails = page.locator('#guardrails');
  await expect(guardrails).toContainText('never the conversation');
  await expect(guardrails).toContainText('migration');
  await expect(guardrails).toContainText('new endpoint');
  const improves = page.locator('#improves');
  await expect(improves).toContainText('logs what it found');
  await expect(improves).toContainText("the process changes when one doesn't.");
  // The owner dropped the review-cap example.
  await expect(improves).not.toContainText('five most important');
  await expect(improves).not.toContainText('worth acting on');
  await expect(improves).toContainText('weekly study session');
});

test('the two outcomes in the improvement loop are bold, so a scan finds them', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('#improves strong')).toHaveText([
    "A proposed rule for skipping Codex's review was dropped",
    'The same logs retired the AI reviews of finished code',
  ]);
});

// Guardrails splits into two subsections; their h3 sit a step below the essay's h2.
for (const width of [375, 1280]) {
  test(`at ${width}px the guardrails subheads are two h3, smaller than the h2`, async ({ page }) => {
    await open(page, width);
    const guardrails = page.locator('#guardrails');
    const subheads = guardrails.locator(':scope > h3');
    await expect(subheads).toHaveText(['Rules enforced by hooks', 'Checks triggered by the change']);
    const size = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const h2 = await size(guardrails.locator(':scope > h2'));
    for (const h3 of await subheads.all()) expect(await size(h3)).toBeLessThan(h2);
  });
}

test('the guardrails section ends on its closing line, in bold', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('#guardrails > p:last-of-type > strong'))
    .toHaveText('When in doubt, the agent stops and asks.');
});

test('headings run h1, then h2, with no level skipped', async ({ page }) => {
  await open(page, 1280);
  const levels = await page.locator('h1, h2, h3, h4, h5, h6').evaluateAll(
    (els) => els.map((el) => Number(el.tagName[1])));
  expect(levels[0]).toBe(1);
  expect(levels.filter((l) => l === 1)).toHaveLength(1);
  for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeLessThanOrEqual(levels[i - 1] + 1);
});
