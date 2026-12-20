import { test, expect } from '@playwright/test';
import { PAGES } from './helpers.mjs';

// Home page structure that the copy relies on (PR 2: home content).
const STACK_LABELS = ['Backend', 'Frontend', 'Data & hosting', 'Quality', 'Operations', 'AI'];

const projects = (page) => page.locator('.work');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('sections run Selected work, About, How I work with AI, Experience, Toolbox, Contact', async ({ page }) => {
  const sections = await page.locator('main h2.sec-h').allTextContents();
  expect(sections.map((s) => s.trim())).toEqual(
    ['Selected work', 'About', 'How I work with AI', 'Experience', 'Toolbox', 'Contact']);
});

test('the hero lead is one paragraph of at most two sentences', async ({ page }) => {
  const lead = page.locator('.hero-body p.lead');
  await expect(lead).toHaveCount(1);
  const sentences = (await lead.textContent()).trim().split(/(?<=[.!?])\s+/);
  expect(sentences.length).toBeLessThanOrEqual(2);
});

test('the hero body has one muted key-facts line under the lead', async ({ page }) => {
  // .meta is in palette.spec's muted list, which checks its colour.
  await expect(page.locator('.hero-body p')).toHaveCount(2);
  await expect(page.locator('.hero-body p.lead + p.meta')).toHaveCount(1);
});

test('the key-facts line names the work, not a stack or availability', async ({ page }) => {
  await expect(page.locator('.hero-body p.meta')).toHaveText(
    'Backend and product engineering · Tech leadership · Building with AI');
});

for (const width of [320, 768, 1280]) {
  test(`at ${width}px the key-facts line breaks only between phrases`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => document.fonts.ready);
    const phrases = page.locator('.hero-body p.meta span');
    await expect(phrases).toHaveCount(3);
    const lines = await phrases.evaluateAll((spans) => spans.map((s) => s.getClientRects().length));
    expect(lines).toEqual([1, 1, 1]);
  });
}

test('the lead names production backend work and who owns what, without "AI-first"', async ({ page }) => {
  const lead = page.locator('.hero-body p.lead');
  await expect(lead).toContainText('products already in production');
  // Present tense: the nine years describe who the owner is, not a closed chapter.
  await expect(lead).toContainText('nine years so far');
  await expect(lead).toContainText('I own the plan, the trade-offs and what gets merged');
  await expect(lead).not.toContainText('AI-first');
});

test('availability is said once, in Contact, as an invitation', async ({ page }) => {
  await expect(page.locator('main')).not.toContainText('Open to');
  await expect(page.locator('#contact')).toContainText(
    'For senior engineering or technical lead work, email me or find me on LinkedIn.');
});

test('the home descriptions name no stack', async ({ page }) => {
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
    const content = await page.locator(selector).getAttribute('content');
    expect(content).not.toMatch(/Rails|PostgreSQL/);
    expect(content).not.toContain('AI-first');
  }
});

test('the hero links the CV, LinkedIn and email, as Contact does', async ({ page }) => {
  const hrefs = (scope) => page.locator(`${scope} .links a`).evaluateAll(
    (links) => links.map((a) => a.getAttribute('href')));
  const hero = await hrefs('.hero-body');
  expect(hero).toHaveLength(3);
  expect(hero).toEqual(await hrefs('#contact'));
});

for (const { url } of PAGES) {
  test(`${url} footer links the CV, LinkedIn and email, as the hero does, at footer size`, async ({ page }) => {
    const hero = await page.locator('.hero-body .links a').evaluateAll(
      (links) => links.map((a) => a.getAttribute('href')));
    await page.goto(url);
    const footer = await page.locator('.site-footer .links a').evaluateAll(
      (links) => links.map((a) => a.getAttribute('href')));
    expect(footer).toEqual(hero);
    await expect(page.locator('.site-footer .cv')).toHaveCount(0);
  });
}

test('the home header names the site, then links the essay and the CV in a site nav', async ({ page }) => {
  const header = page.locator('header.site-header');
  await expect(header.locator('> a')).toHaveAttribute('href', '/');
  const nav = header.getByRole('navigation', { name: 'Site' });
  const links = await nav.locator('a').evaluateAll((els) => els.map((a) => [a.textContent.trim(), a.getAttribute('href')]));
  expect(links).toEqual([['How I work', '/how-i-work'], ['CV', '/luraschi-cv.pdf']]);
});

for (const width of [320, 768, 1280]) {
  test(`at ${width}px the home header links sit on one row, none on top of another`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => document.fonts.ready);
    const boxes = await page.locator('header.site-header a').evaluateAll(
      (els) => els.map((a) => a.getBoundingClientRect()).map(({ top, left, right }) => ({ top, left, right })));
    expect(boxes).toHaveLength(3);
    for (const box of boxes) expect(Math.abs(box.top - boxes[0].top)).toBeLessThan(1);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].left).toBeGreaterThan(boxes[i - 1].right);
  });
}

