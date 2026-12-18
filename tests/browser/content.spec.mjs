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

test('selected work runs Marginalia, RunHub, then Winnow', async ({ page }) => {
  const titles = await projects(page).locator('h3').allTextContents();
  expect(titles.map((title) => title.trim().split(/\s/)[0])).toEqual(['Marginalia', 'RunHub', 'Winnow']);
});

test('Winnow links its home page and screenshot, and says it is not usable yet', async ({ page }) => {
  const winnow = projects(page).filter({ has: page.locator('h3', { hasText: 'Winnow' }) });
  await expect(winnow.locator('h3 .tag')).toHaveText('in progress');
  await expect(winnow).toContainText('Not usable yet; the screenshot is its public home page');
  await expect(winnow.locator('h3 + p.site a')).toHaveAttribute('href', 'https://winnow.page');
  await expect(winnow.locator('figure.shot a')).toHaveAttribute('href', '/img/winnow.png');
});

test('Marginalia is tagged limited sign-up', async ({ page }) => {
  const marginalia = projects(page).filter({ has: page.locator('h3', { hasText: 'Marginalia' }) });
  await expect(marginalia.locator('h3 .tag')).toHaveText('limited sign-up');
});

test('each project has a labelled stack with known labels', async ({ page }) => {
  await expect(projects(page)).toHaveCount(3);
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

test('an About section carries the languages line', async ({ page }) => {
  const about = page.getByRole('region', { name: 'About' });
  await expect(about).toContainText('Spanish (native), English (professional working proficiency, B2)');
});
