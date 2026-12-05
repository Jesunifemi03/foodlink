// End-to-end, security and accessibility tests for Alabama FoodLink.
// Run: npm install && npx playwright install chromium && npx playwright test
const { test, expect } = require('@playwright/test');
const path = require('path');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');

let AxeBuilder = null;
try { AxeBuilder = require('@axe-core/playwright').default; } catch (e) { /* accessibility scan skipped if not installed */ }

test.use({ viewport: { width: 390, height: 844 } });

async function open(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(APP);
  await expect(page.locator('#scroll h1')).toBeVisible();
  return errors;
}
async function ask(page, text) {
  await page.fill('#ask', text);
  await page.keyboard.press('Enter');
  await expect(page.locator('.understood')).toBeVisible();
  await expect(page.locator('.understood p')).not.toHaveText(/Reading|Leyendo/);
}
const tags = page => page.locator('.understood .chip.ai').allInnerTexts();

test('home screen loads without errors', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByText('Private by design')).toBeVisible();
  expect(errors).toEqual([]);
});

test('ZIP search shows results closest first', async ({ page }) => {
  await open(page);
  await page.fill('#zip', '35805');
  await page.keyboard.press('Enter');
  await expect(page.locator('article.rcard').first()).toBeVisible();
  const miles = await page.locator('article.rcard .meta').allInnerTexts();
  const nums = miles.map(t => parseFloat(t));
  expect(nums).toEqual([...nums].sort((a, b) => a - b));
});

test('invalid ZIP shows a helpful error', async ({ page }) => {
  await open(page);
  await page.fill('#zip', '90210');
  await page.keyboard.press('Enter');
  await expect(page.locator('.err[role=alert]')).toContainText('pilot covers Huntsville');
});

test('Ask FoodLink understands an English request', async ({ page }) => {
  await open(page);
  await ask(page, 'free groceries for my kids, no ID 35801');
  const t = (await tags(page)).join(' | ');
  expect(t).toContain('35801'); expect(t).toContain('Groceries'); expect(t).toContain('No ID required'); expect(t).toContain('Kids & families');
});

test('regression: "know" is not read as "now"', async ({ page }) => {
  await open(page);
  await ask(page, "I don't know where to get groceries in 35801");
  expect((await tags(page)).join(' | ')).not.toContain('Open now');
});

test('Spanish requests: bebé, ahora and el centro', async ({ page }) => {
  await open(page);
  await ask(page, 'comida para mi bebé ahora en el centro');
  const t = (await tags(page)).join(' | ');
  expect(t).toContain('35801'); expect(t).toContain('Kids & families'); expect(t).toContain('Open now');
});

test('whole interface switches to Spanish', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('heading', { name: 'Encuentra comida cerca de ti' })).toBeVisible();
  await page.getByRole('button', { name: /Alertas/ }).click();
  await expect(page.getByRole('heading', { name: 'Alertas por texto' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Activar alertas' })).toBeVisible();
});

test('code-like search is blocked', async ({ page }) => {
  await open(page);
  await page.fill('#ask', '<script>alert(1)</script>');
  await page.keyboard.press('Enter');
  await expect(page.locator('#toast')).toContainText('plain words');
  await expect(page.locator('.understood')).toHaveCount(0);
});

test('everyday words are not mistaken for attacks', async ({ page }) => {
  await open(page);
  await ask(page, 'Select items from our shelves');
  await expect(page.locator('.understood')).toBeVisible();
});

test('listing detail, visit confirmation and problem report', async ({ page }) => {
  await open(page);
  await ask(page, 'free groceries for my kids, no ID 35801');
  await page.locator('article.rcard').first().click();
  await expect(page.getByRole('link', { name: /Directions/ })).toBeVisible();
  await page.getByRole('button', { name: /Yes, I got food/ }).click();
  await expect(page.locator('#toast')).toContainText('freshness score went up');
  await page.getByRole('button', { name: 'Report a problem' }).click();
  await page.getByRole('button', { name: 'Send report' }).click();
  await expect(page.locator('#toast')).toContainText('human reviewer');
});

test('map and events tabs render', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Map/ }).last().click();
  await expect(page.locator('.mapbox .leaflet-container, .mapbox svg').first()).toBeVisible();
  await page.getByRole('button', { name: /Events/ }).click();
  await expect(page.getByRole('heading', { name: 'Food events' })).toBeVisible();
});

test('alerts need consent', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Alerts/ }).click();
  await page.fill('#al-phone', '256-555-0100');
  await page.getByRole('button', { name: 'Turn on alerts' }).click();
  await expect(page.getByText('Check the consent box')).toBeVisible();
});

test('organizer 2FA, lockout, scam screening and human approval', async ({ page }) => {
  await open(page);
  await page.getByText('Food bank, church or nonprofit?').click();
  await page.fill('#org-pw', 'FoodLink2026!');
  for (let i = 0; i < 5; i++) { await page.fill('#org-code', '000000'); await page.getByRole('button', { name: 'Sign in' }).click(); }
  await page.fill('#org-code', '000000'); await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('.err[role=alert]')).toContainText('Locked');
  // Wait out the lock by reloading (lock is per session in the prototype), then sign in with the live code.
  await page.reload();
  await page.getByText('Food bank, church or nonprofit?').click();
  await page.fill('#org-pw', 'FoodLink2026!');
  await page.fill('#org-code', await page.locator('#totp').innerText());
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: /Signed in as/ })).toBeVisible();
  await page.click('#f-scam'); await page.click('#f-submit');
  await expect(page.locator('.screenres.high')).toBeVisible();
  await expect(page.locator('.screenres.high')).not.toContainText('<script');
  await page.click('#f-fill'); await page.click('#f-submit');
  await expect(page.locator('.screenres.low')).toBeVisible();
  await page.getByText('Review queue and security log').click();
  await page.getByRole('button', { name: 'Approve Grace Church Food Closet' }).click();
  await expect(page.locator('#toast')).toContainText('now live');
  await expect(page.locator('.log')).toContainText('Blocked code-like text');
});

test('larger text mode and no sideways scrolling on a phone', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Larger text' }).click();
  await expect(page.locator('#scroll')).toHaveClass(/big/);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(sideways).toBe(false);
});

test('keyboard users can skip to content and open a result', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Tab');
  await expect(page.locator('#skip')).toBeFocused();
  await ask(page, 'pantry 35801');
  await page.locator('article.rcard').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: /Directions/ })).toBeVisible();
});

for (const [name, setup] of Object.entries({
  home: async () => {},
  results: async page => ask(page, 'free groceries for my kids, no ID 35801'),
  detail: async page => { await ask(page, 'pantry 35801'); await page.locator('article.rcard').first().click(); },
  alerts: async page => page.getByRole('button', { name: /Alerts/ }).click(),
})) {
  test(`accessibility scan (WCAG 2.1 AA): ${name}`, async ({ page }) => {
    test.skip(!AxeBuilder, '@axe-core/playwright is not installed');
    await open(page);
    await setup(page);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('.leaflet-control-attribution').analyze();
    const serious = results.violations.filter(v => ['serious', 'critical'].includes(v.impact));
    if (results.violations.length) console.log(`${name}:`, results.violations.map(v => `${v.id} (${v.impact}) x${v.nodes.length}`).join(', '));
    expect(serious.map(v => v.id)).toEqual([]);
  });
}