test('at 320px with a 20px root font the home header wraps instead of breaking labels or overflowing', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addStyleTag({ content: 'html { font-size: 20px; }' });
  await page.evaluate(() => document.fonts.ready);
  const lines = await page.locator('header.site-header a').evaluateAll((els) => els.map((a) => a.getClientRects().length));
  expect(lines).toEqual([1, 1, 1]);
  const header = await page.locator('header.site-header').evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  expect(header.scroll).toBeLessThanOrEqual(header.client);
  const rights = await page.locator('header.site-header a').evaluateAll((els) => els.map((a) => a.getBoundingClientRect().right));
  for (const right of rights) expect(right).toBeLessThanOrEqual(320);
});

test('the How I work with AI section links the essay', async ({ page }) => {
  const ai = page.getByRole('region', { name: 'How I work with AI' });
  await expect(ai.locator('a[href="/how-i-work"]')).toHaveCount(1);
});

test('the How I work with AI section is the pull quote, one paragraph and the essay link', async ({ page }) => {
  const ai = page.getByRole('region', { name: 'How I work with AI' });
  await expect(ai.locator('.pullquote')).toHaveCount(1);
  await expect(ai.locator('p.prose')).toHaveCount(2);
  await expect(ai.locator('p.prose').last().locator('a[href="/how-i-work"]')).toHaveCount(1);
});

test('the home pull quote matches the essay one word for word', async ({ page }) => {
  const home = await page.getByRole('region', { name: 'How I work with AI' }).locator('.pullquote').textContent();
  await page.goto('/how-i-work/');
  const essay = await page.locator('.pullquote').textContent();
  expect(home.trim()).toBe(essay.trim());
});

test('at 1280px the home pull quote keeps the measure of the prose under it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const ai = page.getByRole('region', { name: 'How I work with AI' });
  const quote = await ai.locator('.pullquote').evaluate((el) => getComputedStyle(el).maxWidth);
  const prose = await ai.locator('p.prose').first().evaluate((el) => getComputedStyle(el).maxWidth);
  expect(quote).toBe(prose);
});

test('selected work runs Marginalia, RunHub, Winnow, then Levity', async ({ page }) => {
  const titles = await projects(page).locator('h3').allTextContents();
  expect(titles.map((title) => title.trim().split(/\s/)[0])).toEqual(['Marginalia', 'RunHub', 'Winnow', 'Levity']);
});

test('Levity links its home page and screenshot, and says it is not usable yet', async ({ page }) => {
  const levity = projects(page).filter({ has: page.locator('h3', { hasText: 'Levity' }) });
  await expect(levity.locator('h3 .tag')).toHaveText('in progress');
  await expect(levity).toContainText('not usable yet, and the screenshot is from its public home page');
  await expect(levity.locator('h3 + p.site a')).toHaveAttribute('href', 'https://levitynotes.com');
  await expect(levity.locator('figure.shot a')).toHaveAttribute('href', '/img/levity.png');
});

test('Levity lists its full stack and says it is the planned one', async ({ page }) => {
  const levity = projects(page).filter({ has: page.locator('h3', { hasText: 'Levity' }) });
  const shown = (await levity.locator('.work-text > dl.stack dt').allTextContents()).map((l) => l.trim());
  expect(shown).toEqual(['Backend', 'Frontend', 'AI']);
  await expect(levity.locator('.work-text > p.note')).toHaveText('Planned stack; only the web app runs today.');
});

test('the note under selected work counts all four projects', async ({ page }) => {
  await expect(page.locator('#work-h ~ p.note')).toContainText('All four are designed and owned by me');
});

test('Winnow links its home page and screenshot, and says it is not usable yet', async ({ page }) => {
  const winnow = projects(page).filter({ has: page.locator('h3', { hasText: 'Winnow' }) });
  await expect(winnow.locator('h3 .tag')).toHaveText('in progress');
  await expect(winnow).toContainText('Not usable yet; the screenshot is from its public home page');
  await expect(winnow.locator('h3 + p.site a')).toHaveAttribute('href', 'https://winnow.page');
  await expect(winnow.locator('figure.shot a')).toHaveAttribute('href', '/img/winnow.png');
});

test('Marginalia is tagged limited sign-up', async ({ page }) => {
  const marginalia = projects(page).filter({ has: page.locator('h3', { hasText: 'Marginalia' }) });
  await expect(marginalia.locator('h3 .tag')).toHaveText('limited sign-up');
});

test('each project has a labelled stack with known labels', async ({ page }) => {
  await expect(projects(page)).toHaveCount(4);
  for (const project of await projects(page).all()) {
    const labels = await project.locator('dl.stack dt').allTextContents();
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) expect(STACK_LABELS).toContain(label.trim());
  }
});

// The first stack shows these layers; the rest sit in a closed disclosure (DESIGN.md, Work item).
const SHOWN = ['Backend', 'Frontend', 'AI'];
const FOLDED = ['Data & hosting', 'Quality', 'Operations'];
const SUMMARIES = {
  Marginalia: 'Hosting, quality and operations',
  RunHub: 'Hosting, quality and operations',
  Winnow: 'Hosting and quality',
  Levity: 'Hosting and quality',
};
const projectName = async (project) => (await project.locator('h3').textContent()).trim().split(' ')[0];
const inOrder = (labels, order) => expect(labels).toEqual(order.filter((label) => labels.includes(label)));

test('each project shows Backend, Frontend and AI, and folds hosting, quality and operations', async ({ page }) => {
  for (const project of await projects(page).all()) {
    const shown = (await project.locator('.work-text > dl.stack dt').allTextContents()).map((l) => l.trim());
    const folded = (await project.locator('details.stack-more dl.stack dt').allTextContents()).map((l) => l.trim());
    expect(shown.length).toBeGreaterThan(0);
    expect(folded.length).toBeGreaterThan(0);
    inOrder(shown, SHOWN);
    inOrder(folded, FOLDED);
  }
});

test('each stack disclosure starts closed, with a summary naming what it holds', async ({ page }) => {
  for (const project of await projects(page).all()) {
    const name = await projectName(project);
    const details = project.locator('details.stack-more');
    await expect(details).toHaveCount(1);
    await expect(details).not.toHaveAttribute('open');
    await expect(details.locator('summary')).toHaveText(SUMMARIES[name]);
    await expect(details.locator('summary')).toHaveAccessibleName(SUMMARIES[name]);
    await expect(details.locator('dd').first()).toBeHidden();
    await details.locator('summary').click();
    await expect(details.locator('dd').first()).toBeVisible();
  }
});

test('job headings are named by title only, with dates beside them', async ({ page }) => {
  const headings = page.locator('.job h3');
  await expect(headings).toHaveCount(3);
  for (const heading of await headings.all()) {
    await expect(heading).not.toHaveAccessibleName(/\d/);
  }
  await expect(page.locator('.job h3 .dates')).toHaveCount(0);
  await expect(page.locator('.job .dates')).toHaveCount(3);
});

test('experience runs newest first, starting with independent product work', async ({ page }) => {
  const headings = await page.locator('.job h3').allTextContents();
  expect(headings.map((h) => h.trim())).toEqual(
    ['Independent product work', 'Head of Technology', 'Software Engineer, junior to senior']);
});

test('each employed role keeps to three to five bullets, so it scans at a glance', async ({ page }) => {
  const roles = page.locator('.job').filter({ has: page.locator('ul') });
  await expect(roles).toHaveCount(2);
  for (const role of await roles.all()) {
    const count = await role.locator('li').count();
    expect(count).toBeGreaterThanOrEqual(3);
    expect(count).toBeLessThanOrEqual(5);
  }
});

test('the employer and job titles appear only in Experience', async ({ page }) => {
  for (const name of ['Neocoast', 'Head of Technology']) {
    const sections = await page.locator('main section').filter({ hasText: name }).evaluateAll(
      (els) => els.map((el) => el.getAttribute('aria-labelledby')));
    expect(sections).toEqual(['exp-h']);
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', new RegExp(name));
  }
});

test('an About section carries the languages line, without a certificate level', async ({ page }) => {
  const about = page.getByRole('region', { name: 'About' });
  await expect(about).toContainText(
    'Spanish (native), English (professional working proficiency, used daily with US teams)');
  await expect(about).not.toContainText(/\bB2\b/);
});

test('About frames leadership as added to hands-on work, not a detour from it', async ({ page }) => {
  const about = page.getByRole('region', { name: 'About' });
  await expect(about).toContainText('while staying hands-on');
  await expect(about).toContainText('between roles');
  await expect(about).not.toContainText('went back');
});

test('no page says the owner went back to engineering', async ({ page }) => {
  for (const { url } of PAGES) {
    await page.goto(url);
    await expect(page.locator('main')).not.toContainText(/went back|returned to/);
  }
});

test('Head of Technology opens with hands-on work and gives no headcounts', async ({ page }) => {
  const role = page.locator('.job').filter({ has: page.locator('h3', { hasText: 'Head of Technology' }) });
  await expect(role.locator('li').first()).toHaveText(/^Stayed hands-on/);
  for (const item of await role.locator('li').allTextContents()) {
    expect(item).not.toMatch(/\b(three|ten|\d+)\b.*\b(leads|projects|people)\b/);
  }
});

test('the AI section names the month on a platform outside the stack, without its languages', async ({ page }) => {
  const ai = page.getByRole('region', { name: 'How I work with AI' });
  await expect(ai).toContainText('a month covering a microservices platform outside my usual stack');
  await expect(ai).not.toContainText(/Java|Node\.js/);
});

test('independent product work names TypeScript and Node.js as being learned', async ({ page }) => {
  const role = page.locator('.job').filter({ has: page.locator('h3', { hasText: 'Independent product work' }) });
  await expect(role).toContainText("TypeScript and Node.js, which I'm currently learning");
});

test('the essay drops the misreadable lines about cheaper models and walkthroughs', async ({ page }) => {
  await page.goto('/how-i-work/');
  const main = page.locator('main');
  await expect(main).not.toContainText('cheaper');
  await expect(main).not.toContainText('walk through what changed');
  await expect(main).toContainText('Smaller models handle search and lookups.');
});
